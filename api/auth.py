# api/auth.py
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, EmailStr
from passlib.hash import bcrypt
import os, jwt, time

from .db import get_conn

router = APIRouter(prefix="/auth", tags=["auth"])

JWT_SECRET = os.getenv("JWT_SECRET", "devsecret")

class RegisterBody(BaseModel):
    email: EmailStr
    password: str

class LoginBody(BaseModel):
    email: EmailStr
    password: str

def _issue_token(user_id: int, email: str) -> str:
    now = int(time.time())
    payload = {
        "sub": user_id,
        "email": email,
        "iat": now,
        "exp": now + 60 * 60 * 24 * 7,  # 7 days
    }
    return jwt.encode(payload, JWT_SECRET, algorithm="HS256")

@router.post("/register")
def register(body: RegisterBody):
    email = body.email.lower().strip()
    pwd_hash = bcrypt.hash(body.password)
    with get_conn() as con:
        # ensure users table exists (safety)
        con.execute("""
            CREATE TABLE IF NOT EXISTS users (
              id SERIAL PRIMARY KEY,
              email TEXT UNIQUE NOT NULL,
              password_hash TEXT NOT NULL,
              role TEXT DEFAULT 'user'
            )
        """)
        # try create user
        try:
            row = con.execute(
                "INSERT INTO users (email, password_hash) VALUES (%s, %s) RETURNING id",
                (email, pwd_hash)
            ).fetchone()
        except Exception as e:
            # likely unique violation
            raise HTTPException(status_code=400, detail="email_taken")
        user_id = row[0] if isinstance(row, tuple) else row["id"]
    token = _issue_token(user_id, email)
    return {"token": token, "user": {"id": user_id, "email": email}}

@router.post("/login")
def login(body: LoginBody):
    email = body.email.lower().strip()
    with get_conn() as con:
        row = con.execute(
            "SELECT id, password_hash FROM users WHERE email=%s",
            (email,)
        ).fetchone()
        if not row:
            raise HTTPException(status_code=400, detail="invalid_credentials")

        # row may be tuple or mapping
        user_id = row[0] if isinstance(row, tuple) else row["id"]
        pwd_hash = row[1] if isinstance(row, tuple) else row["password_hash"]

        if not bcrypt.verify(body.password, pwd_hash):
            raise HTTPException(status_code=400, detail="invalid_credentials")

    token = _issue_token(user_id, email)
    return {"token": token, "user": {"id": user_id, "email": email}}
