import React, { useState } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";

const API = process.env.REACT_APP_API_URL || "http://localhost:8080/api";

function Login() {
  const [tab, setTab] = useState("login");
  const [loginForm, setLoginForm] = useState({ email: "", password: "" });
  const [registerForm, setRegisterForm] = useState({
    name: "",
    surname: "",
    business_name: "",
    email: "",
    password: "",
  });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const res = await axios.post(`${API}/auth/login`, loginForm);
      localStorage.setItem("token", res.data.token);
      localStorage.setItem("user", JSON.stringify(res.data.user));
      navigate("/");
    } catch (err) {
      setError(err.response?.data?.error || "Login failed");
    }
    setLoading(false);
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const res = await axios.post(`${API}/auth/register`, {
        name: registerForm.name + " " + registerForm.surname,
        email: registerForm.email,
        password: registerForm.password,
        business_name: registerForm.business_name,
      });
      localStorage.setItem("token", res.data.token);
      localStorage.setItem("user", JSON.stringify(res.data.user));
      navigate("/");
    } catch (err) {
      setError(err.response?.data?.error || "Registration failed");
    }
    setLoading(false);
  };

  return (
    <div style={styles.wrapper}>
      <div style={styles.bgShape1} />
      <div style={styles.bgShape2} />

      <div style={styles.card}>
        <div style={styles.logoArea}>
          <span style={styles.logoIcon}>⚡</span>
          <span style={styles.logoText}>
            <span style={styles.logoSmart}>Smart</span>
            <span style={styles.logoTrack}>Track</span>
          </span>
        </div>
        <p style={styles.tagline}>Track decisions. Measure outcomes.</p>
        <h2 style={styles.welcome}>Welcome to SmartTrack</h2>

        <div style={styles.tabs}>
          <button
            style={{
              ...styles.tab,
              ...(tab === "login" ? styles.activeTab : {}),
            }}
            onClick={() => {
              setTab("login");
              setError("");
            }}
          >
            Log In
          </button>
          <button
            style={{
              ...styles.tab,
              ...(tab === "register" ? styles.tabRight : styles.inactiveTab),
            }}
            onClick={() => {
              setTab("register");
              setError("");
            }}
          >
            Sign Up
          </button>
        </div>

        {error && <div style={styles.error}>{error}</div>}

        <div style={styles.forms}>
          <form onSubmit={handleLogin} style={styles.form}>
            <div style={styles.inputWrapper}>
              <span style={styles.inputIcon}>✉️</span>
              <input
                style={styles.input}
                type="email"
                placeholder="Email"
                value={loginForm.email}
                onChange={(e) =>
                  setLoginForm({ ...loginForm, email: e.target.value })
                }
                required={tab === "login"}
              />
            </div>
            <div style={styles.inputWrapper}>
              <span style={styles.inputIcon}>🔒</span>
              <input
                style={styles.input}
                type="password"
                placeholder="Password"
                value={loginForm.password}
                onChange={(e) =>
                  setLoginForm({ ...loginForm, password: e.target.value })
                }
                required={tab === "login"}
              />
            </div>
            <div style={styles.rememberRow}>
              <label style={styles.remember}>
                <input type="checkbox" style={{ marginRight: 6 }} /> Remember me
              </label>
              <span style={styles.forgot}>Forgot password?</span>
            </div>
            <button
              type="submit"
              style={{
                ...styles.btnLogin,
                ...(tab !== "login" ? styles.btnDisabled : {}),
              }}
              disabled={loading || tab !== "login"}
            >
              {loading && tab === "login" ? "Logging in..." : "Log In"}
            </button>
          </form>

          <div style={styles.divider} />

          <form onSubmit={handleRegister} style={styles.form}>
            <input
              style={styles.inputPlain}
              type="text"
              placeholder="Name"
              value={registerForm.name}
              onChange={(e) =>
                setRegisterForm({ ...registerForm, name: e.target.value })
              }
              required={tab === "register"}
            />
            <input
              style={styles.inputPlain}
              type="text"
              placeholder="Surname"
              value={registerForm.surname}
              onChange={(e) =>
                setRegisterForm({ ...registerForm, surname: e.target.value })
              }
              required={tab === "register"}
            />
            <input
              style={styles.inputPlain}
              type="text"
              placeholder="Company"
              value={registerForm.business_name}
              onChange={(e) =>
                setRegisterForm({
                  ...registerForm,
                  business_name: e.target.value,
                })
              }
              required={tab === "register"}
            />
            <input
              style={styles.inputPlain}
              type="email"
              placeholder="Email"
              value={registerForm.email}
              onChange={(e) =>
                setRegisterForm({ ...registerForm, email: e.target.value })
              }
              required={tab === "register"}
            />
            <input
              style={styles.inputPlain}
              type="password"
              placeholder="Password"
              value={registerForm.password}
              onChange={(e) =>
                setRegisterForm({ ...registerForm, password: e.target.value })
              }
              required={tab === "register"}
            />
            <button
              type="submit"
              style={{
                ...styles.btnRegister,
                ...(tab !== "register" ? styles.btnDisabled : {}),
              }}
              disabled={loading || tab !== "register"}
            >
              {loading && tab === "register" ? "Creating..." : "Create Account"}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}

