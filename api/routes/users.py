# api/routes/users.py
from fastapi import APIRouter, Depends, HTTPException
from typing import Optional
from ..db import get_conn
from ..deps import get_user_id

router = APIRouter(prefix="/users", tags=["users"])

@router.get("/{user_id}/profile")
def get_profile(user_id: int, me_id: int = Depends(get_user_id)):
    """
    Returns:
      {
        "user": { "id": int, "email": str },
        "followers": int,
        "following": int,
        "i_follow": bool,   # whether current user follows this profile
        "posts": [ ... ]    # recent posts by this user
      }
    """
    with get_conn() as con:
        u = con.execute("SELECT id, email FROM users WHERE id=%s", (user_id,)).fetchone()
        if not u:
            raise HTTPException(404, "User not found")

        followers = con.execute(
            "SELECT COUNT(*) FROM follows WHERE followee_id=%s",
            (user_id,)
        ).fetchone()[0]

        following = con.execute(
            "SELECT COUNT(*) FROM follows WHERE follower_id=%s",
            (user_id,)
        ).fetchone()[0]

        # Whether I (me_id) follow this profile
        i_follow = con.execute(
            "SELECT 1 FROM follows WHERE follower_id=%s AND followee_id=%s",
            (me_id, user_id)
        ).fetchone() is not None

        posts_cur = con.execute(
            """
            SELECT p.id, p.user_id, p.text, p.type, p.country, p.visibility,
                   COALESCE(p.factuality_avg,0) AS factuality_avg,
                   COALESCE(p.agreeability_avg,0) AS agreeability_avg,
                   COALESCE(p.ratings_count,0) AS ratings_count,
                   COALESCE(p.likes_count,0) AS likes_count,
                   COALESCE(p.comments_count,0) AS comments_count,
                   p.created_at
            FROM posts p
            WHERE p.user_id=%s
            ORDER BY p.id DESC
            LIMIT 50
            """,
            (user_id,)
        )
        cols = [d[0] for d in posts_cur.description]
        posts = [dict(zip(cols, row)) for row in posts_cur.fetchall()]

    return {
        "user": {"id": u[0], "email": u[1]},
        "followers": followers,
        "following": following,
        "i_follow": i_follow,
        "posts": posts,
    }
