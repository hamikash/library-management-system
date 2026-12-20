# Library Management System API

A small library backend built with FastAPI and SQLite.

## Requirements

- Python 3.10 or newer
- pip

## Setup

Open a terminal in this project folder and run:

```bash
python -m venv .venv
```

Activate the virtual environment:

**Windows PowerShell**
```powershell
.venv\Scripts\Activate.ps1
```

**Windows Command Prompt**
```bat
.venv\Scripts\activate
```

**macOS/Linux**
```bash
source .venv/bin/activate
```

Install dependencies:

```bash
pip install -r requirements.txt
```

Run the API from the project root:

```bash
uvicorn app.main:app --reload
```

Open the interactive documentation at http://127.0.0.1:8000/docs.

The SQLite database (`library.db`) is created automatically in the project root.

## Endpoints

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/` | Welcome message |
| POST | `/books` | Add a book |
| GET | `/books` | List books |
| GET | `/books/{isbn}` | Search for a book |
| PUT | `/books/{isbn}` | Update a book |
| DELETE | `/books/{isbn}` | Delete a book if it has no loan history |
| POST | `/members` | Register a member |
| GET | `/members` | List members |
| GET | `/members/{member_id}` | Search for a member |
| DELETE | `/members/{member_id}` | Delete a member if they have no loan history |
| POST | `/loans/borrow` | Borrow a book |
| POST | `/loans/return` | Return a book |
| GET | `/loans` | View active loans |
| GET | `/loans?active_only=false` | View all loan history |

## Example request bodies

Add a book (`POST /books`):

```json
{
  "isbn": "1234",
  "title": "Python Programming",
  "author": "John Smith"
}
```

Register a member (`POST /members`):

```json
{
  "id": "1001",
  "name": "Alex"
}
```

Borrow or return (`POST /loans/borrow` or `POST /loans/return`):

```json
{
  "isbn": "1234",
  "member_id": "1001"
}
```

## Notes

- This project keeps the original four-digit book code and member ID validation.
- A member may have only one active loan at a time, matching the original program.
- A book may have only one active loan at a time.
- Loan records are retained after a book is returned, so borrowing history is preserved.
- This is a learning project. It does not yet include authentication, authorization, due dates, or deployment hardening.

## React frontend

The project also includes a React + Vite frontend in the `frontend/` folder. It uses the existing FastAPI endpoints; the backend and SQLite database do not need to be rewritten.

### Run the backend

Open a terminal in the project root (`library_management_fastapi/`), activate your Python virtual environment if you created one, install the requirements, and run:

```bash
pip install -r requirements.txt
uvicorn app.main:app --reload
```

### Run the frontend

Open a second terminal and run:

```bash
cd frontend
npm install
npm run dev
```

Then open the local Vite address shown in the terminal (normally http://localhost:5173).

During development, Vite forwards `/books`, `/members`, and `/loans` requests to the FastAPI server at `http://127.0.0.1:8000`. Keep the backend running while using the frontend.

### Frontend features

- Dashboard with collection, member, and active-loan totals.
- Add, search, edit, and delete books.
- Register, search, and delete members.
- Borrow and return books.
- View borrowing history.

The database is initially empty unless you already have a `library.db` file. The frontend does not import the old CSV files automatically.