const styles = {
  wrapper: {
    minHeight: "100vh",
    background:
      "linear-gradient(135deg, #c8d6f5 0%, #d4c8f5 40%, #e8c8f5 100%)",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    position: "relative",
    overflow: "hidden",
  },
  bgShape1: {
    position: "absolute",
    width: 500,
    height: 500,
    background:
      "radial-gradient(circle, rgba(120,100,255,0.25) 0%, transparent 70%)",
    top: -100,
    left: -100,
    borderRadius: "50%",
  },
  bgShape2: {
    position: "absolute",
    width: 400,
    height: 400,
    background:
      "radial-gradient(circle, rgba(200,100,255,0.2) 0%, transparent 70%)",
    bottom: -80,
    right: -80,
    borderRadius: "50%",
  },
  card: {
    background: "rgba(255,255,255,0.75)",
    backdropFilter: "blur(20px)",
    borderRadius: 20,
    padding: "40px 48px",
    width: "100%",
    maxWidth: 820,
    boxShadow: "0 8px 40px rgba(100,80,200,0.15)",
    border: "1px solid rgba(255,255,255,0.9)",
    position: "relative",
    zIndex: 1,
  },
  logoArea: {
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    marginBottom: 4,
  },
  logoIcon: { fontSize: 28 },
  logoText: { fontSize: 28, fontWeight: 700 },
  logoSmart: { color: "#4a3fcf" },
  logoTrack: { color: "#d040fb" },
  tagline: {
    textAlign: "center",
    color: "#888",
    fontSize: 13,
    marginBottom: 4,
  },
  welcome: {
    textAlign: "center",
    fontSize: 22,
    fontWeight: 600,
    color: "#2d2d4e",
    marginBottom: 20,
  },
  tabs: {
    display: "flex",
    background: "#f0f0f8",
    borderRadius: 30,
    padding: 4,
    width: 280,
    margin: "0 auto 24px",
  },
  tab: {
    flex: 1,
    padding: "8px 0",
    border: "none",
    borderRadius: 26,
    cursor: "pointer",
    fontSize: 14,
    fontWeight: 600,
    transition: "all 0.2s",
    background: "transparent",
    color: "#888",
  },
  activeTab: {
    background: "linear-gradient(135deg, #5b4fcf, #7c3aed)",
    color: "white",
    boxShadow: "0 2px 8px rgba(91,79,207,0.3)",
  },
  tabRight: {
    background: "linear-gradient(135deg, #d040fb, #9c27b0)",
    color: "white",
    boxShadow: "0 2px 8px rgba(208,64,251,0.3)",
  },
  inactiveTab: { background: "transparent", color: "#888" },
  error: {
    background: "#fde8e8",
    color: "#c0392b",
    padding: "10px 14px",
    borderRadius: 8,
    fontSize: 13,
    marginBottom: 16,
    textAlign: "center",
  },
  forms: { display: "flex", gap: 0, alignItems: "flex-start" },
  form: { flex: 1, display: "flex", flexDirection: "column", gap: 12 },
  divider: {
    width: 1,
    background: "#e0e0f0",
    margin: "0 24px",
    alignSelf: "stretch",
  },
  inputWrapper: {
    display: "flex",
    alignItems: "center",
    background: "#f5f5fb",
    borderRadius: 8,
    border: "1px solid #e0e0f0",
    padding: "0 12px",
  },
  inputIcon: { fontSize: 14, marginRight: 8 },
  input: {
    flex: 1,
    border: "none",
    background: "transparent",
    padding: "12px 0",
    fontSize: 14,
    outline: "none",
    color: "#333",
  },
  inputPlain: {
    width: "100%",
    padding: "12px 14px",
    background: "#f5f5fb",
    border: "1px solid #e0e0f0",
    borderRadius: 8,
    fontSize: 14,
    outline: "none",
    color: "#333",
    boxSizing: "border-box",
  },
  rememberRow: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    fontSize: 13,
  },
  remember: {
    color: "#666",
    display: "flex",
    alignItems: "center",
    cursor: "pointer",
  },
  forgot: { color: "#7c6aee", cursor: "pointer", fontSize: 13 },
  btnLogin: {
    padding: "13px",
    border: "none",
    borderRadius: 8,
    background: "linear-gradient(135deg, #4a6cf7, #6a3de8)",
    color: "white",
    fontSize: 15,
    fontWeight: 700,
    cursor: "pointer",
    boxShadow: "0 4px 15px rgba(74,108,247,0.4)",
    marginTop: 4,
  },
  btnRegister: {
    padding: "13px",
    border: "none",
    borderRadius: 8,
    background: "linear-gradient(135deg, #d040fb, #9c27b0)",
    color: "white",
    fontSize: 15,
    fontWeight: 700,
    cursor: "pointer",
    boxShadow: "0 4px 15px rgba(208,64,251,0.4)",
    marginTop: 4,
  },
  btnDisabled: { opacity: 0.5 },
};

export default Login;
