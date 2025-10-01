import React, { useEffect, useState } from "react";
import { apiFetch } from "../api";
import { getUser, clearAuth } from "../auth";
import { useNavigate } from "react-router-dom";

type Task = {
    id: number;
    title: string;
    description?: string;
    completed?: number;
    created_at?: string;
};

const Dashboard: React.FC = () => {
    const [profile, setProfile] = useState<any>(null);
    const [tasks, setTasks] = useState<Task[]>([]);
    const [query, setQuery] = useState("");
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [form, setForm] = useState({ title: "", description: "" });
    const [editing, setEditing] = useState<Task | null>(null);
    const navigate = useNavigate();

    useEffect(() => {
        const user = getUser();
        if (!user) {
            navigate("/login");
            return;
        }
        fetchProfile();
        fetchTasks();
    }, []);

    async function fetchProfile() {
        try {
            const res = await apiFetch("/profile", { method: "GET" });
            setProfile(res.user);
        } catch (err: any) {
            handleApiError(err);
        }
    }

    async function fetchTasks(q = query) {
        setLoading(true);
        try {
            const path = q ? `/tasks?q=${encodeURIComponent(q)}` : "/tasks";
            const res = await apiFetch(path, { method: "GET" });
            setTasks(res.tasks || []);
        } catch (err: any) {
            handleApiError(err);
        } finally {
            setLoading(false);
        }
    }

    function handleApiError(err: any) {
        console.error(err);
        if (err?.status === 401) {
            clearAuth();
            navigate("/login");
            return;
        }
        setError(err?.body?.message || err.message || "API error");
    }

    async function handleCreateOrUpdate(e?: React.FormEvent) {
        e?.preventDefault();
        setError(null);
        if (!form.title.trim()) return setError("Title is required.");

        try {
            if (editing) {
                await apiFetch(`/tasks/${editing.id}`, {
                    method: "PUT",
                    body: JSON.stringify({ title: form.title, description: form.description }),
                });
                setEditing(null);
            } else {
                await apiFetch("/tasks", {
                    method: "POST",
                    body: JSON.stringify({ title: form.title, description: form.description }),
                });
            }
            setForm({ title: "", description: "" });
            await fetchTasks();
        } catch (err: any) {
            handleApiError(err);
        }
    }

    async function handleDelete(id: number) {
        if (!confirm("Delete this task?")) return;
        try {
            await apiFetch(`/tasks/${id}`, { method: "DELETE" });
            setTasks((s) => s.filter((t) => t.id !== id));
        } catch (err: any) {
            handleApiError(err);
        }
    }

    function startEdit(task: Task) {
        setEditing(task);
        setForm({ title: task.title, description: task.description || "" });
        window.scrollTo({ top: 0, behavior: "smooth" });
    }

    async function handleLogout() {
        clearAuth();
        navigate("/login");
    }

    return (
        <div className="container">
            <div className="row space" style={{ marginBottom: 12 }}>
                <h2>Dashboard</h2>
                <div>
                    <span style={{ marginRight: 12 }} className="small">Signed in as <strong>{profile?.name || "..."}</strong></span>
                    <button className="btn btn-danger" onClick={handleLogout}>Logout</button>
                </div>
            </div>

            <div className="tasks-grid">
                <div>
                    <div className="card">
                        <h3 className="mb-4">Create Task</h3>
                        {error && <div className="error mb-4">{error}</div>}
                        <form onSubmit={handleCreateOrUpdate} className="form">
                            <input className="input" placeholder="Title" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
                            <textarea className="input" rows={4} placeholder="Description (optional)" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
                            <div className="row">
                                <button className="btn" type="submit">{editing ? "Update Task" : "Create Task"}</button>
                                {editing && <button type="button" className="btn btn-outline" onClick={() => { setEditing(null); setForm({ title: "", description: "" }); }}>Cancel</button>}
                            </div>
                        </form>
                    </div>

                    <div className="card mt-6">
                        <h3>Search / Filter</h3>
                        <div className="row mt-6">
                            <input className="input" placeholder="Search tasks..." value={query} onChange={(e) => setQuery(e.target.value)} />
                            <button className="btn" onClick={() => fetchTasks()}>Search</button>
                            <button className="btn btn-outline" onClick={() => { setQuery(""); fetchTasks(""); }}>Clear</button>
                        </div>
                    </div>
                </div>

                <div>
                    <div className="card">
                        <h3 className="mb-4">Your Tasks {loading ? "(loading...)" : `(${tasks.length})`}</h3>
                        {tasks.length === 0 && <div className="small">No tasks yet — create one!</div>}
                        <div style={{ marginTop: 12, display: "flex", flexDirection: "column", gap: 10 }}>
                            {tasks.map((t) => (
                                <div key={t.id} className="task">
                                    <div style={{ flex: 1 }}>
                                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 12 }}>
                                            <strong>{t.title}</strong>
                                            <span className="small">{t.created_at ? new Date(t.created_at).toLocaleString() : ""}</span>
                                        </div>
                                        {t.description && <div className="meta">{t.description}</div>}
                                    </div>
                                    <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                                        <button className="btn-sm btn-outline" onClick={() => startEdit(t)}>Edit</button>
                                        <button className="btn-sm btn-danger" onClick={() => handleDelete(t.id)}>Delete</button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            </div>

        </div>
    );
};

export default Dashboard;
