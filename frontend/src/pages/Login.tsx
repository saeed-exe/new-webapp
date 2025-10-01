import React, { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { apiFetch } from "../api";
import { saveAuth } from "../auth";

const Login: React.FC = () => {
    const [form, setForm] = useState({ email: "", password: "" });
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const navigate = useNavigate();

    async function handleSubmit(e: React.FormEvent) {
        e.preventDefault();
        setError(null);

        if (!form.email || !form.password) {
            setError("Please provide both email and password.");
            return;
        }

        setLoading(true);
        try {
            const res = await apiFetch("/auth/login", {
                method: "POST",
                body: JSON.stringify(form),
            });
            saveAuth(res.token, res.user);
            navigate("/dashboard");
        } catch (err: any) {
            setError(err?.body?.message || err.message || "Login failed");
        } finally {
            setLoading(false);
        }
    }

    return (
        <div className="container">
            <div className="card" style={{ maxWidth: 520, margin: "0 auto" }}>
                <h2 className="mb-4">Login</h2>
                {error && <div className="error mb-4">{error}</div>}
                <form onSubmit={handleSubmit} className="form">
                    <input
                        className="input"
                        placeholder="Email"
                        value={form.email}
                        onChange={(e) => setForm({ ...form, email: e.target.value })}
                        autoComplete="email"
                    />
                    <input
                        className="input"
                        placeholder="Password"
                        type="password"
                        value={form.password}
                        onChange={(e) => setForm({ ...form, password: e.target.value })}
                        autoComplete="current-password"
                    />
                    <div className="row space">
                        <button className="btn" disabled={loading}>{loading ? "Logging in..." : "Login"}</button>
                        <Link to="/register" className="btn btn-outline">Create account</Link>
                    </div>
                </form>
                <p className="small mt-6">If the backend is on a non-default URL, set <code>VITE_API_URL</code> in <code>.env</code>.</p>
            </div>
        </div>
    );
};

export default Login;
