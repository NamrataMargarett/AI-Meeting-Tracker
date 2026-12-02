import os

from neo4j import GraphDatabase

def _required_env(name: str) -> str:
    value = os.getenv(name)
    if not value:
        raise RuntimeError(f"Required environment variable {name} is not set")
    return value


NEO4J_URI = _required_env("NEO4J_URI")
NEO4J_USER = _required_env("NEO4J_USER")
NEO4J_PASSWORD = _required_env("NEO4J_PASSWORD")


class Neo4jConnection:
    def __init__(self, uri, user, pwd):
        self.__uri = uri
        self.__user = user
        self.__password = pwd
        self.__driver = GraphDatabase.driver(self.__uri, auth=(self.__user, self.__password))

    def close(self):
        self.__driver.close()

    def get_driver(self):
        return self.__driver

# Global connection instance
neo4j_conn = Neo4jConnection(NEO4J_URI, NEO4J_USER, NEO4J_PASSWORD)

# Dependency to get Neo4j session in our routers
def get_neo4j_session():
    driver = neo4j_conn.get_driver()
    session = driver.session()
    try:
        yield session
    finally:
        session.close()