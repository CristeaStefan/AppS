# api/routes/posts.py
from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel, Field
from typing import List, Optional
from ..db import get_conn
from ..deps import get_user_id

router = APIRouter(prefix="/posts", tags=["posts"])

class NewPost(BaseModel):
    text: Optional[str] = None
    media: List[dict] = Field(default_factory=list)
    type: str = "text"        # text | image | video | link
    country: Optional[str] = None
    visibility: str = "public"  # public | followers | private

@router.get("/feed")
def feed(
    cluster: Optional[str] = None,
    country: Optional[str] = None,
    type: Optional[str] = None,
    after: Optional[int] = Query(None, description="paginate by last id"),
    user_id: int = Depends(get_user_id),
):
    """
    Returns public posts, newest first, plus:
      - author email
      - i_liked: whether the caller liked this post
    """
    sql = """
        SELECT
          p.*,
          u.email AS author,
          EXISTS(
            SELECT 1 FROM post_likes pl
            WHERE pl.post_id = p.id AND pl.user_id = %s
          ) AS i_liked
        FROM posts p
        JOIN users u ON u.id = p.user_id
        WHERE p.visibility = 'public'
    """
    params = [user_id]
    if country:
        sql += " AND p.country = %s"; params.append(country)
    if type:
        sql += " AND p.type = %s"; params.append(type)
    if after:
        sql += " AND p.id < %s"; params.append(after)
    sql += " ORDER BY p.id DESC LIMIT 25"

    with get_conn() as con:
        cur = con.execute(sql, params)
        rows = cur.fetchall()
        cols = [d[0] for d in cur.description]

    items = [dict(zip(cols, r)) for r in rows]
    return {"items": items}

@router.post("")
def create_post(body: NewPost, user_id: int = Depends(get_user_id)):
    with get_conn() as con:
        row = con.execute(
            """
            INSERT INTO posts (user_id, text, media, type, country, visibility)
            VALUES (%s, %s, %s, %s, %s, %s)
            RETURNING id
            """,
            (user_id, body.text, body.media, body.type, body.country, body.visibility),
        ).fetchone()
    return {"id": row[0]}
