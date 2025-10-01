import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { apiFetch } from "../api";
import { saveAuth } from "../auth";

export default function Register() {
    const [form, setForm] = useState({ name: "", email: "", password: "" });
    const [err, setErr] = useState("");
    const nav = useNavigate();

    async function submit(e: any) {
        e.preventDefault(); setErr("");
        try {
            const res = await apiFetch("/auth/register", { method: "POST", body: JSON.stringify(form) });
            saveAuth(res.token, res.user);
            nav("/dashboard");
        } catch (err: any) { setErr(err.body?.message || err.message) }
    }

    return (
        <div className="p-6 max-w-md mx-auto">
            <h2 className="text-xl font-bold mb-4">Register</h2>
            <form onSubmit={submit} className="space-y-3">
                {err && <div className="text-red-600">{err}</div>}
                <input value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} placeholder="Name" />
                <input value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} placeholder="Email" />
                <input type="password" value={form.password} onChange={e => setForm({ ...form, password: e.target.value })} placeholder="Password" />
                <button type="submit">Register</button>
            </form>
        </div>
    );
}
