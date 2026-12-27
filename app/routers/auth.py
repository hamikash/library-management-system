from fastapi import APIRouter, HTTPException, Depends
from app.schemas import UserCreate, UserLogin
from app.security import hash_password, verify_password, create_access_token, get_current_user
from app.database import get_db

router = APIRouter(prefix="/auth", tags=["Authentication"])


@router.post("/register", status_code=201)
def register(user: UserCreate, db=Depends(get_db)): # We are calling the db indirectly

    hashed_password = hash_password(user.password)

    try:
        db.execute(
            """
            INSERT INTO users (username, password)
            VALUES (?, ?)
            """,
            (user.username, hashed_password)
        )

        db.commit()

    except Exception:
        db.rollback()
        raise HTTPException(
            status_code=409,
            detail="Username already exists"
        )

    return {"message": "User registered successfully"}

@router.post("/login")
def login(user: UserLogin, db=Depends(get_db)):

    result = db.execute(
        "SELECT * FROM users WHERE username = ?",
        (user.username,)
    )

    db_user = result.fetchone()

    if db_user is None:
        raise HTTPException(
            status_code=401,
            detail="Invalid username or password"
        )

    if not verify_password(user.password, db_user["password"]):
        raise HTTPException(
            status_code=401,
            detail="Invalid username or password"
        )

    access_token = create_access_token(
        data={"sub": db_user["username"]}
    )

    return {
        "access_token": access_token,
        "token_type": "bearer"
    }

@router.get("/me")
def read_users_me(user=Depends(get_current_user)):
    return user