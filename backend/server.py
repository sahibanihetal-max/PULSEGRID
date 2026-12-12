
from flask import Flask, jsonify, request, g, send_from_directory
from flask_cors import CORS
import sqlite3
import os
import secrets
import hashlib
from functools import wraps
from datetime import datetime
from werkzeug.utils import secure_filename
from werkzeug.security import check_password_hash, generate_password_hash

app = Flask(__name__)
CORS(app)

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
DB_PATH = os.path.join(BASE_DIR, "pulsegrid.db")
UPLOAD_FOLDER = os.path.join(BASE_DIR, "uploads")

os.makedirs(UPLOAD_FOLDER, exist_ok=True)

app.config["MAX_CONTENT_LENGTH"] = 5 * 1024 * 1024
app.config["TOKENS"] = {}

ALLOWED_EXTENSIONS = {"png", "jpg", "jpeg", "webp", "gif"}
VALID_STATUSES = {"Pending", "In Progress", "Resolved"}
VALID_PRIORITIES = {"Low", "Medium", "High", "Critical"}


# ---------------- DATABASE ----------------

def get_db():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn


def now():
    return datetime.now().strftime("%Y-%m-%d %H:%M:%S")


def hash_password(password):
    return generate_password_hash(password)


def verify_password(stored_password, entered_password):
    if stored_password.startswith(("scrypt:", "pbkdf2:")):
        return check_password_hash(stored_password, entered_password)

    return stored_password == hashlib.sha256(
        entered_password.encode()
    ).hexdigest()


def allowed_file(filename):
    return (
        "." in filename
        and filename.rsplit(".", 1)[1].lower() in ALLOWED_EXTENSIONS
    )


def init_db():
    conn = get_db()
    cur = conn.cursor()

    cur.execute("""
        CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            email TEXT UNIQUE NOT NULL,
            password_hash TEXT NOT NULL,
            role TEXT NOT NULL,
            department TEXT,
            created_at TEXT
        )
    """)

    cur.execute("""
        CREATE TABLE IF NOT EXISTS complaints (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            student_id INTEGER,
            title TEXT NOT NULL,
            category TEXT,
            location TEXT,
            description TEXT,
            priority TEXT DEFAULT 'Medium',
            status TEXT DEFAULT 'Pending',
            assigned_to INTEGER,
            image TEXT,
            created_at TEXT,
            updated_at TEXT
        )
    """)

    cur.execute("""
        CREATE TABLE IF NOT EXISTS complaint_history (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            complaint_id INTEGER,
            status TEXT,
            changed_at TEXT,
            changed_by INTEGER
        )
    """)

    cur.execute("""
        CREATE TABLE IF NOT EXISTS feedback (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            complaint_id INTEGER UNIQUE,
            student_id INTEGER,
            rating INTEGER,
            comment TEXT,
            created_at TEXT
        )
    """)

    migrations = {
        "users": {
            "department": "TEXT",
            "created_at": "TEXT"
        },
        "complaints": {
            "priority": "TEXT DEFAULT 'Medium'",
            "assigned_to": "INTEGER",
            "image": "TEXT",
            "updated_at": "TEXT"
        }
    }

    for table, columns in migrations.items():
        cur.execute(f"PRAGMA table_info({table})")
        existing = [row["name"] for row in cur.fetchall()]

        for column, definition in columns.items():
            if column not in existing:
                cur.execute(
                    f"ALTER TABLE {table} ADD COLUMN {column} {definition}"
                )

    conn.commit()
    conn.close()


init_db()


# ---------------- AUTH HELPERS ----------------

def user_data(user):
    return {
        "id": user["id"],
        "name": user["name"],
        "email": user["email"],
        "role": user["role"],
        "department": user["department"]
    }


def create_token(user):
    token = secrets.token_hex(32)
    app.config["TOKENS"][token] = user_data(user)
    return token


def auth_response(user, message):
    token = create_token(user)
    return jsonify({
        "message": message,
        "token": token,
        "user": user_data(user)
    })


