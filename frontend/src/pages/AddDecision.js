import React, { useState, useEffect, useMemo } from "react";
import { useNavigate, Link } from "react-router-dom";

const CATEGORY_ICONS = {
  Pricing: { icon: "💲", color: "#7c6cff", bg: "#f0eeff" },
  Stock: { icon: "📦", color: "#00b894", bg: "#e8f8f5" },
  Personnel: { icon: "👥", color: "#0984e3", bg: "#e8f4fd" },
  Marketing: { icon: "📣", color: "#d040fb", bg: "#fce4ff" },
  Operations: { icon: "⚙️", color: "#e17055", bg: "#fdf0ed" },
  Other: { icon: "📌", color: "#636e72", bg: "#f5f6fa" },
};

const PERF_LABELS = {
  yuksek_basari: { label: "High Success", color: "#00b894", bg: "#e8f8f5" },
  orta_basari: { label: "Moderate", color: "#fdcb6e", bg: "#fff8e8" },
  dusuk_basari: { label: "Low Success", color: "#e17055", bg: "#fff0f0" },
  risk: { label: "Risk", color: "#c0392b", bg: "#ffebee" },
};

const API = process.env.REACT_APP_API_URL || "http://localhost:8080/api";

function AddDecision() {
  const navigate = useNavigate();
  const [categories, setCategories] = useState([]);
  const [saving, setSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [activeSection, setActiveSection] = useState("basic");
  const [similarDecisions, setSimilarDecisions] = useState([]);
  const today = new Date().toISOString().split("T")[0];

  const [formData, setFormData] = useState({
    title: "",
    category_id: "",
    description: "",
    expected_revenue: "",
    expected_cost: "",
    start_date: today,
    end_date: "",
    status: "aktif",
    tags: "",
    notes: "",
  });

  useEffect(() => {
    fetchCategories();
  }, []);

  useEffect(() => {
    if (formData.title.length < 3) {
      setSimilarDecisions([]);
      return;
    }
    const timeout = setTimeout(() => {
      searchSimilar(formData.title, formData.category_id);
    }, 600);
    return () => clearTimeout(timeout);
  }, [formData.title, formData.category_id]);

  const searchSimilar = async (title, category_id) => {
    try {
      const token = localStorage.getItem("token");
      const params = new URLSearchParams({
        title,
        ...(category_id && { category_id }),
      });
      const res = await fetch(`${API}/decisions/search/similar?${params}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      setSimilarDecisions(data.success ? data.data : []);
    } catch (err) {
      console.error(err);
    }
  };

  const expectedProfit = useMemo(() => {
    const revenue = parseFloat(formData.expected_revenue) || 0;
    const cost = parseFloat(formData.expected_cost) || 0;
    return revenue - cost;
  }, [formData.expected_revenue, formData.expected_cost]);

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
    if (!formData.start_date) return setErrorMessage("Start date is required.");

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
      const res = await fetch(`${API}/decisions`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Failed to create decision");
      navigate("/decisions");
    } catch (err) {
      setErrorMessage(err.message || "Something went wrong.");
    } finally {
      setSaving(false);
    }
  };

  const formatCurrency = (val) =>
    new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
      minimumFractionDigits: 0,
    }).format(Number(val) || 0);

  const sections = [
    { key: "basic", label: "Basic Info", icon: "📋" },
    { key: "financial", label: "Financials", icon: "💰" },
    { key: "timeline", label: "Timeline", icon: "📅" },
    { key: "notes", label: "Notes", icon: "📝" },
  ];

  const selectedCategory = categories.find(
    (c) => String(c.id) === String(formData.category_id),
  );

  return (
    <div style={s.page}>
      <div style={s.container}>
        <div style={s.header}>
          <button onClick={() => navigate(-1)} style={s.backBtn}>
            ← Back
          </button>
          <div>
            <h1 style={s.title}>New Decision</h1>
            <p style={s.subtitle}>
              Record a business decision and track its real impact over time.
            </p>
          </div>
        </div>

        {similarDecisions.length > 0 && (
          <div style={s.similarBox}>
            <div style={s.similarHeader}>
              <span style={s.similarIcon}>⚠️</span>
              <span style={s.similarTitle}>
                Similar decisions found! Review before creating a new one.
              </span>
            </div>
            <div style={s.similarList}>
              {similarDecisions.map((d) => {
                const perf = d.performance_label
                  ? PERF_LABELS[d.performance_label]
                  : null;
                return (
                  <Link
                    key={d.id}
                    to={`/decisions/${d.id}`}
                    style={s.similarCard}
                  >
                    <div style={s.similarCardTop}>
                      <span style={s.similarCardTitle}>{d.title}</span>
                      {perf && (
                        <span
                          style={{
                            ...s.similarBadge,
                            background: perf.bg,
                            color: perf.color,
                          }}
                        >
                          {perf.label}
                        </span>
                      )}
                    </div>
                    <div style={s.similarCardBottom}>
                      <span style={s.similarMeta}>{d.category_name}</span>
                      <span style={s.similarMeta}>·</span>
                      <span style={s.similarMeta}>
                        Actual profit: {formatCurrency(d.actual_profit)}
                      </span>
                      {d.performance_score && (
                        <>
                          <span style={s.similarMeta}>·</span>
                          <span style={s.similarMeta}>
                            Score: {d.performance_score}%
                          </span>
                        </>
                      )}
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div style={s.layout}>
            <div style={s.sidebar}>
              {sections.map((sec) => (
                <button
                  key={sec.key}
                  type="button"
                  onClick={() => setActiveSection(sec.key)}
                  style={{
                    ...s.stepBtn,
                    ...(activeSection === sec.key ? s.stepBtnActive : {}),
                  }}
                >
                  <span style={s.stepIcon}>{sec.icon}</span>
                  <span>{sec.label}</span>
                  {activeSection === sec.key && (
                    <span style={s.stepArrow}>›</span>
                  )}
                </button>
              ))}
              <div style={s.miniSummary}>
                <div style={s.miniRow}>
                  <span style={s.miniLabel}>Expected Profit</span>
                  <span
                    style={{
                      ...s.miniVal,
                      color: expectedProfit >= 0 ? "#00b894" : "#e17055",
                    }}
                  >
                    {new Intl.NumberFormat("en-US", {
                      style: "currency",
                      currency: "USD",
                      minimumFractionDigits: 0,
                    }).format(expectedProfit)}
                  </span>
                </div>
                {selectedCategory && (
                  <div style={s.miniRow}>
                    <span style={s.miniLabel}>Category</span>
                    <span style={s.miniVal}>{selectedCategory.name}</span>
                  </div>
                )}
                {similarDecisions.length > 0 && (
                  <div
                    style={{
                      ...s.miniRow,
                      marginTop: 8,
                      padding: "8px",
                      background: "#fff8e8",
                      borderRadius: 8,
                    }}
                  >
                    <span
                      style={{
                        fontSize: 12,
                        color: "#9a6400",
                        fontWeight: 700,
                      }}
                    >
                      ⚠️ {similarDecisions.length} similar decision(s)
                    </span>
                  </div>
                )}
              </div>
            </div>

            <div style={s.formArea}>
              {errorMessage && <div style={s.errorBox}>{errorMessage}</div>}

              {activeSection === "basic" && (
                <div style={s.card}>
                  <h2 style={s.cardTitle}>📋 Basic Information</h2>
                  <div style={s.field}>
                    <label style={s.label}>Decision Title *</label>
                    <input
                      name="title"
                      value={formData.title}
                      onChange={handleChange}
                      placeholder="e.g. Launch summer discount campaign"
                      style={s.input}
                      onFocus={(e) => (e.target.style.borderColor = "#7c6cff")}
                      onBlur={(e) => (e.target.style.borderColor = "#e0e0f0")}
                    />
                    {similarDecisions.length > 0 && (
                      <p style={s.similarHint}>
                        ⚠️ {similarDecisions.length} similar decision(s) found
                        above
                      </p>
                    )}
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
                              transform: isSelected
                                ? "translateY(-2px)"
                                : "none",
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
                      placeholder="Describe the decision and why you're making it..."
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
                      placeholder="e.g. marketing, Q2, urgent"
                      style={s.input}
                      onFocus={(e) => (e.target.style.borderColor = "#7c6cff")}
                      onBlur={(e) => (e.target.style.borderColor = "#e0e0f0")}
                    />
                  </div>
                  <div style={s.nextRow}>
                    <button
                      type="button"
                      onClick={() => setActiveSection("financial")}
                      style={s.nextBtn}
                    >
                      Next: Financials →
                    </button>
                  </div>
                </div>
              )}

              {activeSection === "financial" && (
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
                        placeholder="0.00"
                        style={s.input}
                        onFocus={(e) =>
                          (e.target.style.borderColor = "#7c6cff")
                        }
                        onBlur={(e) => (e.target.style.borderColor = "#e0e0f0")}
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
                        placeholder="0.00"
                        style={s.input}
                        onFocus={(e) =>
                          (e.target.style.borderColor = "#7c6cff")
                        }
                        onBlur={(e) => (e.target.style.borderColor = "#e0e0f0")}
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
                    <div style={s.profitSub}>
                      {expectedProfit >= 0
                        ? "✓ Profitable decision"
                        : "⚠ This decision may result in a loss"}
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
                  <div style={s.nextRow}>
                    <button
                      type="button"
                      onClick={() => setActiveSection("basic")}
                      style={s.prevBtn}
                    >
                      ← Back
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveSection("timeline")}
                      style={s.nextBtn}
                    >
                      Next: Timeline →
                    </button>
                  </div>
                </div>
              )}

              {activeSection === "timeline" && (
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
                  {formData.start_date && formData.end_date && (
                    <div style={s.durationBox}>
                      <span>📆 Duration:</span>
                      <strong>
                        {Math.ceil(
                          (new Date(formData.end_date) -
                            new Date(formData.start_date)) /
                            (1000 * 60 * 60 * 24),
                        )}{" "}
                        days
                      </strong>
                    </div>
                  )}
                  <div style={s.nextRow}>
                    <button
                      type="button"
                      onClick={() => setActiveSection("financial")}
                      style={s.prevBtn}
                    >
                      ← Back
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveSection("notes")}
                      style={s.nextBtn}
                    >
                      Next: Notes →
                    </button>
                  </div>
                </div>
              )}

              {activeSection === "notes" && (
                <div style={s.card}>
                  <h2 style={s.cardTitle}>📝 Additional Notes</h2>
                  <div style={s.field}>
                    <label style={s.label}>Notes</label>
                    <textarea
                      name="notes"
                      value={formData.notes}
                      onChange={handleChange}
                      placeholder="Any additional context, risks, or considerations..."
                      rows={6}
                      style={s.textarea}
                      onFocus={(e) => (e.target.style.borderColor = "#7c6cff")}
                      onBlur={(e) => (e.target.style.borderColor = "#e0e0f0")}
                    />
                  </div>
                  <div style={s.nextRow}>
                    <button
                      type="button"
                      onClick={() => setActiveSection("timeline")}
                      style={s.prevBtn}
                    >
                      ← Back
                    </button>
                    <button type="submit" style={s.submitBtn} disabled={saving}>
                      {saving ? "Saving..." : "✓ Create Decision"}
                    </button>
                  </div>
                </div>
              )}
            </div>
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
  container: { maxWidth: "1100px", margin: "0 auto" },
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
  similarBox: {
    background: "#fff8e8",
    border: "2px solid #fdcb6e",
    borderRadius: 16,
    padding: 20,
    marginBottom: 24,
  },
  similarHeader: {
    display: "flex",
    alignItems: "center",
    gap: 10,
    marginBottom: 16,
  },
  similarIcon: { fontSize: 20 },
  similarTitle: { fontSize: 15, fontWeight: 700, color: "#9a6400" },
  similarList: { display: "flex", flexDirection: "column", gap: 10 },
  similarCard: {
    background: "white",
    borderRadius: 12,
    padding: "14px 16px",
    textDecoration: "none",
    border: "1px solid #fde68a",
    display: "block",
  },
  similarCardTop: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 6,
  },
  similarCardTitle: { fontSize: 14, fontWeight: 700, color: "#1f2340" },
  similarBadge: {
    padding: "3px 10px",
    borderRadius: 20,
    fontSize: 12,
    fontWeight: 700,
  },
  similarCardBottom: { display: "flex", gap: 8, alignItems: "center" },
  similarMeta: { fontSize: 13, color: "#9b9bb4" },
  similarHint: {
    margin: "6px 0 0",
    fontSize: 12,
    color: "#9a6400",
    fontWeight: 600,
  },
  layout: { display: "grid", gridTemplateColumns: "220px 1fr", gap: 24 },
  sidebar: { display: "flex", flexDirection: "column", gap: 8 },
  stepBtn: {
    display: "flex",
    alignItems: "center",
    gap: 10,
    padding: "12px 16px",
    borderRadius: 12,
    border: "none",
    background: "white",
    cursor: "pointer",
    fontSize: 14,
    fontWeight: 600,
    color: "#636e72",
    textAlign: "left",
    transition: "all 0.2s",
    boxShadow: "0 1px 4px rgba(0,0,0,0.06)",
  },
  stepBtnActive: {
    background: "linear-gradient(135deg, #7c6cff, #5b4cf0)",
    color: "white",
    boxShadow: "0 4px 16px rgba(91,76,240,0.3)",
  },
  stepIcon: { fontSize: 18 },
  stepArrow: { marginLeft: "auto", fontSize: 18 },
  miniSummary: {
    marginTop: 16,
    background: "white",
    borderRadius: 12,
    padding: 16,
    boxShadow: "0 1px 4px rgba(0,0,0,0.06)",
  },
  miniRow: {
    display: "flex",
    justifyContent: "space-between",
    marginBottom: 8,
  },
  miniLabel: { fontSize: 12, color: "#9b9bb4" },
  miniVal: { fontSize: 13, fontWeight: 700, color: "#1f2340" },
  formArea: { flex: 1 },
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
  profitSub: { fontSize: 13, color: "#9b9bb4", marginTop: 4 },
  durationBox: {
    display: "flex",
    gap: 10,
    alignItems: "center",
    background: "#f0eeff",
    borderRadius: 10,
    padding: "12px 16px",
    fontSize: 14,
    color: "#5b4cf0",
    marginBottom: 16,
  },
  nextRow: {
    display: "flex",
    justifyContent: "flex-end",
    gap: 12,
    marginTop: 24,
  },
  prevBtn: {
    padding: "11px 20px",
    border: "1.5px solid #e0e0f0",
    borderRadius: 10,
    background: "white",
    color: "#636e72",
    fontSize: 14,
    fontWeight: 600,
    cursor: "pointer",
  },
  nextBtn: {
    padding: "11px 24px",
    border: "none",
    borderRadius: 10,
    background: "linear-gradient(135deg, #7c6cff, #5b4cf0)",
    color: "white",
    fontSize: 14,
    fontWeight: 700,
    cursor: "pointer",
    boxShadow: "0 4px 14px rgba(91,76,240,0.3)",
  },
  submitBtn: {
    padding: "11px 28px",
    border: "none",
    borderRadius: 10,
    background: "linear-gradient(135deg, #00b894, #00cec9)",
    color: "white",
    fontSize: 14,
    fontWeight: 700,
    cursor: "pointer",
    boxShadow: "0 4px 14px rgba(0,184,148,0.3)",
  },
};

export default AddDecision;
