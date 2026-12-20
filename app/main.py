from contextlib import asynccontextmanager
from fastapi import FastAPI

from app.database import initialize_database
from app.routers import books, members, loans


@asynccontextmanager
async def lifespan(app: FastAPI):
    initialize_database()
    yield


app = FastAPI(
    title="Library Management System",
    description="A library API built with FastAPI and SQLite.",
    version="1.0.0",
    lifespan=lifespan,
)

app.include_router(books.router)
app.include_router(members.router)
app.include_router(loans.router)


@app.get("/", tags=["Home"])
def home():
    return {
        "message": "Welcome to the Library Management System",
        "docs": "/docs",
    }