def login_required(func):
    @wraps(func)
    def wrapper(*args, **kwargs):
        auth = request.headers.get("Authorization", "")
        token = auth.replace("Bearer ", "").strip()

        user = app.config["TOKENS"].get(token)

        if not user:
            return jsonify({"message": "Please login again"}), 401

        g.user = user
        return func(*args, **kwargs)

    return wrapper


def role_required(*roles):
    def decorator(func):
        @wraps(func)
        @login_required
        def wrapper(*args, **kwargs):
            if g.user["role"] not in roles:
                return jsonify({"message": "Access denied"}), 403

            return func(*args, **kwargs)

        return wrapper

    return decorator


def get_complaint_access(complaint_id):
    conn = get_db()
    cur = conn.cursor()

    cur.execute(
        "SELECT * FROM complaints WHERE id = ?",
        (complaint_id,)
    )

    complaint = cur.fetchone()
    conn.close()

    if not complaint:
        return None, False

    if g.user["role"] == "Admin":
        return complaint, True

    if g.user["role"] == "Student":
        return complaint, complaint["student_id"] == g.user["id"]

    if g.user["role"] == "Staff":
        return complaint, complaint["assigned_to"] == g.user["id"]

    return complaint, False


# ---------------- BASIC ROUTES ----------------

@app.route("/")
def home():
    return jsonify({
        "message": "PULSEGRID Backend is Running!",
        "status": "Success"
    })


@app.route("/api/status")
def api_status():
    return jsonify({
        "status": "Connected",
        "backend": "Connected",
        "project": "PULSEGRID"
    })


# ---------------- AUTH ROUTES ----------------

@app.route("/api/auth/setup-admin", methods=["POST"])
def setup_admin():
    data = request.get_json() or {}

    name = data.get("name", "").strip()
    email = data.get("email", "").strip().lower()
    password = data.get("password", "")

    if not name or not email or not password:
        return jsonify({"message": "All fields are required"}), 400

    if len(password) < 6:
        return jsonify({"message": "Password must be at least 6 characters"}), 400

    conn = get_db()
    cur = conn.cursor()

    cur.execute("SELECT id FROM users WHERE role = 'Admin'")

    if cur.fetchone():
        conn.close()
        return jsonify({"message": "Admin already exists"}), 400

    try:
        cur.execute("""
            INSERT INTO users
            (name, email, password_hash, role, created_at)
            VALUES (?, ?, ?, 'Admin', ?)
        """, (name, email, hash_password(password), now()))

        conn.commit()

        cur.execute("SELECT * FROM users WHERE id = ?", (cur.lastrowid,))
        user = cur.fetchone()

        response = auth_response(user, "Admin created successfully")

        conn.close()
        return response, 201

    except sqlite3.IntegrityError:
        conn.close()
        return jsonify({"message": "Email already registered"}), 409


@app.route("/api/auth/register", methods=["POST"])
def register():
    data = request.get_json() or {}

    name = data.get("name", "").strip()
    email = data.get("email", "").strip().lower()
    password = data.get("password", "")

    if not name or not email or not password:
        return jsonify({"message": "All fields are required"}), 400

    if len(password) < 6:
        return jsonify({"message": "Password must be at least 6 characters"}), 400

    conn = get_db()
    cur = conn.cursor()

    try:
        cur.execute("""
            INSERT INTO users
            (name, email, password_hash, role, created_at)
            VALUES (?, ?, ?, 'Student', ?)
        """, (name, email, hash_password(password), now()))

        conn.commit()

        cur.execute("SELECT * FROM users WHERE id = ?", (cur.lastrowid,))
        user = cur.fetchone()

        response = auth_response(user, "Registration successful")

        conn.close()
        return response, 201

    except sqlite3.IntegrityError:
        conn.close()
        return jsonify({"message": "Email already registered"}), 409


@app.route("/api/auth/login", methods=["POST"])
def login():
    data = request.get_json() or {}

    email = data.get("email", "").strip().lower()
    password = data.get("password", "")

    conn = get_db()
    cur = conn.cursor()

    cur.execute("SELECT * FROM users WHERE email = ?", (email,))
    user = cur.fetchone()
    conn.close()

    if not user or not verify_password(user["password_hash"], password):
        return jsonify({"message": "Invalid email or password"}), 401

    return auth_response(user, "Login successful")


