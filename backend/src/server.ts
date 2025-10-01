// src/server.ts
import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import mysql from "mysql2/promise";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";

dotenv.config();
const app = express();
app.use(cors());
app.use(express.json());

const PORT = process.env.PORT || 4000;
const JWT_SECRET = process.env.JWT_SECRET || "change_me";
const SALT_ROUNDS = 10;

const pool = mysql.createPool({
    host: process.env.DB_HOST || "127.0.0.1",
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER || "root",
    password: process.env.DB_PASSWORD || "",
    database: process.env.DB_NAME || "scalable_app",
    connectionLimit: 10
});

function signJwt(payload: object) {
    return jwt.sign(payload, JWT_SECRET, { expiresIn: "1h" });
}

function verifyJwt(token: string) {
    return jwt.verify(token, JWT_SECRET);
}

async function authMiddleware(req: any, res: any, next: any) {
    const auth = req.headers.authorization;
    if (!auth) return res.status(401).json({ message: "Missing auth header" });
    const token = auth.split(" ")[1];
    try {
        const payload: any = verifyJwt(token);
        req.user = payload;
        next();
    } catch (err) {
        return res.status(401).json({ message: "Invalid token" });
    }
}


app.get("/api/health", (_, res) => res.json({ ok: true }));

app.post("/api/auth/register", async (req, res) => {
    const { name, email, password } = req.body;
    if (!name || !email || !password) return res.status(400).json({ message: "Missing fields" });

    const conn = await pool.getConnection();
    try {
        const [rows]: any = await conn.query("SELECT id FROM users WHERE email = ?", [email]);
        if (rows.length) return res.status(400).json({ message: "Email exists" });
        const hashed = await bcrypt.hash(password, SALT_ROUNDS);
        const [result]: any = await conn.query("INSERT INTO users (name,email,password) VALUES (?,?,?)", [name, email, hashed]);
        const userId = result.insertId;
        const token = signJwt({ id: userId, email });
        res.json({ token, user: { id: userId, name, email } });
    } finally {
        conn.release();
    }
});

app.post("/api/auth/login", async (req, res) => {
    const { email, password } = req.body;
    if (!email || !password) return res.status(400).json({ message: "Missing fields" });

    const conn = await pool.getConnection();
    try {
        const [rows]: any = await conn.query("SELECT id,name,email,password FROM users WHERE email = ?", [email]);
        if (rows.length === 0) return res.status(401).json({ message: "Invalid credentials" });
        const user = rows[0];
        const ok = await bcrypt.compare(password, user.password);
        if (!ok) return res.status(401).json({ message: "Invalid credentials" });
        const token = signJwt({ id: user.id, email: user.email });
        res.json({ token, user: { id: user.id, name: user.name, email: user.email } });
    } finally {
        conn.release();
    }
});

app.get("/api/profile", authMiddleware, async (req: any, res) => {
    const conn = await pool.getConnection();
    try {
        const [rows]: any = await conn.query("SELECT id,name,email FROM users WHERE id = ?", [req.user.id]);
        res.json({ user: rows[0] });
    } finally {
        conn.release();
    }
});

app.post("/api/tasks", authMiddleware, async (req: any, res) => {
    const { title, description } = req.body;
    if (!title) return res.status(400).json({ message: "Missing title" });
    const conn = await pool.getConnection();
    try {
        const [result]: any = await conn.query("INSERT INTO tasks (user_id,title,description) VALUES (?,?,?)", [req.user.id, title, description || ""]);
        res.json({ id: result.insertId, title, description });
    } finally {
        conn.release();
    }
});

app.get("/api/tasks", authMiddleware, async (req: any, res) => {
    const q = (req.query.q as string) || "";
    const conn = await pool.getConnection();
    try {
        let sql = "SELECT id,title,description,completed,created_at FROM tasks WHERE user_id = ?";
        const params: any[] = [req.user.id];
        if (q) {
            sql += " AND (title LIKE ? OR description LIKE ?)";
            params.push(`%${q}%`, `%${q}%`);
        }
        sql += " ORDER BY created_at DESC";
        const [rows]: any = await conn.query(sql, params);
        res.json({ tasks: rows });
    } finally {
        conn.release();
    }
});

app.put("/api/tasks/:id", authMiddleware, async (req: any, res) => {
    const id = Number(req.params.id);
    const { title, description, completed } = req.body;
    const conn = await pool.getConnection();
    try {
        const updates: string[] = [];
        const params: any[] = [];
        if (title !== undefined) { updates.push("title = ?"); params.push(title); }
        if (description !== undefined) { updates.push("description = ?"); params.push(description); }
        if (completed !== undefined) { updates.push("completed = ?"); params.push(completed ? 1 : 0); }
        if (updates.length === 0) return res.status(400).json({ message: "No fields" });
        params.push(id, req.user.id);
        await conn.query(`UPDATE tasks SET ${updates.join(", ")} WHERE id = ? AND user_id = ?`, params);
        res.json({ message: "Updated" });
    } finally {
        conn.release();
    }
});

app.delete("/api/tasks/:id", authMiddleware, async (req: any, res) => {
    const id = Number(req.params.id);
    const conn = await pool.getConnection();
    try {
        await conn.query("DELETE FROM tasks WHERE id = ? AND user_id = ?", [id, req.user.id]);
        res.json({ message: "Deleted" });
    } finally {
        conn.release();
    }
});

app.listen(PORT, () => {
    console.log(`Backend listening on http://localhost:${PORT}`);
});
