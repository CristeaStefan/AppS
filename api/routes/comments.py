# api/routes/comments.py
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from ..db import get_conn
from ..deps import get_user_id

router = APIRouter(prefix="/posts", tags=["comments"])

class NewComment(BaseModel):
    text: str

@router.get("/{post_id}/comments")
def list_comments(post_id: int, user_id: int = Depends(get_user_id)):
    with get_conn() as con:
        cur = con.execute("""
            SELECT c.id, c.post_id, c.user_id, c.text, c.created_at, u.email AS author
            FROM comments c
            JOIN users u ON u.id = c.user_id
            WHERE c.post_id = %s
            ORDER BY c.id DESC
        """, (post_id,))
        cols = [d[0] for d in cur.description]
        rows = cur.fetchall()
    items = [dict(zip(cols, r)) for r in rows]
    return {"items": items}

@router.post("/{post_id}/comments")
def create_comment(post_id: int, body: NewComment, user_id: int = Depends(get_user_id)):
    text = (body.text or "").strip()
    if not text:
        raise HTTPException(400, "empty_comment")

    with get_conn() as con:
        # insert
        con.execute("""
            INSERT INTO comments (post_id, user_id, text)
            VALUES (%s, %s, %s)
        """, (post_id, user_id, text))

        # bump post.comments_count
        con.execute("""
            UPDATE posts
            SET comments_count = (SELECT COUNT(*) FROM comments WHERE post_id = %s)
            WHERE id = %s
        """, (post_id, post_id))

        # notify owner
        owner = con.execute("SELECT user_id FROM posts WHERE id = %s", (post_id,)).fetchone()
        if owner and owner[0] != user_id:
            con.execute("""
                INSERT INTO notifications (user_id, actor_id, type, post_id, payload)
                VALUES (%s, %s, 'comment', %s, jsonb_build_object('text', %s))
            """, (owner[0], user_id, post_id, text))

    return {"ok": True}
