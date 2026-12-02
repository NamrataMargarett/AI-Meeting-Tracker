# Backend configuration

The Neo4j connection reads its settings from environment variables. Set these
before starting the API or running `test_neo4j.py`:

```powershell
$env:NEO4J_URI = "neo4j+s://<your-instance>"
$env:NEO4J_USER = "<your-username>"
$env:NEO4J_PASSWORD = "<your-password>"
```

Do not commit real credentials. The backend fails explicitly when any required
setting is missing.
