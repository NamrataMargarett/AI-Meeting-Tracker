from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from neo4j import Session as Neo4jSession
from datetime import datetime
import sys
import os

# Add the parent directory to the path so we can import root modules
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from database import get_db
from neo4j_db import get_neo4j_session
from models import sql_models

router = APIRouter( tags=["Dashboard"])

@router.get("/metrics")
def get_dashboard_metrics(db: Session = Depends(get_db)):
    all_tasks = db.query(sql_models.Task).all()
    now = datetime.utcnow()

    status_counts = {"Assigned": 0, "In Progress": 0, "Blocked": 0, "Completed": 0, "Delayed": 0}
    overdue_count = 0

    for task in all_tasks:
        if task.status in status_counts:
            status_counts[task.status] += 1
        if task.deadline and task.deadline < now and task.status != "Completed":
            overdue_count += 1

    return {
        "total_tasks": len(all_tasks),
        "status_distribution": status_counts,
        "overdue_tasks": overdue_count
    }

@router.get("/graph-visualization")
def get_graph_data(neo4j_db: Neo4jSession = Depends(get_neo4j_session)):
    query = """
    MATCH (n)-[r]->(m)
    RETURN 
        elementId(n) AS source_id, labels(n)[0] AS source_type, n.title AS source_title, n.name AS source_name,
        type(r) AS relationship,
        elementId(m) AS target_id, labels(m)[0] AS target_type, m.title AS target_title, m.name AS target_name
    LIMIT 100
    """
    records = neo4j_db.run(query)
    
    nodes = {}
    edges = []

    for row in records:
        src_label = row["source_title"] or row["source_name"] or row["source_type"]
        tgt_label = row["target_title"] or row["target_name"] or row["target_type"]

        nodes[row["source_id"]] = {"id": row["source_id"], "label": src_label, "type": row["source_type"]}
        nodes[row["target_id"]] = {"id": row["target_id"], "label": tgt_label, "type": row["target_type"]}

        edges.append({
            "source": row["source_id"],
            "target": row["target_id"],
            "relationship": row["relationship"]
        })

    return {"nodes": list(nodes.values()), "edges": edges}