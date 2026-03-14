# api/routes/likes.py
from fastapi import APIRouter, Depends, HTTPException
from ..db import get_conn
from ..deps import get_user_id

router = APIRouter(prefix="/posts", tags=["likes"])

@router.post("/{post_id}/like")
def like_post(post_id: int, user_id: int = Depends(get_user_id)):
    with get_conn() as con:
        # Confirm post exists and get author
        post_author = con.execute(
            "SELECT user_id FROM posts WHERE id=%s", (post_id,)
        ).fetchone()
        if not post_author:
            raise HTTPException(404, "Post not found")

        # Like (idempotent)
        con.execute("""
            INSERT INTO post_likes (post_id, user_id)
            VALUES (%s, %s)
            ON CONFLICT DO NOTHING
        """, (post_id, user_id))

        # Recompute likes_count and return it
        likes = con.execute(
            "SELECT COUNT(*) FROM post_likes WHERE post_id=%s", (post_id,)
        ).fetchone()[0]

        con.execute("UPDATE posts SET likes_count=%s WHERE id=%s", (likes, post_id))

        # Notify the owner (not for self-like)
        if post_author[0] != user_id:
            con.execute("""
                INSERT INTO notifications (user_id, actor_id, type, post_id, payload)
                VALUES (%s, %s, 'like', %s, '{}'::jsonb)
            """, (post_author[0], user_id, post_id))

    return {"liked": True, "likes_count": likes}

@router.post("/{post_id}/unlike")
def unlike_post(post_id: int, user_id: int = Depends(get_user_id)):
    with get_conn() as con:
        con.execute("DELETE FROM post_likes WHERE post_id=%s AND user_id=%s", (post_id, user_id))
        likes = con.execute(
            "SELECT COUNT(*) FROM post_likes WHERE post_id=%s", (post_id,)
        ).fetchone()[0]
        con.execute("UPDATE posts SET likes_count=%s WHERE id=%s", (likes, post_id))
    return {"liked": False, "likes_count": likes}
