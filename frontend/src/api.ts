const API_ROOT = import.meta.env.VITE_API_URL ?? "http://localhost:4000/api";

export async function apiFetch(path: string, opts: RequestInit = {}) {
  const token = localStorage.getItem("token");
  const headers: any = { "Content-Type": "application/json", ...(opts.headers || {}) };
  if (token) headers["Authorization"] = `Bearer ${token}`;
  const res = await fetch(`${API_ROOT}${path}`, { ...opts, headers });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err: any = new Error(body.message || "API error");
    err.status = res.status;
    err.body = body;
    throw err;
  }
  return body;
}
