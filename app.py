"""
Student Management System - Backend (Flask + SQLite)
"""

from flask import Flask, jsonify, request, render_template
import sqlite3
import os
from datetime import datetime

app = Flask(__name__)

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
DB_NAME = os.path.join(BASE_DIR, "students.db")


def init_db():
    conn = sqlite3.connect(DB_NAME)
    cursor = conn.cursor()
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS students (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            roll_number TEXT UNIQUE NOT NULL,
            name TEXT NOT NULL,
            email TEXT,
            phone TEXT,
            course TEXT,
            semester INTEGER,
            address TEXT,
            dob TEXT,
            created_at TEXT
        )
    """)
    conn.commit()
    conn.close()


def get_db_connection():
    conn = sqlite3.connect(DB_NAME)
    conn.row_factory = sqlite3.Row
    return conn


@app.route("/")
def index():
    return render_template("index.html")


# ---------- GET ALL / SEARCH ----------
@app.route("/api/students", methods=["GET"])
def get_students():
    search = request.args.get("search", "").strip()
    conn = get_db_connection()

    if search:
        like = f"%{search}%"
        rows = conn.execute(
            """SELECT * FROM students
               WHERE name LIKE ? OR roll_number LIKE ? OR course LIKE ?
               ORDER BY id DESC""",
            (like, like, like),
        ).fetchall()
    else:
        rows = conn.execute("SELECT * FROM students ORDER BY id DESC").fetchall()

    conn.close()
    return jsonify([dict(row) for row in rows])


# ---------- GET ONE ----------
@app.route("/api/students/<int:student_id>", methods=["GET"])
def get_student(student_id):
    conn = get_db_connection()
    row = conn.execute("SELECT * FROM students WHERE id = ?", (student_id,)).fetchone()
    conn.close()

    if row is None:
        return jsonify({"error": "Student nahi mila"}), 404

    return jsonify(dict(row))


# ---------- ADD ----------
@app.route("/api/students", methods=["POST"])
def add_student():
    data = request.get_json(silent=True) or {}

    if not data.get("roll_number"):
        return jsonify({"error": "Roll Number zaroori hai"}), 400
    if not data.get("name"):
        return jsonify({"error": "Naam zaroori hai"}), 400

    conn = get_db_connection()
    try:
        cursor = conn.execute(
            """INSERT INTO students
               (roll_number, name, email, phone, course, semester, address, dob, created_at)
               VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)""",
            (
                data.get("roll_number").strip(),
                data.get("name").strip(),
                data.get("email", "").strip(),
                data.get("phone", "").strip(),
                data.get("course", "").strip(),
                data.get("semester") or None,
                data.get("address", "").strip(),
                data.get("dob", "").strip(),
                datetime.now().isoformat(timespec="seconds"),
            ),
        )
        conn.commit()
        new_id = cursor.lastrowid
    except sqlite3.IntegrityError:
        conn.close()
        return jsonify({"error": "Yeh Roll Number already exist karta hai"}), 400

    conn.close()
    return jsonify({"message": "Student successfully add ho gaya", "id": new_id}), 201


# ---------- UPDATE ----------
@app.route("/api/students/<int:student_id>", methods=["PUT"])
def update_student(student_id):
    data = request.get_json(silent=True) or {}

    conn = get_db_connection()
    existing = conn.execute("SELECT * FROM students WHERE id = ?", (student_id,)).fetchone()

    if existing is None:
        conn.close()
        return jsonify({"error": "Student nahi mila"}), 404

    if not data.get("roll_number") or not data.get("name"):
        conn.close()
        return jsonify({"error": "Roll Number aur Naam zaroori hain"}), 400

    try:
        conn.execute(
            """UPDATE students
               SET roll_number = ?, name = ?, email = ?, phone = ?,
                   course = ?, semester = ?, address = ?, dob = ?
               WHERE id = ?""",
            (
                data.get("roll_number").strip(),
                data.get("name").strip(),
                data.get("email", "").strip(),
                data.get("phone", "").strip(),
                data.get("course", "").strip(),
                data.get("semester") or None,
                data.get("address", "").strip(),
                data.get("dob", "").strip(),
                student_id,
            ),
        )
        conn.commit()
    except sqlite3.IntegrityError:
        conn.close()
        return jsonify({"error": "Yeh Roll Number already exist karta hai"}), 400

    conn.close()
    return jsonify({"message": "Student successfully update ho gaya"})


# ---------- DELETE ----------
@app.route("/api/students/<int:student_id>", methods=["DELETE"])
def delete_student(student_id):
    conn = get_db_connection()
    existing = conn.execute("SELECT * FROM students WHERE id = ?", (student_id,)).fetchone()

    if existing is None:
        conn.close()
        return jsonify({"error": "Student nahi mila"}), 404

    conn.execute("DELETE FROM students WHERE id = ?", (student_id,))
    conn.commit()
    conn.close()
    return jsonify({"message": "Student delete ho gaya"})


# ---------- DASHBOARD STATS ----------
@app.route("/api/stats", methods=["GET"])
def get_stats():
    conn = get_db_connection()

    total = conn.execute("SELECT COUNT(*) FROM students").fetchone()[0]
    courses = conn.execute(
        "SELECT COUNT(DISTINCT course) FROM students WHERE course IS NOT NULL AND course != ''"
    ).fetchone()[0]
    avg_row = conn.execute(
        "SELECT AVG(semester) FROM students WHERE semester IS NOT NULL"
    ).fetchone()[0]

    conn.close()

    return jsonify({
        "total_students": total,
        "total_courses": courses,
        "avg_semester": round(avg_row, 1) if avg_row else 0,
    })


if __name__ == "__main__":
    init_db()
    app.run(debug=True, port=5000)