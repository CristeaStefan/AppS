# api/routes/notifications.py
from fastapi import APIRouter, Depends, HTTPException
from ..db import get_conn
from ..deps import get_user_id

router = APIRouter(prefix="/notifications", tags=["notifications"])

@router.get("")
def list_notifications(user_id: int = Depends(get_user_id)):
    """
    Return latest notifications for the current user.
    """
    with get_conn() as con:
        cur = con.execute(
            """
            SELECT n.id, n.type, n.user_id, n.actor_id, n.post_id,
                   n.payload, n.is_read, n.created_at,
                   u.email AS actor_email
            FROM notifications n
            JOIN users u ON u.id = n.actor_id
            WHERE n.user_id = %s
            ORDER BY n.created_at DESC
            LIMIT 100
            """,
            (user_id,),
        )
        cols = [d[0] for d in cur.description]
        rows = [dict(zip(cols, r)) for r in cur.fetchall()]
    return {"items": rows}

@router.patch("/{notif_id}/read")
def mark_notification_read(notif_id: int, user_id: int = Depends(get_user_id)):
    """
    Mark a single notification as read if it belongs to the user.
    """
    with get_conn() as con:
        res = con.execute(
            "UPDATE notifications SET is_read = TRUE WHERE id=%s AND user_id=%s RETURNING id",
            (notif_id, user_id),
        ).fetchone()
        if not res:
            raise HTTPException(status_code=404, detail="Notification not found")
    return {"ok": True}

@router.post("/mark-all-read")
def mark_all_notifications_read(user_id: int = Depends(get_user_id)):
    """
    Mark all notifications as read for the current user.
    """
    with get_conn() as con:
        con.execute(
            "UPDATE notifications SET is_read = TRUE WHERE user_id=%s AND is_read=FALSE",
            (user_id,),
        )
    return {"ok": True}
