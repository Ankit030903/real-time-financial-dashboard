import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { loginWithGoogle } from "../auth/auth.service";
import "../styles/login.css";

export default function Login() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    const token = new URLSearchParams(window.location.search).get("token");
    if (token) {
      localStorage.setItem("token", token);
      navigate("/dashboard");
    }
  }, []);

  const handleLogin = () => {
    if (!email || !password) {
      setError("Please enter email and password");
      return;
    }
    setError("");
    setLoading(true);

   
    setTimeout(() => {
      setLoading(false);
      alert("Email login is demo-only. Use Google login.");
    }, 1200);
  };

  const handleGoogleLogin = () => {
    setLoading(true);
    loginWithGoogle();
  };

  return (
    <div className="login-page">
      <div className="login-card">
        <h2 className="title">FinSight Engine</h2>
        <p className="subtitle">Smart Financial Intelligence</p>

        <input
          type="email"
          placeholder="Email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />

        <input
          type="password"
          placeholder="Password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />

        {error && <p className="error">{error}</p>}

        <button className="login-btn" onClick={handleLogin} disabled={loading}>
          {loading ? <span className="spinner"></span> : "Sign In"}
        </button>

        <div className="divider">OR</div>

        <button
          className="google-btn"
          onClick={handleGoogleLogin}
          disabled={loading}
        >
          <img
            src="https://cdn-icons-png.flaticon.com/512/2991/2991148.png"
            alt="google"
          />
          {loading ? "Connecting..." : "Sign in with Google"}
        </button>
      </div>
    </div>
  );
}


