import React, { useState, useEffect, useMemo } from "react";
import { useNavigate, useParams } from "react-router-dom";

const API = process.env.REACT_APP_API_URL || "http://localhost:8080/api";

const CATEGORY_ICONS = {
  Pricing: { icon: "💲", color: "#7c6cff", bg: "#f0eeff" },
  Stock: { icon: "📦", color: "#00b894", bg: "#e8f8f5" },
  Personnel: { icon: "👥", color: "#0984e3", bg: "#e8f4fd" },
  Marketing: { icon: "📣", color: "#d040fb", bg: "#fce4ff" },
  Operations: { icon: "⚙️", color: "#e17055", bg: "#fdf0ed" },
  Other: { icon: "📌", color: "#636e72", bg: "#f5f6fa" },
};

function EditDecision() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [categories, setCategories] = useState([]);
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");
  const [formData, setFormData] = useState({
    title: "",
    category_id: "",
    description: "",
    expected_revenue: "",
    expected_cost: "",
    start_date: "",
    end_date: "",
    status: "aktif",
    tags: "",
    notes: "",
  });

  useEffect(() => {
    fetchDecision();
    fetchCategories();
  }, [id]);

  const fetchDecision = async () => {
    try {
      const token = localStorage.getItem("token");
      const res = await fetch(`${API}/decisions/${id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (data.success) {
        const d = data.data;
        setFormData({
          title: d.title || "",
          category_id: d.category_id || "",
          description: d.description || "",
          expected_revenue: d.expected_revenue || "",
          expected_cost: d.expected_cost || "",
          start_date: d.start_date ? d.start_date.split("T")[0] : "",
          end_date: d.end_date ? d.end_date.split("T")[0] : "",
          status: d.status || "aktif",
          tags: d.tags || "",
          notes: d.notes || "",
        });
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const fetchCategories = async () => {
    try {
      const token = localStorage.getItem("token");
      const res = await fetch(`${API}/decisions/meta/categories`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      setCategories(Array.isArray(data.data) ? data.data : []);
    } catch (err) {
      console.error(err);
    }
  };

  const expectedProfit = useMemo(() => {
    return (
      (parseFloat(formData.expected_revenue) || 0) -
      (parseFloat(formData.expected_cost) || 0)
    );
  }, [formData.expected_revenue, formData.expected_cost]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage("");
    if (!formData.title.trim())
      return setErrorMessage("Decision title is required.");
    if (!formData.category_id)
      return setErrorMessage("Please select a category.");
    try {
      setSaving(true);
      const token = localStorage.getItem("token");
      const payload = {
        title: formData.title.trim(),
        category_id: Number(formData.category_id),
        description: formData.description.trim(),
        expected_revenue: parseFloat(formData.expected_revenue) || 0,
        expected_cost: parseFloat(formData.expected_cost) || 0,
        start_date: formData.start_date,
        end_date: formData.end_date || null,
        status: formData.status,
        tags: formData.tags.trim(),
        notes: formData.notes.trim(),
      };
      const res = await fetch(`${API}/decisions/${id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Failed to update decision");
      navigate(`/decisions/${id}`);
    } catch (err) {
      setErrorMessage(err.message || "Something went wrong.");
    } finally {
      setSaving(false);
    }
  };

  if (loading)
    return (
      <div
        style={{
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
          minHeight: "60vh",
        }}
      >
        <p style={{ color: "#636e72" }}>Loading...</p>
      </div>
    );

  return (
    <div style={s.page}>
      <div style={s.container}>
        <div style={s.header}>
          <button onClick={() => navigate(-1)} style={s.backBtn}>
            ← Back
          </button>
          <div>
            <h1 style={s.title}>Edit Decision</h1>
            <p style={s.subtitle}>Update the details of this decision.</p>
          </div>
        </div>

        {errorMessage && <div style={s.errorBox}>{errorMessage}</div>}

        <form onSubmit={handleSubmit}>
          <div style={s.card}>
            <h2 style={s.cardTitle}>📋 Basic Information</h2>
            <div style={s.field}>
              <label style={s.label}>Decision Title *</label>
              <input
                name="title"
                value={formData.title}
                onChange={handleChange}
                placeholder="Decision title"
                style={s.input}
                onFocus={(e) => (e.target.style.borderColor = "#7c6cff")}
                onBlur={(e) => (e.target.style.borderColor = "#e0e0f0")}
              />
            </div>
            <div style={s.field}>
              <label style={s.label}>Category *</label>
              <div style={s.categoryGrid}>
                {categories.map((cat) => {
                  const meta =
                    CATEGORY_ICONS[cat.name] || CATEGORY_ICONS["Other"];
                  const isSelected =
                    String(formData.category_id) === String(cat.id);
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() =>
                        setFormData((prev) => ({
                          ...prev,
                          category_id: cat.id,
                        }))
                      }
                      style={{
                        ...s.catCard,
                        background: isSelected ? meta.bg : "white",
                        border: isSelected
                          ? `2px solid ${meta.color}`
                          : "2px solid #f0f0f8",
                        transform: isSelected ? "translateY(-2px)" : "none",
                        boxShadow: isSelected
                          ? `0 4px 16px ${meta.color}30`
                          : "0 1px 4px rgba(0,0,0,0.06)",
                      }}
                    >
                      <span style={{ fontSize: 24 }}>{meta.icon}</span>
                      <span
                        style={{
                          ...s.catName,
                          color: isSelected ? meta.color : "#636e72",
                        }}
                      >
                        {cat.name}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
            <div style={s.field}>
              <label style={s.label}>Description</label>
              <textarea
                name="description"
                value={formData.description}
                onChange={handleChange}
                rows={4}
                style={s.textarea}
                onFocus={(e) => (e.target.style.borderColor = "#7c6cff")}
                onBlur={(e) => (e.target.style.borderColor = "#e0e0f0")}
              />
            </div>
            <div style={s.field}>
              <label style={s.label}>Tags</label>
              <input
                name="tags"
                value={formData.tags}
                onChange={handleChange}
                placeholder="e.g. marketing, Q2"
                style={s.input}
                onFocus={(e) => (e.target.style.borderColor = "#7c6cff")}
                onBlur={(e) => (e.target.style.borderColor = "#e0e0f0")}
              />
            </div>
          </div>

          <div style={s.card}>
            <h2 style={s.cardTitle}>💰 Financial Expectations</h2>
            <div style={s.grid2}>
              <div style={s.field}>
                <label style={s.label}>Expected Revenue ($)</label>
                <input
                  name="expected_revenue"
                  type="number"
                  min="0"
                  step="0.01"
                  value={formData.expected_revenue}
                  onChange={handleChange}
                  style={s.input}
                />
              </div>
              <div style={s.field}>
                <label style={s.label}>Expected Cost ($)</label>
                <input
                  name="expected_cost"
                  type="number"
                  min="0"
                  step="0.01"
                  value={formData.expected_cost}
                  onChange={handleChange}
                  style={s.input}
                />
              </div>
            </div>
            <div style={s.profitBox}>
              <div style={s.profitLabel}>Expected Profit</div>
              <div
                style={{
                  ...s.profitVal,
                  color: expectedProfit >= 0 ? "#00b894" : "#e17055",
                }}
              >
                {new Intl.NumberFormat("en-US", {
                  style: "currency",
                  currency: "USD",
                  minimumFractionDigits: 2,
                }).format(expectedProfit)}
              </div>
            </div>
            <div style={s.field}>
              <label style={s.label}>Status</label>
              <select
                name="status"
                value={formData.status}
                onChange={handleChange}
                style={s.input}
              >
                <option value="aktif">Active</option>
                <option value="tamamlandi">Completed</option>
                <option value="iptal">Cancelled</option>
              </select>
            </div>
          </div>

          <div style={s.card}>
            <h2 style={s.cardTitle}>📅 Timeline</h2>
            <div style={s.grid2}>
              <div style={s.field}>
                <label style={s.label}>Start Date *</label>
                <input
                  name="start_date"
                  type="date"
                  value={formData.start_date}
                  onChange={handleChange}
                  style={s.input}
                />
              </div>
              <div style={s.field}>
                <label style={s.label}>End Date</label>
                <input
                  name="end_date"
                  type="date"
                  value={formData.end_date}
                  onChange={handleChange}
                  style={s.input}
                />
              </div>
            </div>
          </div>

          <div style={s.card}>
            <h2 style={s.cardTitle}>📝 Notes</h2>
            <div style={s.field}>
              <textarea
                name="notes"
                value={formData.notes}
                onChange={handleChange}
                rows={4}
                style={s.textarea}
                placeholder="Additional notes..."
                onFocus={(e) => (e.target.style.borderColor = "#7c6cff")}
                onBlur={(e) => (e.target.style.borderColor = "#e0e0f0")}
              />
            </div>
          </div>

          <div style={s.actions}>
            <button
              type="button"
              onClick={() => navigate(-1)}
              style={s.cancelBtn}
            >
              Cancel
            </button>
            <button type="submit" style={s.submitBtn} disabled={saving}>
              {saving ? "Saving..." : "✓ Save Changes"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

const s = {
  page: {
    minHeight: "100vh",
    background: "linear-gradient(180deg, #f7f8fc 0%, #eef1f7 100%)",
    padding: "32px 20px",
  },
  container: { maxWidth: "800px", margin: "0 auto" },
  header: { display: "flex", alignItems: "center", gap: 20, marginBottom: 28 },
  backBtn: {
    background: "white",
    border: "1px solid #e8eaf0",
    borderRadius: 8,
    padding: "8px 16px",
    cursor: "pointer",
    fontSize: 14,
    color: "#636e72",
    fontWeight: 600,
  },
  title: { margin: 0, fontSize: 28, fontWeight: 800, color: "#1f2340" },
  subtitle: { margin: "6px 0 0", fontSize: 14, color: "#6b7280" },
  errorBox: {
    background: "#ffebee",
    color: "#c62828",
    padding: "12px 16px",
    borderRadius: 10,
    marginBottom: 16,
    fontSize: 14,
    fontWeight: 600,
  },
  card: {
    background: "white",
    borderRadius: 20,
    padding: 28,
    boxShadow: "0 4px 20px rgba(0,0,0,0.07)",
    border: "1px solid #f0f0f8",
    marginBottom: 20,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: 700,
    color: "#1f2340",
    margin: "0 0 24px",
  },
  field: { marginBottom: 18 },
  label: {
    display: "block",
    marginBottom: 6,
    fontSize: 13,
    fontWeight: 700,
    color: "#374151",
  },
  input: {
    width: "100%",
    height: 46,
    borderRadius: 10,
    border: "2px solid #e0e0f0",
    padding: "0 14px",
    fontSize: 14,
    color: "#1f2340",
    background: "#fafafa",
    outline: "none",
    boxSizing: "border-box",
    transition: "border-color 0.2s",
    fontFamily: "inherit",
  },
  textarea: {
    width: "100%",
    borderRadius: 10,
    border: "2px solid #e0e0f0",
    padding: "12px 14px",
    fontSize: 14,
    color: "#1f2340",
    background: "#fafafa",
    outline: "none",
    resize: "vertical",
    boxSizing: "border-box",
    transition: "border-color 0.2s",
    fontFamily: "inherit",
  },
  grid2: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 },
  categoryGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(3, 1fr)",
    gap: 12,
  },
  catCard: {
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    gap: 8,
    padding: "16px 8px",
    borderRadius: 12,
    cursor: "pointer",
    transition: "all 0.2s",
    fontFamily: "inherit",
  },
  catName: { fontSize: 12, fontWeight: 700 },
  profitBox: {
    background: "linear-gradient(135deg, #f8f6ff, #f0eeff)",
    borderRadius: 12,
    padding: "20px 24px",
    marginBottom: 18,
    textAlign: "center",
    border: "1px solid #e8e0ff",
  },
  profitLabel: { fontSize: 13, color: "#9b9bb4", marginBottom: 6 },
  profitVal: { fontSize: 32, fontWeight: 800 },
  actions: {
    display: "flex",
    justifyContent: "flex-end",
    gap: 12,
    marginTop: 8,
  },
  cancelBtn: {
    padding: "12px 24px",
    border: "1.5px solid #e0e0f0",
    borderRadius: 10,
    background: "white",
    color: "#636e72",
    fontSize: 14,
    fontWeight: 600,
    cursor: "pointer",
  },
  submitBtn: {
    padding: "12px 28px",
    border: "none",
    borderRadius: 10,
    background: "linear-gradient(135deg, #7c6cff, #5b4cf0)",
    color: "white",
    fontSize: 14,
    fontWeight: 700,
    cursor: "pointer",
    boxShadow: "0 4px 14px rgba(91,76,240,0.3)",
  },
};

export default EditDecision;
