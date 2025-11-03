// src/pages/Login.js
import React, { useState } from "react";
import { signInWithEmailAndPassword } from "firebase/auth";
import { auth } from "../firebase";
import { useNavigate } from "react-router-dom";

export default function Login() {
  const [email, setEmail] = useState("junior@manager.com");
  const [password, setPassword] = useState("Joaquim2022#");
  const [error, setError] = useState("");
  const navigate = useNavigate();

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    try {
      await signInWithEmailAndPassword(auth, email, password);
      navigate("/");
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="row justify-content-center">
      <div className="col-md-5">
        <div className="card">
          <div className="card-body">
            <h3 className="mb-3">Sign in</h3>
            {error && <div className="alert alert-danger">{error}</div>}
            <form onSubmit={handleSubmit}>
              <div className="mb-3">
                <label>Email</label>
                <input className="form-control" value={email}
                       onChange={e => setEmail(e.target.value)} />
              </div>
              <div className="mb-3">
                <label>Password</label>
                <input className="form-control" type="password" value={password}
                       onChange={e => setPassword(e.target.value)} />
              </div>
              <button className="btn btn-primary w-100" type="submit">Login</button>
            </form>
            <p className="text-muted mt-3" style={{fontSize: 12}}>
              Tip: Use your manager or agent credentials (Email/Password).
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