@app.route("/api/auth/me", methods=["GET"])
@login_required
def get_me():
    return jsonify({"user": g.user})


@app.route("/api/auth/change-password", methods=["POST", "PUT"])
@login_required
def change_password():
    data = request.get_json() or {}

    old_password = data.get("old_password", "")
    new_password = data.get("new_password", "")

    if not old_password or not new_password:
        return jsonify({"message": "Both passwords are required"}), 400

    if len(new_password) < 6:
        return jsonify({"message": "New password must be at least 6 characters"}), 400

    conn = get_db()
    cur = conn.cursor()

    cur.execute(
        "SELECT password_hash FROM users WHERE id = ?",
        (g.user["id"],)
    )

    record = cur.fetchone()

    if not record or not verify_password(record["password_hash"], old_password):
        conn.close()
        return jsonify({"message": "Current password is incorrect"}), 400

    cur.execute("""
        UPDATE users
        SET password_hash = ?
        WHERE id = ?
    """, (hash_password(new_password), g.user["id"]))

    conn.commit()
    conn.close()

    return jsonify({"message": "Password changed successfully"})


# ---------------- STAFF ROUTES ----------------

@app.route("/api/staff", methods=["GET"])
@role_required("Admin")
def get_staff():
    conn = get_db()
    cur = conn.cursor()

    cur.execute("""
        SELECT u.id, u.name, u.email, u.department,
               COUNT(c.id) AS assigned_complaints
        FROM users u
        LEFT JOIN complaints c ON c.assigned_to = u.id
        WHERE u.role = 'Staff'
        GROUP BY u.id
        ORDER BY u.id DESC
    """)

    staff = [dict(row) for row in cur.fetchall()]
    conn.close()

    return jsonify(staff)


@app.route("/api/staff", methods=["POST"])
@role_required("Admin")
def create_staff():
    data = request.get_json() or {}

    name = data.get("name", "").strip()
    email = data.get("email", "").strip().lower()
    password = data.get("password", "")
    department = data.get("department", "").strip()

    if not name or not email or not password:
        return jsonify({"message": "Name, email and password are required"}), 400

    if len(password) < 6:
        return jsonify({"message": "Password must be at least 6 characters"}), 400

    conn = get_db()
    cur = conn.cursor()

    try:
        cur.execute("""
            INSERT INTO users
            (name, email, password_hash, role, department, created_at)
            VALUES (?, ?, ?, 'Staff', ?, ?)
        """, (name, email, hash_password(password), department, now()))

        conn.commit()
        conn.close()

        return jsonify({"message": "Staff created successfully"}), 201

    except sqlite3.IntegrityError:
        conn.close()
        return jsonify({"message": "Email already exists"}), 409


@app.route("/api/staff/workload", methods=["GET"])
@role_required("Admin")
def staff_workload():
    conn = get_db()
    cur = conn.cursor()

    cur.execute("""
        SELECT
            u.id,
            u.name,
            u.department,
            COUNT(c.id) AS assigned_complaints,
            SUM(CASE WHEN c.status = 'Pending' THEN 1 ELSE 0 END) AS pending,
            SUM(CASE WHEN c.status = 'In Progress' THEN 1 ELSE 0 END) AS in_progress,
            SUM(CASE WHEN c.status = 'Resolved' THEN 1 ELSE 0 END) AS resolved
        FROM users u
        LEFT JOIN complaints c ON c.assigned_to = u.id
        WHERE u.role = 'Staff'
        GROUP BY u.id
        ORDER BY assigned_complaints DESC
    """)

    workload = [dict(row) for row in cur.fetchall()]
    conn.close()

    return jsonify(workload)


# ---------------- COMPLAINT ROUTES ----------------

