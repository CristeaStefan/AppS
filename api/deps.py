# api/deps.py
import os
import jwt
from fastapi import Header, HTTPException, Depends
from dotenv import load_dotenv

load_dotenv()
JWT_SECRET = os.getenv("JWT_SECRET", "devsecret")

def get_token(authorization: str | None = Header(None)):
    if not authorization or not authorization.lower().startswith("bearer "):
        raise HTTPException(status_code=401, detail="No auth token")
    return authorization.split(" ", 1)[1].strip()

def get_user_id(token: str = Depends(get_token)) -> int:
    try:
        payload = jwt.decode(token, JWT_SECRET, algorithms=["HS256"])
        uid = int(payload["sub"])
        return uid
    except Exception:
        raise HTTPException(status_code=401, detail="Invalid token")
