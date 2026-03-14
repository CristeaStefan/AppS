# api/db.py
import os
from pathlib import Path
from typing import Iterator
from contextlib import contextmanager

from dotenv import load_dotenv, find_dotenv
from psycopg import connect
from psycopg.rows import dict_row

# --- Load .env robustly ---
# Try (1) auto-discover from current working dir upward
loaded = load_dotenv(find_dotenv(usecwd=True))

# If that didn’t find anything, try (2) a .env sitting next to this file (api/.env)
if not loaded:
    here_env = Path(__file__).with_name(".env")
    if here_env.exists():
        load_dotenv(here_env)
        loaded = True

# If still not loaded, try (3) project root .env (…/FactCheckApp/.env)
if not loaded:
    project_root_env = Path(__file__).resolve().parents[1] / ".env"
    if project_root_env.exists():
        load_dotenv(project_root_env)
        loaded = True

DATABASE_URL = os.getenv("DATABASE_URL")
JWT_SECRET   = os.getenv("JWT_SECRET")

# Helpful error with context if missing
if not DATABASE_URL:
    raise RuntimeError(
        "DATABASE_URL missing. Put it in api/.env or project .env.\n"
        f"cwd={os.getcwd()}\n"
        f"Tried .env here: {Path(__file__).with_name('.env')}\n"
        f"Tried project .env: {Path(__file__).resolve().parents[1] / '.env'}\n"
        "Example:\n"
        "  DATABASE_URL=postgresql://factcheck:factpass@localhost:5432/factcheckdb\n"
        "  JWT_SECRET=supersecretjwt\n"
    )

# psycopg3 connection helper
@contextmanager
def get_conn(*, autocommit: bool = True) -> Iterator:
    # Ensure we always return a connection whose cursor returns dicts when needed
    with connect(DATABASE_URL, autocommit=autocommit) as con:
        # You can still request dict rows per-query: con.cursor(row_factory=dict_row)
        yield con

def fetchall_dict(con, sql: str, params=None):
    with con.cursor(row_factory=dict_row) as cur:
        cur.execute(sql, params or [])
        return cur.fetchall()

def fetchone_dict(con, sql: str, params=None):
    with con.cursor(row_factory=dict_row) as cur:
        cur.execute(sql, params or [])
        return cur.fetchone()
