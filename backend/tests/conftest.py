import os

# Provide default test environment variables when .env is not present (e.g. CI).
os.environ.setdefault("SECRET_KEY", "test-secret-key-for-ci")
os.environ.setdefault(
    "DATABASE_URL",
    "postgresql+asyncpg://postgres:postgres@localhost:5432/rkskilltube_test",
)
