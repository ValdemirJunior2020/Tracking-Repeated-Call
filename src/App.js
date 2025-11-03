// src/App.js
import React from "react";
import { BrowserRouter, Routes, Route, Link } from "react-router-dom";
import { AuthProvider, useAuth } from "./authContext";
import PrivateRoute from "./components/PrivateRoute";
import AdminOnly from "./components/AdminOnly";
import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import Agents from "./pages/Agents";
import Assignments from "./pages/Assignments";
import { auth } from "./firebase";

function TopNav() {
  const { user, claims } = useAuth();
  return (
    <nav className="navbar navbar-expand-lg navbar-light bg-light px-3">
      <Link className="navbar-brand" to="/">Repeated Calls</Link>
      <div className="collapse navbar-collapse">
        <ul className="navbar-nav me-auto">
          <li className="nav-item"><Link className="nav-link" to="/">Dashboard</Link></li>
          <li className="nav-item"><Link className="nav-link" to="/assignments">Assignments</Link></li>
          {claims.admin && (
            <li className="nav-item"><Link className="nav-link" to="/agents">Agents (Admin)</Link></li>
          )}
        </ul>
        <div className="d-flex">
          {user ? (
            <button className="btn btn-outline-secondary" onClick={() => auth.signOut()}>Logout</button>
          ) : (
            <Link className="btn btn-primary" to="/login">Login</Link>
          )}
        </div>
      </div>
    </nav>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <TopNav />
        <div className="container py-4">
          <Routes>
            <Route path="/login" element={<Login />} />
            <Route path="/" element={
              <PrivateRoute><Dashboard /></PrivateRoute>
            } />
            <Route path="/assignments" element={
              <PrivateRoute><Assignments /></PrivateRoute>
            } />
            <Route path="/agents" element={
              <PrivateRoute>
                <AdminOnly fallback={<div className="alert alert-warning">Admins only.</div>}>
                  <Agents />
                </AdminOnly>
              </PrivateRoute>
            } />
          </Routes>
        </div>
      </BrowserRouter>
    </AuthProvider>
  );
}
