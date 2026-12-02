"""
Neo4j Knowledge Graph Connector & Cypher Exporter.

Provides dual-mode Knowledge Graph integration:
1. Live database connection via official Neo4j driver (bolt://localhost:7687) if available.
2. Cypher script generation and export for Neo4j Desktop / Neo4j Browser import.

Creates the exact graph schema defined in Section 2.5 of SHARED_TEAM_PARAMETERS_AND_CONTRACTS.md:
- Nodes: (:Project), (:Meeting), (:Task), (:Owner)
- Edges: [:HAS_MEETING], [:IDENTIFIED], [:COMPLETED], [:ASSIGNED_TO], [:DEPENDS_ON], [:BLOCKED_BY]
"""

from __future__ import annotations
import logging
import os
from pathlib import Path
from typing import Any, Dict, List, Optional

logger = logging.getLogger("ai_meeting_action_tracker.neo4j")


class Neo4jKnowledgeGraphConnector:
    """Manages synchronization between AI Meeting Tracker memory and Neo4j Knowledge Graph."""

    def __init__(
        self,
        uri: Optional[str] = None,
        user: Optional[str] = None,
        password: Optional[str] = None,
    ):
        self.uri = uri or os.environ.get("NEO4J_URI", "bolt://localhost:7687")
        self.user = user or os.environ.get("NEO4J_USER", "neo4j")
        self.password = password or os.environ.get("NEO4J_PASSWORD", "password")
        self._driver = None
        self._connected = False
        self._initialize_driver()

    def _initialize_driver(self) -> None:
        """Attempt to initialize the official Neo4j driver if installed."""
        try:
            from neo4j import GraphDatabase
            self._driver = GraphDatabase.driver(
                self.uri,
                auth=(self.user, self.password),
                connection_timeout=2.0,
            )
            # Verify connectivity
            with self._driver.session() as session:
                session.run("RETURN 1 AS test")
            self._connected = True
            logger.info("Successfully connected to live Neo4j database at %s", self.uri)
        except Exception as exc:
            self._connected = False
            self._driver = None
            logger.info("Neo4j live driver unavailable (%s). Using offline Cypher generator mode.", exc)

    @property
    def is_connected(self) -> bool:
        return self._connected

    def generate_cypher_statements(self, graph_payload: Dict[str, Any]) -> List[str]:
        """Convert a standard GraphNode[] and GraphEdge[] payload into idempotent Cypher queries."""
        nodes: List[Dict[str, Any]] = graph_payload.get("nodes", [])
        edges: List[Dict[str, Any]] = graph_payload.get("edges", [])

        cypher_queries: List[str] = []

        # 1. Ensure Constraints
        cypher_queries.append("CREATE CONSTRAINT IF NOT EXISTS FOR (p:Project) REQUIRE p.id IS UNIQUE;")
        cypher_queries.append("CREATE CONSTRAINT IF NOT EXISTS FOR (m:Meeting) REQUIRE m.id IS UNIQUE;")
        cypher_queries.append("CREATE CONSTRAINT IF NOT EXISTS FOR (t:Task) REQUIRE t.id IS UNIQUE;")
        cypher_queries.append("CREATE CONSTRAINT IF NOT EXISTS FOR (o:Owner) REQUIRE o.id IS UNIQUE;")

        # 2. Merge Nodes
        for n in nodes:
            node_type = (n.get("type") or "Node").capitalize()
            node_id = n.get("id", "").replace("'", "\\'")
            label = n.get("label", "").replace("'", "\\'")
            details = n.get("details", "").replace("'", "\\'")
            status = n.get("status", "").replace("'", "\\'")

            if node_type == "Project":
                cypher_queries.append(
                    f"MERGE (n:Project {{id: '{node_id}'}}) "
                    f"SET n.name = '{label}', n.details = '{details}';"
                )
            elif node_type == "Meeting":
                cypher_queries.append(
                    f"MERGE (n:Meeting {{id: '{node_id}'}}) "
                    f"SET n.title = '{label}', n.details = '{details}';"
                )
            elif node_type == "Task":
                cypher_queries.append(
                    f"MERGE (n:Task {{id: '{node_id}'}}) "
                    f"SET n.task_name = '{label}', n.status = '{status}', n.details = '{details}';"
                )
            elif node_type == "Owner":
                cypher_queries.append(
                    f"MERGE (n:Owner {{id: '{node_id}'}}) "
                    f"SET n.name = '{label}', n.details = '{details}';"
                )
            else:
                cypher_queries.append(
                    f"MERGE (n:{node_type} {{id: '{node_id}'}}) "
                    f"SET n.label = '{label}', n.details = '{details}';"
                )

        # 3. Merge Edges
        for e in edges:
            src = e.get("source", "").replace("'", "\\'")
            tgt = e.get("target", "").replace("'", "\\'")
            rel = (e.get("label") or "RELATED_TO").upper().replace(" ", "_")

            cypher_queries.append(
                f"MATCH (s {{id: '{src}'}}), (t {{id: '{tgt}'}}) "
                f"MERGE (s)-[r:{rel}]->(t);"
            )

        return cypher_queries

    def export_cypher_file(self, graph_payload: Dict[str, Any], output_path: str | Path) -> Path:
        """Export all graph entities to a .cypher script file."""
        queries = self.generate_cypher_statements(graph_payload)
        out_file = Path(output_path)
        out_file.parent.mkdir(parents=True, exist_ok=True)

        with open(out_file, "w", encoding="utf-8") as f:
            f.write("// AI Meeting Action Tracker - Neo4j Knowledge Graph Seed Script\n")
            f.write(f"// Total Nodes: {len(graph_payload.get('nodes', []))}\n")
            f.write(f"// Total Relationships: {len(graph_payload.get('edges', []))}\n\n")
            for q in queries:
                f.write(f"{q}\n")

        logger.info("Exported %d Cypher statements to %s", len(queries), out_file)
        return out_file

    def sync_to_neo4j(self, graph_payload: Dict[str, Any]) -> Dict[str, Any]:
        """Execute queries against live Neo4j if available, or write offline export."""
        queries = self.generate_cypher_statements(graph_payload)

        if not self._connected or not self._driver:
            # Export offline cypher script
            export_path = Path("AI_Meeting_Tracker/knowledge_graph_seed.cypher")
            self.export_cypher_file(graph_payload, export_path)
            return {
                "success": True,
                "mode": "offline_cypher_export",
                "statements_generated": len(queries),
                "export_path": str(export_path),
                "message": "Neo4j service not currently running. Cypher seed script successfully generated.",
            }

        try:
            with self._driver.session() as session:
                for q in queries:
                    session.run(q)
            return {
                "success": True,
                "mode": "live_neo4j_sync",
                "statements_executed": len(queries),
                "message": "All nodes and relationships successfully committed to live Neo4j instance.",
            }
        except Exception as exc:
            logger.error("Failed to commit graph queries to Neo4j: %s", exc)
            return {
                "success": False,
                "error": str(exc),
                "mode": "live_neo4j_failed",
            }
