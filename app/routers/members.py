import sqlite3
from fastapi import APIRouter, Depends, HTTPException, status

from app.database import get_db
from app.schemas import MemberCreate
from app.security import get_current_user

router = APIRouter(prefix="/members", tags=["Members"], dependencies=[Depends(get_current_user)])


@router.post("", status_code=status.HTTP_201_CREATED)
def register_member(member: MemberCreate, db: sqlite3.Connection = Depends(get_db)):
    try:
        with db:
            db.execute(
                "INSERT INTO members (id, name) VALUES (?, ?)",
                (member.id, member.name),
            )
    except sqlite3.IntegrityError:
        raise HTTPException(status_code=409, detail="A member with this ID already exists")

    return {"message": f"{member.name} registered successfully", "member": member.model_dump()}


@router.get("")
def view_members(db: sqlite3.Connection = Depends(get_db)):
    members = db.execute("""
        SELECT
            m.id,
            m.name,
            CASE WHEN EXISTS (
                SELECT 1 FROM loans l
                WHERE l.member_id = m.id AND l.returned_at IS NULL
            ) THEN 'borrowed' ELSE 'free' END AS status
        FROM members m
        ORDER BY m.name
    """).fetchall()

    return {"total": len(members), "members": [dict(member) for member in members]}


@router.get("/{member_id}")
def search_member(member_id: str, db: sqlite3.Connection = Depends(get_db)):
    member = db.execute("""
        SELECT
            m.id,
            m.name,
            CASE WHEN EXISTS (
                SELECT 1 FROM loans l
                WHERE l.member_id = m.id AND l.returned_at IS NULL
            ) THEN 'borrowed' ELSE 'free' END AS status
        FROM members m WHERE m.id = ?
    """, (member_id,)).fetchone()

    if member is None:
        raise HTTPException(status_code=404, detail="Member not found")
    return dict(member)


@router.delete("/{member_id}")
def delete_member(member_id: str, db: sqlite3.Connection = Depends(get_db)):
    try:
        with db:
            result = db.execute("DELETE FROM members WHERE id = ?", (member_id,))
    except sqlite3.IntegrityError:
        raise HTTPException(status_code=409, detail="This member has borrowing history and cannot be deleted")
    if result.rowcount == 0:
        raise HTTPException(status_code=404, detail="Member not found")
    return {"message": "Member deleted successfully"}