@app.route("/api/complaints", methods=["POST"])
@role_required("Student", "Admin")
def create_complaint():
    data = request.form if request.files or request.form else (request.get_json() or {})

    title = data.get("title", "").strip()
    category = data.get("category", "").strip()
    location = data.get("location", "").strip()
    description = data.get("description", "").strip()
    priority = data.get("priority", "Medium")

    if not title or not category or not location or not description:
        return jsonify({"message": "Please fill all complaint fields"}), 400

    if priority not in VALID_PRIORITIES:
        priority = "Medium"

    image_name = None
    uploaded_file = request.files.get("attachment") or request.files.get("image")

    if uploaded_file and uploaded_file.filename:
        if not allowed_file(uploaded_file.filename):
            return jsonify({"message": "Unsupported image format"}), 400

        image_name = secure_filename(
            secrets.token_hex(8) + "_" + uploaded_file.filename
        )

        uploaded_file.save(os.path.join(UPLOAD_FOLDER, image_name))

    conn = get_db()
    cur = conn.cursor()

    cur.execute("""
        INSERT INTO complaints
        (student_id, title, category, location, description,
         priority, status, assigned_to, image, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, 'Pending', NULL, ?, ?, ?)
    """, (
        g.user["id"], title, category, location, description,
        priority, image_name, now(), now()
    ))

    complaint_id = cur.lastrowid

    cur.execute("""
        INSERT INTO complaint_history
        (complaint_id, status, changed_at, changed_by)
        VALUES (?, 'Pending', ?, ?)
    """, (complaint_id, now(), g.user["id"]))

    conn.commit()
    conn.close()

    return jsonify({
        "message": "Complaint submitted successfully",
        "complaint_id": complaint_id
    }), 201


@app.route("/api/complaints", methods=["GET"])
@login_required
def get_complaints():
    conn = get_db()
    cur = conn.cursor()

    query = """
        SELECT
            c.*,
            u.name AS student_name,
            s.name AS staff_name,
            s.name AS assigned_staff_name,
            c.assigned_to AS assigned_staff_id,
            c.image AS attachment_name,
            f.rating AS feedback_rating,
            f.comment AS feedback_comment
        FROM complaints c
        LEFT JOIN users u ON c.student_id = u.id
        LEFT JOIN users s ON c.assigned_to = s.id
        LEFT JOIN feedback f ON f.complaint_id = c.id
        WHERE 1=1
    """

    params = []

    if g.user["role"] == "Student":
        query += " AND c.student_id = ?"
        params.append(g.user["id"])

    elif g.user["role"] == "Staff":
        query += " AND c.assigned_to = ?"
        params.append(g.user["id"])

    search = request.args.get("q", "").strip()

    if search:
        query += """
            AND (
                c.title LIKE ?
                OR c.category LIKE ?
                OR c.location LIKE ?
                OR c.description LIKE ?
            )
        """
        term = f"%{search}%"
        params.extend([term, term, term, term])

    status = request.args.get("status", "")
    if status and status != "All":
        query += " AND c.status = ?"
        params.append(status)

    priority = request.args.get("priority", "")
    if priority and priority != "All":
        query += " AND c.priority = ?"
        params.append(priority)

    category = request.args.get("category", "")
    if category and category != "All":
        query += " AND c.category = ?"
        params.append(category)

    query += " ORDER BY c.id DESC"

    cur.execute(query, params)
    complaints = [dict(row) for row in cur.fetchall()]

    conn.close()
    return jsonify(complaints)


# ---------------- UPDATE COMPLAINT ----------------

