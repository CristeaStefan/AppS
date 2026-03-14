# api/routes/ratings.py
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, field_validator
from ..db import get_conn
from ..deps import get_user_id

router = APIRouter(prefix="/posts", tags=["ratings"])

class RateBody(BaseModel):
    agreeability: int
    factuality: int

    @field_validator("agreeability", "factuality")
    @classmethod
    def between_1_5(cls, v):
        if not (1 <= v <= 5):
            raise ValueError("must be between 1 and 5")
        return v

@router.post("/{post_id}/rate")
def rate_post(post_id: int, body: RateBody, user_id: int = Depends(get_user_id)):
    with get_conn() as con:
        # Confirm post exists
        exists = con.execute("SELECT 1 FROM posts WHERE id=%s", (post_id,)).fetchone()
        if not exists:
            raise HTTPException(404, "Post not found")

        # Upsert rating
        con.execute("""
            INSERT INTO ratings (post_id, user_id, factuality, agreeability)
            VALUES (%s, %s, %s, %s)
            ON CONFLICT (post_id, user_id) DO UPDATE
              SET factuality = EXCLUDED.factuality,
                  agreeability = EXCLUDED.agreeability
        """, (post_id, user_id, body.factuality, body.agreeability))

        # Recompute aggregates on posts
        agg = con.execute("""
            SELECT
              COALESCE(AVG(factuality), 0),
              COALESCE(AVG(agreeability), 0),
              COUNT(*)
            FROM ratings
            WHERE post_id = %s
        """, (post_id,)).fetchone()

        con.execute("""
            UPDATE posts
            SET factuality_avg = %s,
                agreeability_avg = %s,
                ratings_count   = %s
            WHERE id = %s
        """, (agg[0], agg[1], agg[2], post_id))

    return {
        "ok": True,
        "factuality_avg": float(agg[0]),
        "agreeability_avg": float(agg[1]),
        "ratings_count": int(agg[2]),
    }
