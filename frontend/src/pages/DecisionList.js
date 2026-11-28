import React, { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";

const API = process.env.REACT_APP_API_URL || "http://localhost:8080/api";

const STATUS_STYLES = {
  aktif: { bg: "#eae8ff", color: "#5b4cf0", label: "Active" },
  tamamlandi: { bg: "#e8f8f5", color: "#00b894", label: "Completed" },
  iptal: { bg: "#fff0f0", color: "#e17055", label: "Cancelled" },
};

const PERF_STYLES = {
  yuksek_basari: { bg: "#e8f8f5", color: "#00b894", label: "High Success" },
  orta_basari: { bg: "#fff8e8", color: "#fdcb6e", label: "Moderate" },
  dusuk_basari: { bg: "#fff0f0", color: "#e17055", label: "Low Success" },
  risk: { bg: "#ffebee", color: "#c0392b", label: "Risk" },
};

function DecisionList() {
  const navigate = useNavigate();
  const [decisions, setDecisions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [filterStatus, setFilterStatus] = useState("all");
  const [filterCategory, setFilterCategory] = useState("all");
  const [categories, setCategories] = useState([]);

  useEffect(() => {
    fetchDecisions();
    fetchCategories();
  }, []);

  const fetchDecisions = async () => {
    try {
      const token = localStorage.getItem("token");
      const res = await fetch(`${API}/decisions`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      setDecisions(data.success ? data.data : []);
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
      setCategories(data.success ? data.data : []);
    } catch (err) {
      console.error(err);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to delete this decision?"))
      return;
    try {
      const token = localStorage.getItem("token");
      await fetch(`${API}/decisions/${id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });
      setDecisions((prev) => prev.filter((d) => d.id !== id));
    } catch (err) {
      console.error(err);
    }
  };

  const filtered = decisions.filter((d) => {
    const matchSearch = d.title.toLowerCase().includes(search.toLowerCase());
    const matchStatus = filterStatus === "all" || d.status === filterStatus;
    const matchCategory =
      filterCategory === "all" || String(d.category_id) === filterCategory;
    return matchSearch && matchStatus && matchCategory;
  });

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
        <p style={{ color: "#636e72", fontSize: 14 }}>Loading decisions...</p>
      </div>
    );

  return (
    <div style={s.page}>
      <div style={s.container}>
        <div style={s.header}>
          <div>
            <h1 style={s.title}>Decisions</h1>
            <p style={s.subtitle}>
              {decisions.length} total decisions recorded
            </p>
          </div>
          <Link to="/decisions/add" style={s.addBtn}>
            + New Decision
          </Link>
        </div>

        <div style={s.filterBar}>
          <input
            style={s.searchInput}
            placeholder="🔍 Search decisions..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <select
            style={s.select}
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
          >
            <option value="all">All Status</option>
            <option value="aktif">Active</option>
            <option value="tamamlandi">Completed</option>
            <option value="iptal">Cancelled</option>
          </select>
          <select
            style={s.select}
            value={filterCategory}
            onChange={(e) => setFilterCategory(e.target.value)}
          >
            <option value="all">All Categories</option>
            {categories.map((c) => (
              <option key={c.id} value={String(c.id)}>
                {c.name}
              </option>
            ))}
          </select>
        </div>

        <div style={s.statsRow}>
          {[
            { label: "Total", value: decisions.length, color: "#7c6cff" },
            {
              label: "Active",
              value: decisions.filter((d) => d.status === "aktif").length,
              color: "#00b894",
            },
            {
              label: "Completed",
              value: decisions.filter((d) => d.status === "tamamlandi").length,
              color: "#0984e3",
            },
            {
              label: "Cancelled",
              value: decisions.filter((d) => d.status === "iptal").length,
              color: "#e17055",
            },
          ].map((stat) => (
            <div key={stat.label} style={s.statCard}>
              <span style={{ ...s.statVal, color: stat.color }}>
                {stat.value}
              </span>
              <span style={s.statLabel}>{stat.label}</span>
            </div>
          ))}
        </div>

        {filtered.length === 0 ? (
          <div style={s.empty}>
            <span style={{ fontSize: 48 }}>📭</span>
            <p style={{ color: "#636e72", margin: "12px 0" }}>
              No decisions found
            </p>
            <Link to="/decisions/add" style={s.addBtn}>
              Create your first decision
            </Link>
          </div>
        ) : (
          <div style={s.grid}>
            {filtered.map((d) => {
              const status = STATUS_STYLES[d.status] || STATUS_STYLES.aktif;
              const perf = d.performance_label
                ? PERF_STYLES[d.performance_label]
                : null;
              const profit =
                (Number(d.actual_revenue) || 0) - (Number(d.actual_cost) || 0);

              return (
                <div key={d.id} style={s.card}>
                  <div style={s.cardTop}>
                    <div style={s.cardMeta}>
                      <span
                        style={{
                          ...s.badge,
                          background: status.bg,
                          color: status.color,
                        }}
                      >
                        {status.label}
                      </span>
                      {perf && (
                        <span
                          style={{
                            ...s.badge,
                            background: perf.bg,
                            color: perf.color,
                          }}
                        >
                          {perf.label}
                        </span>
                      )}
                    </div>
                    <span style={s.category}>
                      {d.category_name || "General"}
                    </span>
                  </div>

                  <h3 style={s.cardTitle}>{d.title}</h3>
                  {d.description && (
                    <p style={s.cardDesc}>
                      {d.description.slice(0, 100)}
                      {d.description.length > 100 ? "..." : ""}
                    </p>
                  )}

                  <div style={s.cardFinancials}>
                    <div style={s.finItem}>
                      <span style={s.finLabel}>Expected</span>
                      <span style={s.finVal}>
                        {formatCurrency(d.expected_profit)}
                      </span>
                    </div>
                    <div style={s.finDivider} />
                    <div style={s.finItem}>
                      <span style={s.finLabel}>Actual</span>
                      <span
                        style={{
                          ...s.finVal,
                          color: profit >= 0 ? "#00b894" : "#e17055",
                        }}
                      >
                        {formatCurrency(profit)}
                      </span>
                    </div>
                    {d.performance_score && (
                      <>
                        <div style={s.finDivider} />
                        <div style={s.finItem}>
                          <span style={s.finLabel}>Score</span>
                          <span style={s.finVal}>{d.performance_score}%</span>
                        </div>
                      </>
                    )}
                  </div>

                  {d.tags && (
                    <div style={s.tags}>
                      {d.tags.split(",").map((tag) => (
                        <span key={tag} style={s.tag}>
                          {tag.trim()}
                        </span>
                      ))}
                    </div>
                  )}

                  <div style={s.cardFooter}>
                    <span style={s.date}>
                      {new Date(d.start_date).toLocaleDateString("en-US", {
                        month: "short",
                        day: "numeric",
                        year: "numeric",
                      })}
                    </span>
                    <div style={s.actions}>
                      <Link to={`/decisions/${d.id}`} style={s.viewBtn}>
                        View Details
                      </Link>
                      <button
                        onClick={() => handleDelete(d.id)}
                        style={s.deleteBtn}
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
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
  container: { maxWidth: "1200px", margin: "0 auto" },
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
  header: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 24,
  },
  title: { margin: 0, fontSize: 28, fontWeight: 800, color: "#1f2340" },
  subtitle: { margin: "4px 0 0", fontSize: 14, color: "#6b7280" },
  addBtn: {
    background: "linear-gradient(135deg, #7c6cff, #5b4cf0)",
    color: "white",
    padding: "12px 22px",
    borderRadius: 12,
    textDecoration: "none",
    fontWeight: 700,
    fontSize: 14,
    boxShadow: "0 4px 14px rgba(91,76,240,0.3)",
  },
  filterBar: { display: "flex", gap: 12, marginBottom: 20, flexWrap: "wrap" },
  searchInput: {
    flex: 1,
    minWidth: 200,
    height: 44,
    borderRadius: 10,
    border: "2px solid #e0e0f0",
    padding: "0 14px",
    fontSize: 14,
    outline: "none",
    background: "white",
    color: "#1f2340",
  },
  select: {
    height: 44,
    borderRadius: 10,
    border: "2px solid #e0e0f0",
    padding: "0 12px",
    fontSize: 14,
    outline: "none",
    background: "white",
    color: "#1f2340",
    cursor: "pointer",
  },
  statsRow: { display: "flex", gap: 12, marginBottom: 24 },
  statCard: {
    flex: 1,
    background: "white",
    borderRadius: 12,
    padding: "16px",
    textAlign: "center",
    boxShadow: "0 2px 8px rgba(0,0,0,0.05)",
    display: "flex",
    flexDirection: "column",
    gap: 4,
  },
  statVal: { fontSize: 28, fontWeight: 800 },
  statLabel: { fontSize: 12, color: "#9b9bb4", fontWeight: 600 },
  grid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fill, minmax(340px, 1fr))",
    gap: 20,
  },
  card: {
    background: "white",
    borderRadius: 16,
    padding: 24,
    boxShadow: "0 4px 20px rgba(0,0,0,0.07)",
    border: "1px solid #f0f0f8",
    transition: "all 0.2s",
    display: "flex",
    flexDirection: "column",
    gap: 12,
  },
  cardTop: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
  },
  cardMeta: { display: "flex", gap: 8 },
  badge: {
    padding: "4px 10px",
    borderRadius: 20,
    fontSize: 12,
    fontWeight: 700,
  },
  category: {
    fontSize: 12,
    color: "#9b9bb4",
    fontWeight: 600,
    textTransform: "uppercase",
    letterSpacing: "0.4px",
  },
  cardTitle: { margin: 0, fontSize: 16, fontWeight: 700, color: "#1f2340" },
  cardDesc: { margin: 0, fontSize: 13, color: "#6b7280", lineHeight: 1.5 },
  cardFinancials: {
    display: "flex",
    background: "#f8f6ff",
    borderRadius: 10,
    padding: "12px 16px",
    alignItems: "center",
  },
  finItem: {
    flex: 1,
    display: "flex",
    flexDirection: "column",
    gap: 2,
    alignItems: "center",
  },
  finLabel: {
    fontSize: 11,
    color: "#9b9bb4",
    fontWeight: 600,
    textTransform: "uppercase",
  },
  finVal: { fontSize: 15, fontWeight: 700, color: "#1f2340" },
  finDivider: { width: 1, height: 30, background: "#e0e0f0" },
  tags: { display: "flex", flexWrap: "wrap", gap: 6 },
  tag: {
    background: "#f0eeff",
    color: "#7c6cff",
    padding: "3px 10px",
    borderRadius: 20,
    fontSize: 12,
    fontWeight: 600,
  },
  cardFooter: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    paddingTop: 8,
    borderTop: "1px solid #f0f0f8",
  },
  date: { fontSize: 12, color: "#9b9bb4" },
  actions: { display: "flex", gap: 8 },
  viewBtn: {
    background: "#f0eeff",
    color: "#7c6cff",
    padding: "7px 14px",
    borderRadius: 8,
    textDecoration: "none",
    fontSize: 13,
    fontWeight: 700,
  },
  deleteBtn: {
    background: "#fff0f0",
    color: "#e17055",
    padding: "7px 14px",
    borderRadius: 8,
    border: "none",
    fontSize: 13,
    fontWeight: 700,
    cursor: "pointer",
  },
  empty: {
    textAlign: "center",
    padding: "60px 20px",
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
  },
};

export default DecisionList;
