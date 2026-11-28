import React from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";

function Navbar() {
  const location = useLocation();
  const navigate = useNavigate();

  let user = {};
  try {
    user = JSON.parse(localStorage.getItem("user") || "{}");
  } catch (error) {
    user = {};
  }

  const displayName = user.business_name || user.name || "Workspace";

  const handleSignOut = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    navigate("/login");
  };

  const isDashboardActive =
    location.pathname === "/" || location.pathname === "/dashboard";
  const isDecisionsActive =
    location.pathname === "/decisions" ||
    location.pathname.startsWith("/decisions/");
  const isProfileActive = location.pathname === "/profile";

  return (
    <header style={styles.header}>
      <div style={styles.container}>
        <Link to="/" style={styles.brand}>
          <div style={styles.logoBox}>
            <span style={styles.logoText}>S</span>
          </div>
          <div>
            <div style={styles.brandTitle}>SmartTrack</div>
            <div style={styles.brandSub}>Decision Intelligence</div>
          </div>
        </Link>

        <nav style={styles.nav}>
          <Link
            to="/"
            style={{
              ...styles.navLink,
              ...(isDashboardActive ? styles.navLinkActive : {}),
            }}
          >
            Dashboard
          </Link>
          <Link
            to="/decisions"
            style={{
              ...styles.navLink,
              ...(isDecisionsActive ? styles.navLinkActive : {}),
            }}
          >
            Decisions
          </Link>
        </nav>

        <div style={styles.right}>
          <Link to="/decisions/add" style={styles.newButton}>
            + New Decision
          </Link>
          <div style={styles.userBox}>
            <div style={styles.avatar}>
              {displayName.charAt(0).toUpperCase()}
            </div>
            <div style={styles.userInfo}>
              <span style={styles.userName}>{displayName}</span>
              <span style={styles.userRole}>Workspace</span>
            </div>
          </div>
          <Link
            to="/profile"
            style={{
              ...styles.iconBtn,
              ...(isProfileActive ? styles.iconBtnActive : {}),
            }}
          >
            ⚙️
          </Link>
          <button onClick={handleSignOut} style={styles.signOutButton}>
            Sign Out
          </button>
        </div>
      </div>
    </header>
  );
}

const styles = {
  header: {
    position: "sticky",
    top: 0,
    zIndex: 1000,
    width: "100%",
    background: "rgba(255, 255, 255, 0.92)",
    backdropFilter: "blur(14px)",
    WebkitBackdropFilter: "blur(14px)",
    borderBottom: "1px solid rgba(110, 90, 240, 0.10)",
    boxShadow: "0 8px 30px rgba(22, 28, 45, 0.06)",
  },
  container: {
    maxWidth: "1280px",
    margin: "0 auto",
    padding: "14px 24px",
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: "20px",
  },
  brand: {
    display: "flex",
    alignItems: "center",
    gap: "12px",
    textDecoration: "none",
    minWidth: "220px",
  },
  logoBox: {
    width: "44px",
    height: "44px",
    borderRadius: "14px",
    background: "linear-gradient(135deg, #7c6cff 0%, #5b4cf0 100%)",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    boxShadow: "0 10px 22px rgba(91, 76, 240, 0.25)",
    flexShrink: 0,
  },
  logoText: {
    color: "#ffffff",
    fontSize: "24px",
    fontWeight: "800",
    lineHeight: 1,
  },
  brandTitle: {
    fontSize: "24px",
    fontWeight: "800",
    letterSpacing: "-0.4px",
    color: "#1f2340",
  },
  brandSub: {
    fontSize: "12px",
    color: "#7b8199",
    marginTop: "2px",
    fontWeight: "500",
  },
  nav: {
    display: "flex",
    alignItems: "center",
    gap: "10px",
    background: "#f5f3ff",
    padding: "6px",
    borderRadius: "16px",
    border: "1px solid rgba(124, 108, 255, 0.10)",
  },
  navLink: {
    textDecoration: "none",
    color: "#5f667d",
    fontSize: "15px",
    fontWeight: "700",
    padding: "12px 18px",
    borderRadius: "12px",
    transition: "all 0.25s ease",
  },
  navLinkActive: {
    color: "#5b4cf0",
    background: "#ebe8ff",
    boxShadow: "inset 0 0 0 1px rgba(91, 76, 240, 0.08)",
  },
  right: {
    display: "flex",
    alignItems: "center",
    gap: "14px",
  },
  newButton: {
    textDecoration: "none",
    background: "linear-gradient(135deg, #7c6cff 0%, #5b4cf0 100%)",
    color: "#fff",
    fontWeight: "700",
    fontSize: "15px",
    padding: "13px 22px",
    borderRadius: "14px",
    boxShadow: "0 12px 24px rgba(91, 76, 240, 0.22)",
    whiteSpace: "nowrap",
  },
  userBox: {
    display: "flex",
    alignItems: "center",
    gap: "10px",
    padding: "8px 12px",
    borderRadius: "14px",
    background: "#ffffff",
    border: "1px solid #ececf4",
  },
  avatar: {
    width: "38px",
    height: "38px",
    borderRadius: "50%",
    background: "linear-gradient(135deg, #ede9ff 0%, #dcd6ff 100%)",
    color: "#5b4cf0",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontWeight: "800",
    fontSize: "15px",
    flexShrink: 0,
  },
  userInfo: {
    display: "flex",
    flexDirection: "column",
    lineHeight: 1.1,
  },
  userName: {
    fontSize: "14px",
    fontWeight: "700",
    color: "#1f2340",
  },
  userRole: {
    fontSize: "12px",
    color: "#8b90a7",
    marginTop: "4px",
  },
  iconBtn: {
    textDecoration: "none",
    fontSize: "20px",
    padding: "8px",
    borderRadius: "10px",
    background: "white",
    border: "1px solid #ececf4",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    transition: "all 0.2s",
  },
  iconBtnActive: {
    background: "#ebe8ff",
    border: "1px solid #c5b8ff",
  },
  signOutButton: {
    border: "1px solid #e6e8f0",
    background: "#fff",
    color: "#5f667d",
    padding: "12px 18px",
    borderRadius: "12px",
    fontSize: "14px",
    fontWeight: "700",
    cursor: "pointer",
  },
};

export default Navbar;
