import sqlite3
from fastapi import APIRouter, Depends, HTTPException

from app.database import get_db
from app.schemas import BorrowRequest
from app.security import get_current_user

router = APIRouter(prefix="/loans", tags=["Loans"], dependencies=[Depends(get_current_user)])


@router.post("/borrow")
def borrow_book(request: BorrowRequest, db: sqlite3.Connection = Depends(get_db)):
    # BEGIN IMMEDIATE obtains the write lock before checking availability.
    # This prevents two requests from passing the checks at the same time.
    try:
        db.execute("BEGIN IMMEDIATE")

        book = db.execute(
            "SELECT isbn FROM books WHERE isbn = ?", (request.isbn,)
        ).fetchone()
        if book is None:
            raise HTTPException(status_code=404, detail="Book not found")

        member = db.execute(
            "SELECT id FROM members WHERE id = ?", (request.member_id,)
        ).fetchone()
        if member is None:
            raise HTTPException(status_code=404, detail="Member not found")

        active_book_loan = db.execute(
            "SELECT 1 FROM loans WHERE isbn = ? AND returned_at IS NULL",
            (request.isbn,),
        ).fetchone()
        if active_book_loan:
            raise HTTPException(status_code=409, detail="This book is already borrowed")

        active_member_loan = db.execute(
            "SELECT 1 FROM loans WHERE member_id = ? AND returned_at IS NULL",
            (request.member_id,),
        ).fetchone()
        if active_member_loan:
            raise HTTPException(status_code=409, detail="Return your previous book first")

        db.execute(
            "INSERT INTO loans (isbn, member_id) VALUES (?, ?)",
            (request.isbn, request.member_id),
        )
        db.commit()

    except HTTPException:
        db.rollback()
        raise
    except sqlite3.IntegrityError:
        db.rollback()
        raise HTTPException(status_code=409, detail="Borrowing conflict. Please try again.")
    except Exception:
        db.rollback()
        raise

    return {
        "message": "Borrowing completed successfully",
        "isbn": request.isbn,
        "member_id": request.member_id,
    }


@router.post("/return")
def return_book(request: BorrowRequest, db: sqlite3.Connection = Depends(get_db)):
    with db:
        result = db.execute("""
            UPDATE loans
            SET returned_at = CURRENT_TIMESTAMP
            WHERE isbn = ?
              AND member_id = ?
              AND returned_at IS NULL
        """, (request.isbn, request.member_id))

    if result.rowcount == 0:
        raise HTTPException(status_code=404, detail="No active borrowing record found")

    return {
        "message": "Book returned successfully",
        "isbn": request.isbn,
        "member_id": request.member_id,
    }


@router.get("")
def view_loans(active_only: bool = True, db: sqlite3.Connection = Depends(get_db)):
    query = """
        SELECT
            l.id,
            l.isbn,
            b.title,
            l.member_id,
            m.name AS borrower,
            l.borrowed_at,
            l.returned_at,
            CASE WHEN l.returned_at IS NULL THEN 'active' ELSE 'returned' END AS status
        FROM loans l
        JOIN books b ON b.isbn = l.isbn
        JOIN members m ON m.id = l.member_id
    """
    if active_only:
        query += " WHERE l.returned_at IS NULL"
    query += " ORDER BY l.borrowed_at DESC"

    loans = db.execute(query).fetchall()
    return {"total": len(loans), "loans": [dict(loan) for loan in loans]}
