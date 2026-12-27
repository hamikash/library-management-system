from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.database import initialize_database
from app.routers import books, members, loans, auth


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

app = FastAPI(
    title="Library Management System",
    description="A library API built with FastAPI and SQLite.",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "https://library-management-frontend-8hy9.onrender.com",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(books.router)
app.include_router(members.router)
app.include_router(loans.router)
app.include_router(auth.router)


@app.get("/", tags=["Home"])
def home():
    return {
        "message": "Welcome to the Library Management System",
        "docs": "/docs",
    }

