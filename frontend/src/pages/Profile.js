import React, { useState } from "react";
import axios from "axios";

const API = process.env.REACT_APP_API_URL || "http://localhost:3001/api";

function Profile() {
  let user = {};
  try { user = JSON.parse(localStorage.getItem("user") || "{}"); } catch { user = {}; }

  const nameParts = (user.name || "").split(" ");
  const [profileForm, setProfileForm] = useState({
    name: nameParts[0] || "",
    surname: nameParts.slice(1).join(" ") || "",
    business_name: user.business_name || "",
    email: user.email || "",
  });
  const [passwordForm, setPasswordForm] = useState({ currentPassword: "", newPassword: "", confirmPassword: "" });
  const [profileMsg, setProfileMsg] = useState({ text: "", type: "" });
  const [passwordMsg, setPasswordMsg] = useState({ text: "", type: "" });
  const [profileLoading, setProfileLoading] = useState(false);
  const [passwordLoading, setPasswordLoading] = useState(false);

  const token = localStorage.getItem("token");
  const authHeader = { Authorization: `Bearer ${token}` };

  const handleProfileSave = async (e) => {
    e.preventDefault();
    setProfileLoading(true);
    setProfileMsg({ text: "", type: "" });
    try {
      await axios.put(`${API}/auth/profile`, {
        name: (profileForm.name + " " + profileForm.surname).trim(),
        business_name: profileForm.business_name,
        email: profileForm.email,
      }, { headers: authHeader });
      localStorage.setItem("user", JSON.stringify({ ...user, name: (profileForm.name + " " + profileForm.surname).trim(), business_name: profileForm.business_name, email: profileForm.email }));
      setProfileMsg({ text: "Profile updated successfully!", type: "success" });
    } catch (err) {
      setProfileMsg({ text: err.response?.data?.error || "Update failed", type: "error" });
    }
    setProfileLoading(false);
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    setPasswordMsg({ text: "", type: "" });
    if (passwordForm.newPassword !== passwordForm.confirmPassword) { setPasswordMsg({ text: "Passwords do not match", type: "error" }); return; }
    if (passwordForm.newPassword.length < 6) { setPasswordMsg({ text: "Min 6 characters", type: "error" }); return; }
    setPasswordLoading(true);
    try {
      await axios.put(`${API}/auth/change-password`, { currentPassword: passwordForm.currentPassword, newPassword: passwordForm.newPassword }, { headers: authHeader });
      setPasswordMsg({ text: "Password changed!", type: "success" });
      setPasswordForm({ currentPassword: "", newPassword: "", confirmPassword: "" });
    } catch (err) {
      setPasswordMsg({ text: err.response?.data?.error || "Failed", type: "error" });
    }
    setPasswordLoading(false);
  };

  const displayName = user.business_name || user.name || "User";

  return (
    <div style={{ maxWidth: 900, margin: "0 auto", padding: "32px 24px" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 20, marginBottom: 32, background: "linear-gradient(135deg,#ebe8ff,#f5f3ff)", borderRadius: 16, padding: "24px 28px", border: "1px solid rgba(124,108,255,0.15)" }}>
        <div style={{ width: 72, height: 72, borderRadius: "50%", background: "linear-gradient(135deg,#7c6cff,#5b4cf0)", color: "white", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 30, fontWeight: 800, boxShadow: "0 8px 20px rgba(91,76,240,0.3)" }}>
          {displayName.charAt(0).toUpperCase()}
        </div>
        <div>
          <h1 style={{ margin: 0, fontSize: 22, fontWeight: 800, color: "#1f2340" }}>{user.name || "User"}</h1>
          <p style={{ margin: "4px 0 0", fontSize: 14, color: "#636e8a" }}>{user.email || ""}</p>
          {user.business_name && <p style={{ margin: "4px 0 0", fontSize: 13, color: "#7c6cff", fontWeight: 600 }}>{user.business_name}</p>}
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 24 }}>
        <div style={{ background: "white", borderRadius: 16, padding: "28px 24px", border: "1px solid #ececf4", boxShadow: "0 4px 16px rgba(22,28,45,0.06)" }}>
          <h2 style={{ margin: "0 0 20px", fontSize: 17, fontWeight: 700, color: "#1f2340" }}>👤 Profile Information</h2>
          <form onSubmit={handleProfileSave} style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            <div style={{ display: "flex", gap: 12 }}>
              <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 6 }}>
                <label style={{ fontSize: 13, fontWeight: 600, color: "#5f667d" }}>First Name</label>
                <input style={{ padding: "11px 14px", background: "#f5f5fb", border: "1px solid #e0e0f0", borderRadius: 8, fontSize: 14, outline: "none", color: "#333", width: "100%", boxSizing: "border-box" }} type="text" value={profileForm.name} onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })} required />
              </div>
              <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 6 }}>
                <label style={{ fontSize: 13, fontWeight: 600, color: "#5f667d" }}>Last Name</label>
                <input style={{ padding: "11px 14px", background: "#f5f5fb", border: "1px solid #e0e0f0", borderRadius: 8, fontSize: 14, outline: "none", color: "#333", width: "100%", boxSizing: "border-box" }} type="text" value={profileForm.surname} onChange={(e) => setProfileForm({ ...profileForm, surname: e.target.value })} />
              </div>
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
              <label style={{ fontSize: 13, fontWeight: 600, color: "#5f667d" }}>Email</label>
              <input style={{ padding: "11px 14px", background: "#f5f5fb", border: "1px solid #e0e0f0", borderRadius: 8, fontSize: 14, outline: "none", color: "#333", width: "100%", boxSizing: "border-box" }} type="email" value={profileForm.email} onChange={(e) => setProfileForm({ ...profileForm, email: e.target.value })} required />
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
              <label style={{ fontSize: 13, fontWeight: 600, color: "#5f667d" }}>Company</label>
              <input style={{ padding: "11px 14px", background: "#f5f5fb", border: "1px solid #e0e0f0", borderRadius: 8, fontSize: 14, outline: "none", color: "#333", width: "100%", boxSizing: "border-box" }} type="text" value={profileForm.business_name} onChange={(e) => setProfileForm({ ...profileForm, business_name: e.target.value })} />
            </div>
            {profileMsg.text && <div style={{ padding: "10px 14px", borderRadius: 8, fontSize: 13, textAlign: "center", background: profileMsg.type === "success" ? "#e8f5e9" : "#fde8e8", color: profileMsg.type === "success" ? "#2e7d32" : "#c0392b" }}>{profileMsg.text}</div>}
            <button type="submit" style={{ padding: 13, border: "none", borderRadius: 8, background: "linear-gradient(135deg,#7c6cff,#5b4cf0)", color: "white", fontSize: 15, fontWeight: 700, cursor: "pointer" }} disabled={profileLoading}>{profileLoading ? "Saving..." : "Save Changes"}</button>
          </form>
        </div>

        <div style={{ background: "white", borderRadius: 16, padding: "28px 24px", border: "1px solid #ececf4", boxShadow: "0 4px 16px rgba(22,28,45,0.06)" }}>
          <h2 style={{ margin: "0 0 20px", fontSize: 17, fontWeight: 700, color: "#1f2340" }}>🔒 Change Password</h2>
          <form onSubmit={handlePasswordChange} style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            {["currentPassword", "newPassword", "confirmPassword"].map((field, i) => (
              <div key={field} style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                <label style={{ fontSize: 13, fontWeight: 600, color: "#5f667d" }}>{["Current Password", "New Password", "Confirm New Password"][i]}</label>
                <input style={{ padding: "11px 14px", background: "#f5f5fb", border: "1px solid #e0e0f0", borderRadius: 8, fontSize: 14, outline: "none", color: "#333", width: "100%", boxSizing: "border-box" }} type="password" value={passwordForm[field]} onChange={(e) => setPasswordForm({ ...passwordForm, [field]: e.target.value })} required />
              </div>
            ))}
            {passwordMsg.text && <div style={{ padding: "10px 14px", borderRadius: 8, fontSize: 13, textAlign: "center", background: passwordMsg.type === "success" ? "#e8f5e9" : "#fde8e8", color: passwordMsg.type === "success" ? "#2e7d32" : "#c0392b" }}>{passwordMsg.text}</div>}
            <button type="submit" style={{ padding: 13, border: "none", borderRadius: 8, background: "linear-gradient(135deg,#d040fb,#9c27b0)", color: "white", fontSize: 15, fontWeight: 700, cursor: "pointer" }} disabled={passwordLoading}>{passwordLoading ? "Changing..." : "Change Password"}</button>
          </form>
        </div>
      </div>
    </div>
  );
}

export default Profile;
