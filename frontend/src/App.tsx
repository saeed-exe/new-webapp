// src/App.tsx
import React from "react";
import { BrowserRouter as Router, Routes, Route, Link, Navigate } from "react-router-dom";
import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import Register from "./pages/Register";
import { getUser, clearAuth } from "./auth";
import "./app.css";

const Home: React.FC = () => {
    const user = getUser();
    return (
        <div className="container">
            <header className="site-header">
                <h1>Scalable Demo App</h1>
                <nav>
                    <Link to="/">Home</Link>
                    {!user && <Link to="/login">Login</Link>}
                    {!user && <Link to="/register" className="btn">Register</Link>}
                    {user && <Link to="/dashboard" className="btn">Dashboard</Link>}
                </nav>
            </header>

            <main className="card">
                <h2>Welcome</h2>
                <p>This is a minimal demo with JWT authentication and a tasks dashboard.</p>
                {user ? (
                    <div>
                        <p>Signed in as <strong>{user.name}</strong></p>
                        <button className="btn btn-danger" onClick={() => { clearAuth(); window.location.href = "/login"; }}>
                            Logout
                        </button>
                    </div>
                ) : (
                    <div className="home-actions">
                        <Link to="/login" className="btn">Login</Link>
                        <Link to="/register" className="btn btn-outline">Register</Link>
                        <Link to="/dashboard" className="btn btn-outline">Open Dashboard (will redirect to login)</Link>
                    </div>
                )}
            </main>
        </div>
    );
};

// Fallback ProtectedRoute — used by route itself inside Dashboard component too, but keep here for completeness.
const ProtectedRoute: React.FC<{ children: React.ReactElement }> = ({ children }) => {
    const user = getUser();
    if (!user) return <Navigate to="/login" replace />;
    return children;
};

const App: React.FC = () => {
    return (
        <Router>
            <Routes>
                <Route path="/" element={<Home />} />
                <Route path="/login" element={<Login />} />
                <Route path="/register" element={<Register />} />
                <Route
                    path="/dashboard"
                    element={
                        <ProtectedRoute>
                            <Dashboard />
                        </ProtectedRoute>
                    }
                />
                {/* 404 fallback */}
                <Route path="*" element={<div className="container"><div className="card"><h2>Page not found</h2></div></div>} />
            </Routes>
        </Router>
    );
};

export default App;
