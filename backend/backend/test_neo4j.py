from neo4j import GraphDatabase

from neo4j_db import NEO4J_PASSWORD, NEO4J_URI, NEO4J_USER

with GraphDatabase.driver(
    NEO4J_URI, auth=(NEO4J_USER, NEO4J_PASSWORD)
) as driver:
    driver.verify_connectivity()

print("Neo4j connection succeeded.")