def update_complaint_record(complaint_id, data):
    conn = get_db()
    cur = conn.cursor()

    cur.execute(
        "SELECT * FROM complaints WHERE id = ?",
        (complaint_id,)
    )

    complaint = cur.fetchone()

    if not complaint:
        conn.close()
        return jsonify({"message": "Complaint not found"}), 404

    if g.user["role"] == "Staff" and complaint["assigned_to"] != g.user["id"]:
        conn.close()
        return jsonify({"message": "This complaint is not assigned to you"}), 403

    status = data.get("status", complaint["status"])
    priority = data.get("priority", complaint["priority"])
    assigned_to = data.get("assigned_to", data.get("staff_id", complaint["assigned_to"]))

    if status not in VALID_STATUSES:
        conn.close()
        return jsonify({"message": "Invalid status"}), 400

    if priority not in VALID_PRIORITIES:
        conn.close()
        return jsonify({"message": "Invalid priority"}), 400

    if g.user["role"] == "Staff":
        assigned_to = complaint["assigned_to"]

    if assigned_to is not None:
        cur.execute(
            "SELECT id FROM users WHERE id = ? AND role = 'Staff'",
            (assigned_to,)
        )

        if not cur.fetchone():
            conn.close()
            return jsonify({"message": "Selected staff member not found"}), 400

    cur.execute("""
        UPDATE complaints
        SET status = ?, priority = ?, assigned_to = ?, updated_at = ?
        WHERE id = ?
    """, (status, priority, assigned_to, now(), complaint_id))

    if status != complaint["status"]:
        cur.execute("""
            INSERT INTO complaint_history
            (complaint_id, status, changed_at, changed_by)
            VALUES (?, ?, ?, ?)
        """, (complaint_id, status, now(), g.user["id"]))

    conn.commit()
    conn.close()

    return jsonify({"message": "Complaint updated successfully"})


@app.route("/api/complaints/<int:complaint_id>", methods=["PUT"])
@role_required("Admin", "Staff")
def update_complaint(complaint_id):
    return update_complaint_record(
        complaint_id,
        request.get_json() or {}
    )


@app.route("/api/complaints/<int:complaint_id>/assign", methods=["PUT"])
@role_required("Admin")
def assign_complaint(complaint_id):
    data = request.get_json() or {}

    if "staff_id" not in data:
        return jsonify({"message": "Staff ID is required"}), 400

    return update_complaint_record(complaint_id, {
        "staff_id": data.get("staff_id")
    })


@app.route("/api/complaints/<int:complaint_id>/priority", methods=["PUT"])
@role_required("Admin", "Staff")
def update_priority(complaint_id):
    data = request.get_json() or {}

    return update_complaint_record(complaint_id, {
        "priority": data.get("priority")
    })


# ---------------- COMPLAINT HISTORY ----------------

@app.route("/api/complaints/<int:complaint_id>/history", methods=["GET"])
@login_required
def complaint_history(complaint_id):
    complaint, allowed = get_complaint_access(complaint_id)

    if not complaint:
        return jsonify({"message": "Complaint not found"}), 404

    if not allowed:
        return jsonify({"message": "Access denied"}), 403

    conn = get_db()
    cur = conn.cursor()

    cur.execute("""
        SELECT
            h.*,
            u.name AS changed_by_name,
            h.status AS new_status
        FROM complaint_history h
        LEFT JOIN users u ON h.changed_by = u.id
        WHERE h.complaint_id = ?
        ORDER BY h.id ASC
    """, (complaint_id,))

    rows = [dict(row) for row in cur.fetchall()]
    conn.close()

    history = []

    previous_status = None

    for row in rows:
        row["old_status"] = previous_status
        history.append(row)
        previous_status = row["status"]

    return jsonify(history)


# ---------------- ATTACHMENT / IMAGE ----------------

@app.route("/api/complaints/<int:complaint_id>/image", methods=["GET"])
@app.route("/api/complaints/<int:complaint_id>/attachment", methods=["GET"])
@login_required
def complaint_image(complaint_id):
    complaint, allowed = get_complaint_access(complaint_id)

    if not complaint:
        return jsonify({"message": "Complaint not found"}), 404

    if not allowed:
        return jsonify({"message": "Access denied"}), 403

    filename = complaint["image"]

    if not filename:
        return jsonify({"message": "Attachment not found"}), 404

    return send_from_directory(UPLOAD_FOLDER, filename)


# ---------------- FEEDBACK ----------------

