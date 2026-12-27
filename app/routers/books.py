import sqlite3
from fastapi import APIRouter, Depends, HTTPException, status

from app.database import get_db
from app.schemas import BookCreate, BookUpdate
from app.security import get_current_user

router = APIRouter(prefix="/books", tags=["Books"], dependencies=[Depends(get_current_user)])


def book_query(db, isbn=None):
    query = """
        SELECT
            b.isbn,
            b.title,
            b.author,
            CASE WHEN EXISTS (
                SELECT 1 FROM loans l
                WHERE l.isbn = b.isbn AND l.returned_at IS NULL
            ) THEN 'borrowed' ELSE 'available' END AS status
        FROM books b
    """
    if isbn is not None:
        return db.execute(query + " WHERE b.isbn = ?", (isbn,)).fetchone()
    return db.execute(query + " ORDER BY b.title").fetchall()


@router.post("", status_code=status.HTTP_201_CREATED)
def add_book(book: BookCreate, db: sqlite3.Connection = Depends(get_db)):
    try:
        with db:
            db.execute(
                "INSERT INTO books (isbn, title, author) VALUES (?, ?, ?)",
                (book.isbn, book.title, book.author),
            )
    except sqlite3.IntegrityError:
        raise HTTPException(status_code=409, detail="A book with this ISBN already exists")

    return {"message": "Book added successfully", "book": book.model_dump(), "status": "available"}


@router.get("")
def view_books(db: sqlite3.Connection = Depends(get_db)):
    books = book_query(db)
    return {"total": len(books), "books": [dict(book) for book in books]}


@router.get("/{isbn}")
def search_book(isbn: str, db: sqlite3.Connection = Depends(get_db)):
    book = book_query(db, isbn)
    if book is None:
        raise HTTPException(status_code=404, detail="Book not found")
    return dict(book)


@router.put("/{isbn}")
def update_book(isbn: str, updated: BookUpdate, db: sqlite3.Connection = Depends(get_db)):
    with db:
        result = db.execute(
            "UPDATE books SET title = ?, author = ? WHERE isbn = ?",
            (updated.title, updated.author, isbn),
        )
    if result.rowcount == 0:
        raise HTTPException(status_code=404, detail="Book not found")
    return {"message": "Book updated successfully", "book": dict(book_query(db, isbn))}


@router.delete("/{isbn}")
def delete_book(isbn: str, db: sqlite3.Connection = Depends(get_db)):
    try:
        with db:
            result = db.execute("DELETE FROM books WHERE isbn = ?", (isbn,))
    except sqlite3.IntegrityError:
        raise HTTPException(status_code=409, detail="This book has borrowing history and cannot be deleted")
    if result.rowcount == 0:
        raise HTTPException(status_code=404, detail="Book not found")
    return {"message": "Book deleted successfully"}
