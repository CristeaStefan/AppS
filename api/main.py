# api/main.py
import uvicorn
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.openapi.utils import get_openapi

# Routers (package-style imports; we will run as "api.main:app")
from .auth import router as auth_router
from .routes.posts import router as posts_router
from .routes.users import router as users_router
from .routes.ratings import router as ratings_router
from .routes.comments import router as comments_router
from .routes.notifications import router as notifications_router
from .routes.likes import router as likes_router

app = FastAPI(title="Social API")

# ✅ CORS: include your Vite dev origin(s)
ALLOWED_ORIGINS = [
    "http://localhost:5173",
    "http://127.0.0.1:5173",
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=ALLOWED_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/")
def health():
    return {"ok": True, "service": "api"}

# Routers
app.include_router(auth_router)
app.include_router(posts_router)
app.include_router(users_router)
app.include_router(ratings_router)
app.include_router(comments_router)
app.include_router(notifications_router)
app.include_router(likes_router)

def custom_openapi():
    if app.openapi_schema:
        return app.openapi_schema
    schema = get_openapi(
        title="Social API",
        version="1.0.0",
        description="API for auth, posts, ratings, comments, follows, notifications",
        routes=app.routes,
    )
    schema.setdefault("components", {}).setdefault("securitySchemes", {})
    schema["components"]["securitySchemes"]["BearerAuth"] = {
        "type": "http",
        "scheme": "bearer",
        "bearerFormat": "JWT",
    }
    app.openapi_schema = schema
    return schema

app.openapi = custom_openapi

if __name__ == "__main__":
    # Run as a module in package form (so the relative imports work)
    uvicorn.run("api.main:app", host="0.0.0.0", port=5001, reload=True)