@app.route("/api/complaints/<int:complaint_id>/feedback", methods=["POST"])
@role_required("Student")
def submit_feedback(complaint_id):
    data = request.get_json() or {}

    rating = data.get("rating")
    comment = data.get("comment", "").strip()

    if not isinstance(rating, int) or rating < 1 or rating > 5:
        return jsonify({"message": "Rating must be between 1 and 5"}), 400

    conn = get_db()
    cur = conn.cursor()

    cur.execute("""
        SELECT * FROM complaints
        WHERE id = ? AND student_id = ?
    """, (complaint_id, g.user["id"]))

    complaint = cur.fetchone()

    if not complaint:
        conn.close()
        return jsonify({"message": "Complaint not found"}), 404

    if complaint["status"] != "Resolved":
        conn.close()
        return jsonify({"message": "Feedback is available after resolution"}), 400

    try:
        cur.execute("""
            INSERT INTO feedback
            (complaint_id, student_id, rating, comment, created_at)
            VALUES (?, ?, ?, ?, ?)
        """, (complaint_id, g.user["id"], rating, comment, now()))

        conn.commit()
        conn.close()

        return jsonify({"message": "Feedback submitted successfully"}), 201

    except sqlite3.IntegrityError:
        conn.close()
        return jsonify({"message": "Feedback already submitted"}), 409


@app.route("/api/feedback", methods=["GET"])
@login_required
def get_feedback():
    conn = get_db()
    cur = conn.cursor()

    query = """
        SELECT
            f.*,
            u.name AS student_name,
            u.email AS student_email,
            c.title AS complaint_title
        FROM feedback f
        LEFT JOIN users u ON f.student_id = u.id
        LEFT JOIN complaints c ON f.complaint_id = c.id
    """

    params = []

    if g.user["role"] == "Student":
        query += " WHERE f.student_id = ?"
        params.append(g.user["id"])

    elif g.user["role"] != "Admin":
        conn.close()
        return jsonify({"message": "Access denied"}), 403

    query += " ORDER BY f.id DESC"

    cur.execute(query, params)
    feedback = [dict(row) for row in cur.fetchall()]

    conn.close()
    return jsonify(feedback)


# ---------------- DASHBOARD / ANALYTICS ----------------

@app.route("/api/dashboard", methods=["GET"])
@login_required
def dashboard():
    conn = get_db()
    cur = conn.cursor()

    query = "SELECT * FROM complaints WHERE 1=1"
    params = []

    if g.user["role"] == "Student":
        query += " AND student_id = ?"
        params.append(g.user["id"])

    elif g.user["role"] == "Staff":
        query += " AND assigned_to = ?"
        params.append(g.user["id"])

    cur.execute(query, params)
    complaints = [dict(row) for row in cur.fetchall()]

    total = len(complaints)
    pending = sum(c["status"] == "Pending" for c in complaints)
    in_progress = sum(c["status"] == "In Progress" for c in complaints)
    resolved = sum(c["status"] == "Resolved" for c in complaints)
    critical = sum(c["priority"] == "Critical" for c in complaints)

    conn.close()

    return jsonify({
        "total": total,
        "pending": pending,
        "in_progress": in_progress,
        "resolved": resolved,
        "critical": critical,
        "total_complaints": total
    })


@app.route("/api/analytics", methods=["GET"])
@role_required("Admin", "Staff")
def analytics():
    conn = get_db()
    cur = conn.cursor()

    if g.user["role"] == "Staff":
        cur.execute("""
            SELECT * FROM complaints
            WHERE assigned_to = ?
        """, (g.user["id"],))
    else:
        cur.execute("SELECT * FROM complaints")

    complaints = [dict(row) for row in cur.fetchall()]

    total = len(complaints)
    pending = sum(c["status"] == "Pending" for c in complaints)
    in_progress = sum(c["status"] == "In Progress" for c in complaints)
    resolved = sum(c["status"] == "Resolved" for c in complaints)

    categories = {}

    for item in complaints:
        category = item["category"] or "Other"
        categories[category] = categories.get(category, 0) + 1

    conn.close()

    return jsonify({
        "total_complaints": total,
        "pending": pending,
        "in_progress": in_progress,
        "resolved": resolved,
        "category_wise": [
            {"category": key, "count": value}
            for key, value in categories.items()
        ]
    })


# ---------------- ERROR HANDLERS ----------------

@app.errorhandler(413)
def file_too_large(error):
    return jsonify({
        "message": "Attachment is too large. Maximum size is 5 MB."
    }), 413


@app.errorhandler(404)
def not_found(error):
    return jsonify({"message": "Requested route was not found"}), 404


if __name__ == "__main__":
    app.run(debug=True, port=5000)
