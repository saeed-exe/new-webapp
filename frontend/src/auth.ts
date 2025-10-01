// src/auth.ts
export function saveAuth(token: string, user: any) {
    localStorage.setItem("token", token);
    localStorage.setItem("user", JSON.stringify(user));
}
export function clearAuth() {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
}
export function getUser() {
    const s = localStorage.getItem("user");
    return s ? JSON.parse(s) : null;
}
