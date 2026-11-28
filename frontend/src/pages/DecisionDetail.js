import React, { useState, useEffect } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";

const API = process.env.REACT_APP_API_URL || "http://localhost:8080/api";

const STATUS_STYLES = {
  aktif: { bg: "#eae8ff", color: "#5b4cf0", label: "Active" },
  tamamlandi: { bg: "#e8f8f5", color: "#00b894", label: "Completed" },
  iptal: { bg: "#fff0f0", color: "#e17055", label: "Cancelled" },
};

const PERF_STYLES = {
  yuksek_basari: { bg: "#e8f8f5", color: "#00b894", label: "High Success" },
  orta_basari: { bg: "#fff8e8", color: "#fdcb6e", label: "Moderate Success" },
  dusuk_basari: { bg: "#fff0f0", color: "#e17055", label: "Low Success" },
  risk: { bg: "#ffebee", color: "#c0392b", label: "Risk" },
};

function DecisionDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [decision, setDecision] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showMeasForm, setShowMeasForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [activeTab, setActiveTab] = useState("overview");
  const [measForm, setMeasForm] = useState({
    measured_at: new Date().toISOString().split("T")[0],
    actual_revenue: "",
    actual_cost: "",
    note: "",
  });

  useEffect(() => {
    fetchDecision();
  }, [id]);

  const fetchDecision = async () => {
    try {
      const token = localStorage.getItem("token");
      const res = await fetch(`${API}/decisions/${id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (data.success) setDecision(data.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleAddMeasurement = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const token = localStorage.getItem("token");
      await fetch(`${API}/decisions/${id}/measurements`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          ...measForm,
          actual_revenue: parseFloat(measForm.actual_revenue) || 0,
          actual_cost: parseFloat(measForm.actual_cost) || 0,
        }),
      });
      setMeasForm({
        measured_at: new Date().toISOString().split("T")[0],
        actual_revenue: "",
        actual_cost: "",
        note: "",
      });
      setShowMeasForm(false);
      fetchDecision();
    } catch (err) {
      console.error(err);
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

  if (loading)
    return (
      <div style={s.loadingWrap}>
        <div style={s.spinner} />
        <p style={{ color: "#636e72" }}>Loading decision...</p>
        <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
      </div>
    );

  if (!decision)
    return (
      <div style={s.loadingWrap}>
        <p>Decision not found.</p>
        <Link
          to="/decisions"
          style={{ color: "#7c6cff", textDecoration: "none", fontWeight: 600 }}
        >
          ← Back to Decisions
        </Link>
      </div>
    );

  const measurements = decision.measurements || [];
  const status = STATUS_STYLES[decision.status] || STATUS_STYLES.aktif;
  const perf = decision.performance_label
    ? PERF_STYLES[decision.performance_label]
    : null;
  const totalRevenue = measurements.reduce(
    (sum, m) => sum + (Number(m.actual_revenue) || 0),
    0,
  );
  const totalCost = measurements.reduce(
    (sum, m) => sum + (Number(m.actual_cost) || 0),
    0,
  );
  const totalProfit = totalRevenue - totalCost;
  const expectedProfit =
    (Number(decision.expected_revenue) || 0) -
    (Number(decision.expected_cost) || 0);
  const successRate =
    expectedProfit > 0
      ? Math.min(Math.round((totalProfit / expectedProfit) * 100), 100)
      : 0;

  const lineData = measurements.map((m) => ({
    date: new Date(m.measured_at).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
    }),
    Revenue: Number(m.actual_revenue) || 0,
    Cost: Number(m.actual_cost) || 0,
    Profit: (Number(m.actual_revenue) || 0) - (Number(m.actual_cost) || 0),
  }));

  const barData = [
    {
      name: "Revenue",
      Expected: Number(decision.expected_revenue) || 0,
      Actual: totalRevenue,
    },
    {
      name: "Cost",
      Expected: Number(decision.expected_cost) || 0,
      Actual: totalCost,
    },
    { name: "Profit", Expected: expectedProfit, Actual: totalProfit },
  ];

  const tabs = [
    { key: "overview", label: "Overview", icon: "📊" },
    { key: "charts", label: "Charts", icon: "📈" },
    {
      key: "measurements",
      label: `Measurements (${measurements.length})`,
      icon: "📋",
    },
  ];

  return (
    <div style={s.page}>
      <div style={s.container}>
        <div style={s.header}>
          <button onClick={() => navigate(-1)} style={s.backBtn}>
            ← Back
          </button>
          <div style={s.headerRight}>
            <span
              style={{ ...s.badge, background: status.bg, color: status.color }}
            >
              {status.label}
            </span>
            {perf && (
              <span
                style={{ ...s.badge, background: perf.bg, color: perf.color }}
              >
                {perf.label}
              </span>
            )}
          </div>
        </div>

        <div style={s.titleRow}>
          <div>
            <h1 style={s.title}>{decision.title}</h1>
            <p style={s.subtitle}>
              {decision.category_name} · Started{" "}
              {new Date(decision.start_date).toLocaleDateString("en-US", {
                month: "long",
                day: "numeric",
                year: "numeric",
              })}
              {decision.end_date &&
                ` · Ends ${new Date(decision.end_date).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" })}`}
            </p>
          </div>
          <div style={{ display: "flex", gap: 10 }}>
            <Link to={`/decisions/${id}/edit`} style={s.editBtn}>
              ✏️ Edit
            </Link>
            <button
              onClick={() => setShowMeasForm(!showMeasForm)}
              style={s.addMeasBtn}
            >
              {showMeasForm ? "✕ Cancel" : "+ Add Measurement"}
            </button>
          </div>
        </div>

        {showMeasForm && (
          <div style={s.measCard}>
            <h3 style={s.measTitle}>📏 Add New Measurement</h3>
            <form onSubmit={handleAddMeasurement}>
              <div style={s.measGrid}>
                <div style={s.field}>
                  <label style={s.label}>Date</label>
                  <input
                    type="date"
                    style={s.input}
                    value={measForm.measured_at}
                    onChange={(e) =>
                      setMeasForm((p) => ({
                        ...p,
                        measured_at: e.target.value,
                      }))
                    }
                    required
                  />
                </div>
                <div style={s.field}>
                  <label style={s.label}>Actual Revenue ($)</label>
                  <input
                    type="number"
                    style={s.input}
                    placeholder="0"
                    value={measForm.actual_revenue}
                    onChange={(e) =>
                      setMeasForm((p) => ({
                        ...p,
                        actual_revenue: e.target.value,
                      }))
                    }
                  />
                </div>
                <div style={s.field}>
                  <label style={s.label}>Actual Cost ($)</label>
                  <input
                    type="number"
                    style={s.input}
                    placeholder="0"
                    value={measForm.actual_cost}
                    onChange={(e) =>
                      setMeasForm((p) => ({
                        ...p,
                        actual_cost: e.target.value,
                      }))
                    }
                  />
                </div>
              </div>
              <div style={s.field}>
                <label style={s.label}>Note</label>
                <textarea
                  style={s.textarea}
                  placeholder="What happened? Any observations..."
                  rows={3}
                  value={measForm.note}
                  onChange={(e) =>
                    setMeasForm((p) => ({ ...p, note: e.target.value }))
                  }
                />
              </div>
              <div
                style={{ display: "flex", justifyContent: "flex-end", gap: 10 }}
              >
                <button
                  type="button"
                  onClick={() => setShowMeasForm(false)}
                  style={s.cancelBtn}
                >
                  Cancel
                </button>
                <button type="submit" style={s.submitBtn} disabled={saving}>
                  {saving ? "Saving..." : "Save Measurement"}
                </button>
              </div>
            </form>
          </div>
        )}

        <div style={s.kpiGrid}>
          {[
            {
              label: "Expected Revenue",
              val: formatCurrency(decision.expected_revenue),
              icon: "💹",
              color: "#7c6cff",
            },
            {
              label: "Actual Revenue",
              val: formatCurrency(totalRevenue),
              icon: "💰",
              color: "#00b894",
            },
            {
              label: "Expected Profit",
              val: formatCurrency(expectedProfit),
              icon: "🎯",
              color: "#0984e3",
            },
            {
              label: "Actual Profit",
              val: formatCurrency(totalProfit),
              icon: "📈",
              color: totalProfit >= 0 ? "#00b894" : "#e17055",
            },
            {
              label: "Success Rate",
              val: `${successRate}%`,
              icon: "🏆",
              color:
                successRate >= 80
                  ? "#00b894"
                  : successRate >= 50
                    ? "#fdcb6e"
                    : "#e17055",
            },
            {
              label: "Measurements",
              val: measurements.length,
              icon: "📋",
              color: "#636e72",
            },
          ].map((kpi) => (
            <div key={kpi.label} style={s.kpiCard}>
              <span style={s.kpiIcon}>{kpi.icon}</span>
              <span style={{ ...s.kpiVal, color: kpi.color }}>{kpi.val}</span>
              <span style={s.kpiLabel}>{kpi.label}</span>
            </div>
          ))}
        </div>

        <div style={s.tabs}>
          {tabs.map((tab) => (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              style={{
                ...s.tab,
                ...(activeTab === tab.key ? s.tabActive : {}),
              }}
            >
              {tab.icon} {tab.label}
            </button>
          ))}
        </div>

        {activeTab === "overview" && (
          <div style={s.card}>
            <h2 style={s.cardTitle}>📋 Decision Overview</h2>
            {decision.description && (
              <div style={s.infoBlock}>
                <div style={s.infoLabel}>Description</div>
                <div style={s.infoVal}>{decision.description}</div>
              </div>
            )}
            <div style={s.infoGrid}>
              <div style={s.infoBlock}>
                <div style={s.infoLabel}>Category</div>
                <div style={s.infoVal}>{decision.category_name || "—"}</div>
              </div>
              <div style={s.infoBlock}>
                <div style={s.infoLabel}>Status</div>
                <div style={s.infoVal}>
                  <span
                    style={{
                      ...s.badge,
                      background: status.bg,
                      color: status.color,
                    }}
                  >
                    {status.label}
                  </span>
                </div>
              </div>
              <div style={s.infoBlock}>
                <div style={s.infoLabel}>Start Date</div>
                <div style={s.infoVal}>
                  {new Date(decision.start_date).toLocaleDateString("en-US", {
                    month: "long",
                    day: "numeric",
                    year: "numeric",
                  })}
                </div>
              </div>
              <div style={s.infoBlock}>
                <div style={s.infoLabel}>End Date</div>
                <div style={s.infoVal}>
                  {decision.end_date
                    ? new Date(decision.end_date).toLocaleDateString("en-US", {
                        month: "long",
                        day: "numeric",
                        year: "numeric",
                      })
                    : "Ongoing"}
                </div>
              </div>
            </div>
            {decision.tags && (
              <div style={s.infoBlock}>
                <div style={s.infoLabel}>Tags</div>
                <div
                  style={{
                    display: "flex",
                    flexWrap: "wrap",
                    gap: 8,
                    marginTop: 6,
                  }}
                >
                  {decision.tags.split(",").map((tag) => (
                    <span key={tag} style={s.tag}>
                      {tag.trim()}
                    </span>
                  ))}
                </div>
              </div>
            )}
            {decision.notes && (
              <div style={s.infoBlock}>
                <div style={s.infoLabel}>Notes</div>
                <div style={s.infoVal}>{decision.notes}</div>
              </div>
            )}
            {expectedProfit > 0 && (
              <div style={s.progressSection}>
                <div style={s.progressHeader}>
                  <span style={s.infoLabel}>
                    Progress toward expected profit
                  </span>
                  <span
                    style={{
                      fontWeight: 700,
                      color:
                        successRate >= 80
                          ? "#00b894"
                          : successRate >= 50
                            ? "#fdcb6e"
                            : "#e17055",
                    }}
                  >
                    {successRate}%
                  </span>
                </div>
                <div style={s.progressBar}>
                  <div
                    style={{
                      ...s.progressFill,
                      width: `${Math.min(successRate, 100)}%`,
                      background:
                        successRate >= 80
                          ? "linear-gradient(90deg, #00b894, #00cec9)"
                          : successRate >= 50
                            ? "linear-gradient(90deg, #fdcb6e, #ffeaa7)"
                            : "linear-gradient(90deg, #e17055, #fab1a0)",
                    }}
                  />
                </div>
              </div>
            )}
          </div>
        )}

        {activeTab === "charts" && (
          <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
            {measurements.length === 0 ? (
              <div style={s.emptyChart}>
                <span style={{ fontSize: 40 }}>📊</span>
                <p style={{ color: "#636e72" }}>
                  Add measurements to see charts
                </p>
                <button
                  onClick={() => setShowMeasForm(true)}
                  style={s.submitBtn}
                >
                  + Add First Measurement
                </button>
              </div>
            ) : (
              <>
                <div style={s.card}>
                  <h2 style={s.cardTitle}>📈 Performance Over Time</h2>
                  <ResponsiveContainer width="100%" height={280}>
                    <LineChart data={lineData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f8" />
                      <XAxis
                        dataKey="date"
                        tick={{ fontSize: 12, fill: "#9b9bb4" }}
                      />
                      <YAxis tick={{ fontSize: 12, fill: "#9b9bb4" }} />
                      <Tooltip
                        contentStyle={{
                          borderRadius: 10,
                          border: "1px solid #f0f0f8",
                          boxShadow: "0 4px 12px rgba(0,0,0,0.1)",
                        }}
                        formatter={(val) => formatCurrency(val)}
                      />
                      <Legend />
                      <Line
                        type="monotone"
                        dataKey="Revenue"
                        stroke="#7c6cff"
                        strokeWidth={2}
                        dot={{ fill: "#7c6cff", r: 4 }}
                      />
                      <Line
                        type="monotone"
                        dataKey="Cost"
                        stroke="#e17055"
                        strokeWidth={2}
                        dot={{ fill: "#e17055", r: 4 }}
                      />
                      <Line
                        type="monotone"
                        dataKey="Profit"
                        stroke="#00b894"
                        strokeWidth={2}
                        dot={{ fill: "#00b894", r: 4 }}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
                <div style={s.card}>
                  <h2 style={s.cardTitle}>📊 Expected vs Actual</h2>
                  <ResponsiveContainer width="100%" height={280}>
                    <BarChart data={barData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f8" />
                      <XAxis
                        dataKey="name"
                        tick={{ fontSize: 12, fill: "#9b9bb4" }}
                      />
                      <YAxis tick={{ fontSize: 12, fill: "#9b9bb4" }} />
                      <Tooltip
                        contentStyle={{
                          borderRadius: 10,
                          border: "1px solid #f0f0f8",
                          boxShadow: "0 4px 12px rgba(0,0,0,0.1)",
                        }}
                        formatter={(val) => formatCurrency(val)}
                      />
                      <Legend />
                      <Bar
                        dataKey="Expected"
                        fill="#c5b8ff"
                        radius={[6, 6, 0, 0]}
                      />
                      <Bar
                        dataKey="Actual"
                        fill="#7c6cff"
                        radius={[6, 6, 0, 0]}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </>
            )}
          </div>
        )}

        {activeTab === "measurements" && (
          <div style={s.card}>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: 20,
              }}
            >
              <h2 style={s.cardTitle}>📋 Measurement History</h2>
              <button onClick={() => setShowMeasForm(true)} style={s.submitBtn}>
                + Add Measurement
              </button>
            </div>
            {measurements.length === 0 ? (
              <div style={s.emptyChart}>
                <span style={{ fontSize: 40 }}>📭</span>
                <p style={{ color: "#636e72" }}>No measurements yet</p>
              </div>
            ) : (
              <div
                style={{ display: "flex", flexDirection: "column", gap: 12 }}
              >
                {measurements.map((m, i) => {
                  const profit =
                    (Number(m.actual_revenue) || 0) -
                    (Number(m.actual_cost) || 0);
                  return (
                    <div key={m.id} style={s.measRow}>
                      <div style={s.measDate}>
                        <span style={s.measNum}>{i + 1}</span>
                        <span style={s.measDateText}>
                          {new Date(m.measured_at).toLocaleDateString("en-US", {
                            month: "short",
                            day: "numeric",
                            year: "numeric",
                          })}
                        </span>
                      </div>
                      <div style={s.measStats}>
                        <div style={s.measStat}>
                          <span style={s.measStatLabel}>Revenue</span>
                          <span style={{ ...s.measStatVal, color: "#7c6cff" }}>
                            {formatCurrency(m.actual_revenue)}
                          </span>
                        </div>
                        <div style={s.measStat}>
                          <span style={s.measStatLabel}>Cost</span>
                          <span style={{ ...s.measStatVal, color: "#e17055" }}>
                            {formatCurrency(m.actual_cost)}
                          </span>
                        </div>
                        <div style={s.measStat}>
                          <span style={s.measStatLabel}>Profit</span>
                          <span
                            style={{
                              ...s.measStatVal,
                              color: profit >= 0 ? "#00b894" : "#e17055",
                            }}
                          >
                            {formatCurrency(profit)}
                          </span>
                        </div>
                      </div>
                      {m.note && <div style={s.measNote}>💬 {m.note}</div>}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>
      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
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
  loadingWrap: {
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    minHeight: "60vh",
    gap: 16,
  },
  spinner: {
    width: 40,
    height: 40,
    border: "4px solid #e8eaf0",
    borderTop: "4px solid #7c6cff",
    borderRadius: "50%",
    animation: "spin 1s linear infinite",
  },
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
  header: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 16,
  },
  headerRight: { display: "flex", gap: 8 },
  badge: {
    padding: "4px 12px",
    borderRadius: 20,
    fontSize: 12,
    fontWeight: 700,
  },
  titleRow: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 24,
    gap: 16,
  },
  title: { margin: 0, fontSize: 26, fontWeight: 800, color: "#1f2340" },
  subtitle: { margin: "6px 0 0", fontSize: 14, color: "#6b7280" },
  editBtn: {
    background: "white",
    border: "1.5px solid #e0e0f0",
    color: "#636e72",
    padding: "10px 18px",
    borderRadius: 10,
    textDecoration: "none",
    fontSize: 14,
    fontWeight: 600,
  },
  addMeasBtn: {
    background: "linear-gradient(135deg, #7c6cff, #5b4cf0)",
    color: "white",
    border: "none",
    borderRadius: 10,
    padding: "11px 20px",
    fontSize: 14,
    fontWeight: 700,
    cursor: "pointer",
    whiteSpace: "nowrap",
    boxShadow: "0 4px 14px rgba(91,76,240,0.3)",
  },
  measCard: {
    background: "white",
    borderRadius: 16,
    padding: 24,
    marginBottom: 24,
    boxShadow: "0 4px 20px rgba(0,0,0,0.08)",
    border: "2px solid #e8e0ff",
  },
  measTitle: {
    margin: "0 0 20px",
    fontSize: 16,
    fontWeight: 700,
    color: "#1f2340",
  },
  measGrid: {
    display: "grid",
    gridTemplateColumns: "1fr 1fr 1fr",
    gap: 16,
    marginBottom: 16,
  },
  field: { marginBottom: 0 },
  label: {
    display: "block",
    marginBottom: 6,
    fontSize: 13,
    fontWeight: 700,
    color: "#374151",
  },
  input: {
    width: "100%",
    height: 44,
    borderRadius: 10,
    border: "2px solid #e0e0f0",
    padding: "0 14px",
    fontSize: 14,
    outline: "none",
    background: "#fafafa",
    boxSizing: "border-box",
    fontFamily: "inherit",
  },
  textarea: {
    width: "100%",
    borderRadius: 10,
    border: "2px solid #e0e0f0",
    padding: "12px 14px",
    fontSize: 14,
    outline: "none",
    background: "#fafafa",
    resize: "vertical",
    boxSizing: "border-box",
    fontFamily: "inherit",
  },
  cancelBtn: {
    padding: "10px 18px",
    border: "1.5px solid #e0e0f0",
    borderRadius: 10,
    background: "white",
    color: "#636e72",
    fontSize: 14,
    fontWeight: 600,
    cursor: "pointer",
  },
  submitBtn: {
    padding: "10px 20px",
    border: "none",
    borderRadius: 10,
    background: "linear-gradient(135deg, #7c6cff, #5b4cf0)",
    color: "white",
    fontSize: 14,
    fontWeight: 700,
    cursor: "pointer",
    boxShadow: "0 4px 14px rgba(91,76,240,0.25)",
  },
  kpiGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(3, 1fr)",
    gap: 16,
    marginBottom: 24,
  },
  kpiCard: {
    background: "white",
    borderRadius: 14,
    padding: "20px",
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    gap: 4,
    boxShadow: "0 2px 10px rgba(0,0,0,0.06)",
    textAlign: "center",
  },
  kpiIcon: { fontSize: 24, marginBottom: 4 },
  kpiVal: { fontSize: 22, fontWeight: 800 },
  kpiLabel: { fontSize: 12, color: "#9b9bb4", fontWeight: 600 },
  tabs: {
    display: "flex",
    gap: 8,
    marginBottom: 20,
    background: "white",
    padding: 6,
    borderRadius: 14,
    boxShadow: "0 2px 8px rgba(0,0,0,0.05)",
  },
  tab: {
    flex: 1,
    padding: "10px 16px",
    border: "none",
    borderRadius: 10,
    background: "transparent",
    cursor: "pointer",
    fontSize: 14,
    fontWeight: 600,
    color: "#636e72",
    transition: "all 0.2s",
  },
  tabActive: {
    background: "linear-gradient(135deg, #7c6cff, #5b4cf0)",
    color: "white",
    boxShadow: "0 4px 12px rgba(91,76,240,0.3)",
  },
  card: {
    background: "white",
    borderRadius: 16,
    padding: 24,
    boxShadow: "0 4px 20px rgba(0,0,0,0.07)",
    border: "1px solid #f0f0f8",
  },
  cardTitle: {
    margin: "0 0 20px",
    fontSize: 18,
    fontWeight: 700,
    color: "#1f2340",
  },
  infoGrid: {
    display: "grid",
    gridTemplateColumns: "1fr 1fr",
    gap: 16,
    marginBottom: 16,
  },
  infoBlock: { marginBottom: 16 },
  infoLabel: {
    fontSize: 12,
    color: "#9b9bb4",
    fontWeight: 700,
    textTransform: "uppercase",
    letterSpacing: "0.4px",
    marginBottom: 4,
  },
  infoVal: { fontSize: 15, color: "#1f2340", fontWeight: 500 },
  tag: {
    background: "#f0eeff",
    color: "#7c6cff",
    padding: "4px 12px",
    borderRadius: 20,
    fontSize: 12,
    fontWeight: 700,
  },
  progressSection: { marginTop: 8 },
  progressHeader: {
    display: "flex",
    justifyContent: "space-between",
    marginBottom: 8,
  },
  progressBar: {
    height: 10,
    background: "#f0f0f8",
    borderRadius: 5,
    overflow: "hidden",
  },
  progressFill: {
    height: "100%",
    borderRadius: 5,
    transition: "width 0.6s ease",
  },
  emptyChart: {
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    padding: "40px 20px",
    gap: 12,
  },
  measRow: {
    background: "#f8f6ff",
    borderRadius: 12,
    padding: 16,
    border: "1px solid #ebe8ff",
  },
  measDate: {
    display: "flex",
    alignItems: "center",
    gap: 10,
    marginBottom: 12,
  },
  measNum: {
    background: "#7c6cff",
    color: "white",
    borderRadius: "50%",
    width: 24,
    height: 24,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontSize: 12,
    fontWeight: 700,
  },
  measDateText: { fontSize: 14, fontWeight: 700, color: "#1f2340" },
  measStats: { display: "flex", gap: 20, marginBottom: 8 },
  measStat: { display: "flex", flexDirection: "column", gap: 2 },
  measStatLabel: {
    fontSize: 11,
    color: "#9b9bb4",
    fontWeight: 700,
    textTransform: "uppercase",
  },
  measStatVal: { fontSize: 15, fontWeight: 800 },
  measNote: {
    fontSize: 13,
    color: "#636e72",
    fontStyle: "italic",
    marginTop: 4,
  },
};

export default DecisionDetail;
