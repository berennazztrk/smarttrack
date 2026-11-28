import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";

const API = process.env.REACT_APP_API_URL || "http://localhost:8080/api";

function Dashboard() {
  const [decisions, setDecisions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    total: 0,
    active: 0,
    completed: 0,
    highRisk: 0,
    successRate: 0,
    netImpact: 0,
  });

  let user = {};
  try {
    user = JSON.parse(localStorage.getItem("user") || "{}");
  } catch {
    user = {};
  }

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem("token");
      const response = await fetch(`${API}/decisions`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      if (!response.ok)
        throw new Error(`HTTP error! Status: ${response.status}`);
      const data = await response.json();

      if (data?.success) {
        const allDecisions = Array.isArray(data.data) ? data.data : [];
        setDecisions(allDecisions);
        const active = allDecisions.filter((d) => d.status === "aktif").length;
        const completed = allDecisions.filter(
          (d) => d.status === "tamamlandi",
        ).length;
        const highRisk = allDecisions.filter(
          (d) => d.performance_label === "risk",
        ).length;
        const successfulDecisions = allDecisions.filter(
          (d) =>
            d.status === "tamamlandi" &&
            d.performance_label === "yuksek_basari",
        ).length;
        const successRate =
          completed > 0
            ? Math.round((successfulDecisions / completed) * 100)
            : 0;
        const netImpact = allDecisions.reduce((sum, d) => {
          return (
            sum +
            (parseFloat(d.actual_revenue) || 0) -
            (parseFloat(d.actual_cost) || 0)
          );
        }, 0);
        setStats({
          total: allDecisions.length,
          active,
          completed,
          highRisk,
          successRate,
          netImpact,
        });
      } else {
        setDecisions([]);
        setStats({
          total: 0,
          active: 0,
          completed: 0,
          highRisk: 0,
          successRate: 0,
          netImpact: 0,
        });
      }
    } catch (error) {
      console.error("Dashboard data error:", error);
      setDecisions([]);
    } finally {
      setLoading(false);
    }
  };

  const getPerformanceGroups = () => ({
    highSuccess: decisions.filter(
      (d) => d.performance_label === "yuksek_basari",
    ).length,
    moderateSuccess: decisions.filter(
      (d) => d.performance_label === "orta_basari",
    ).length,
    lowSuccess: decisions.filter((d) => d.performance_label === "dusuk_basari")
      .length,
    risk: decisions.filter((d) => d.performance_label === "risk").length,
  });

  const getAlerts = () => {
    const alerts = [];
    const highRiskActive = decisions.filter(
      (d) => d.performance_label === "risk" && d.status === "aktif",
    );
    const needsEvaluation = decisions.filter(
      (d) => d.status === "aktif" && !d.performance_label,
    );
    const missingKPI = decisions.filter(
      (d) => !d.expected_revenue && !d.expected_cost,
    );
    if (highRiskActive.length > 0)
      alerts.push({
        type: "danger",
        icon: "⚠️",
        message: `${highRiskActive.length} high-risk decision requires review`,
      });
    if (needsEvaluation.length > 0)
      alerts.push({
        type: "warning",
        icon: "📋",
        message: `${needsEvaluation.length} decisions need measurements`,
      });
    if (missingKPI.length > 0)
      alerts.push({
        type: "info",
        icon: "📊",
        message: `${missingKPI.length} decisions have missing KPI data`,
      });
    if (alerts.length === 0)
      alerts.push({
        type: "success",
        icon: "✅",
        message: "All decisions are on track!",
      });
    return alerts;
  };

  const performance = getPerformanceGroups();
  const alerts = getAlerts();
  const recentDecisions = [...decisions]
    .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
    .slice(0, 5);
  const activeDecisions = decisions
    .filter((d) => d.status === "aktif")
    .slice(0, 5);

  const formatCurrency = (amount) => {
    if (amount == null || isNaN(Number(amount))) return "$0";
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
      minimumFractionDigits: 0,
    }).format(Number(amount));
  };

  const getStatusStyle = (status) => {
    const map = {
      aktif: { bg: "#e8f5e9", color: "#2e7d32", label: "Active" },
      tamamlandi: { bg: "#e3f2fd", color: "#1565c0", label: "Completed" },
      iptal: { bg: "#ffebee", color: "#c62828", label: "Cancelled" },
    };
    return map[status] || map.aktif;
  };

  const getPerfStyle = (label) => {
    const map = {
      yuksek_basari: { bg: "#e8f5e9", color: "#2e7d32", text: "High Success" },
      orta_basari: { bg: "#fff3e0", color: "#ef6c00", text: "Moderate" },
      dusuk_basari: { bg: "#fff8e8", color: "#f57f17", text: "Low Success" },
      risk: { bg: "#ffebee", color: "#c62828", text: "Risk" },
    };
    return map[label] || null;
  };

  if (loading)
    return (
      <div style={styles.loadingContainer}>
        <div style={styles.spinner}></div>
        <p style={styles.loadingText}>Loading dashboard...</p>
        <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
      </div>
    );

  return (
    <div style={styles.container}>
      <div style={styles.bgGradient}></div>

      <header style={styles.header}>
        <div style={styles.headerContent}>
          <div>
            <h1 style={styles.title}>
              Welcome back,{" "}
              <span style={styles.userName}>{user.name || "User"}</span> 👋
            </h1>
            <p style={styles.subtitle}>
              Track your business decisions, measure outcomes, and identify what
              works.
            </p>
          </div>
          <Link to="/decisions/add" style={styles.addButton}>
            <span style={{ fontSize: 20, fontWeight: 300 }}>+</span> Add
            Decision
          </Link>
        </div>
      </header>

      <section style={styles.cardsSection}>
        <div style={styles.cardsGrid}>
          {[
            {
              icon: "📊",
              value: stats.total,
              label: "Total Decisions",
              desc: "All recorded decisions",
              border: "#667eea",
            },
            {
              icon: "🎯",
              value: stats.active,
              label: "Active Decisions",
              desc: "Currently being monitored",
              border: "#00b894",
            },
            {
              icon: "🏆",
              value: `${stats.successRate}%`,
              label: "Success Rate",
              desc: "Based on completed decisions",
              border: "#fdcb6e",
            },
            {
              icon: "💰",
              value: formatCurrency(stats.netImpact),
              label: "Net Impact",
              desc: "Overall business effect",
              border: "#e17055",
            },
            {
              icon: "⚡",
              value: stats.highRisk,
              label: "High Risk",
              desc: "Requires attention",
              border: "#d63031",
            },
            {
              icon: "✅",
              value: stats.completed,
              label: "Completed",
              desc: "Fully evaluated",
              border: "#0984e3",
            },
          ].map((card) => (
            <div
              key={card.label}
              style={{ ...styles.card, borderTop: `3px solid ${card.border}` }}
            >
              <div style={styles.cardIcon}>{card.icon}</div>
              <div style={styles.cardContent}>
                <span style={styles.cardValue}>{card.value}</span>
                <span style={styles.cardLabel}>{card.label}</span>
                <span style={styles.cardDesc}>{card.desc}</span>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section style={styles.alertsSection}>
        <h2 style={styles.sectionTitle}>
          <span>🔔</span> Insights & Alerts
        </h2>
        <div style={styles.alertsGrid}>
          {alerts.map((alert, i) => (
            <div
              key={i}
              style={{ ...styles.alertCard, ...styles[`alert_${alert.type}`] }}
            >
              <span style={{ fontSize: 20 }}>{alert.icon}</span>
              <span style={{ fontSize: 14, fontWeight: 500 }}>
                {alert.message}
              </span>
            </div>
          ))}
        </div>
      </section>

      <section style={styles.performanceSection}>
        <h2 style={styles.sectionTitle}>
          <span>📈</span> Decision Performance Overview
        </h2>
        <div style={styles.performanceGrid}>
          {[
            {
              label: "High Success",
              value: performance.highSuccess,
              bar: "linear-gradient(90deg, #00b894, #00cec9)",
            },
            {
              label: "Moderate Success",
              value: performance.moderateSuccess,
              bar: "linear-gradient(90deg, #fdcb6e, #ffeaa7)",
            },
            {
              label: "Low Success",
              value: performance.lowSuccess,
              bar: "linear-gradient(90deg, #e17055, #fab1a0)",
            },
            {
              label: "High Risk",
              value: performance.risk,
              bar: "linear-gradient(90deg, #d63031, #ff7675)",
            },
          ].map((p) => (
            <div key={p.label} style={styles.perfCard}>
              <div style={styles.perfValue}>{p.value}</div>
              <div style={styles.perfLabel}>{p.label}</div>
              <div style={styles.perfBar}>
                <div
                  style={{
                    ...styles.perfBarFill,
                    width: `${stats.total > 0 ? (p.value / stats.total) * 100 : 0}%`,
                    background: p.bar,
                  }}
                />
              </div>
            </div>
          ))}
        </div>
      </section>

      <div style={styles.twoColumn}>
        <section style={styles.tableSection}>
          <div style={styles.tableTitleRow}>
            <h2 style={styles.sectionTitle}>
              <span>🕐</span> Recent Decisions
            </h2>
            <Link to="/decisions" style={styles.viewAllLink}>
              View All →
            </Link>
          </div>
          {recentDecisions.length > 0 ? (
            <div style={{ overflowX: "auto" }}>
              <table style={styles.table}>
                <thead>
                  <tr>
                    {[
                      "Title",
                      "Category",
                      "Status",
                      "Performance",
                      "Action",
                    ].map((h) => (
                      <th key={h} style={styles.th}>
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {recentDecisions.map((d) => {
                    const statusStyle = getStatusStyle(d.status);
                    const perfStyle = d.performance_label
                      ? getPerfStyle(d.performance_label)
                      : null;
                    return (
                      <tr key={d.id}>
                        <td style={styles.td}>
                          <span style={{ fontWeight: 600, color: "#1a1a2e" }}>
                            {d.title}
                          </span>
                        </td>
                        <td style={styles.td}>
                          <span style={{ fontSize: 13, color: "#636e72" }}>
                            {d.category_name || "General"}
                          </span>
                        </td>
                        <td style={styles.td}>
                          <span
                            style={{
                              ...styles.statusBadge,
                              background: statusStyle.bg,
                              color: statusStyle.color,
                            }}
                          >
                            {statusStyle.label}
                          </span>
                        </td>
                        <td style={styles.td}>
                          {perfStyle ? (
                            <span
                              style={{
                                ...styles.statusBadge,
                                background: perfStyle.bg,
                                color: perfStyle.color,
                              }}
                            >
                              {perfStyle.text}
                            </span>
                          ) : (
                            <span style={{ fontSize: 13, color: "#aaa" }}>
                              —
                            </span>
                          )}
                        </td>
                        <td style={styles.td}>
                          <Link
                            to={`/decisions/${d.id}`}
                            style={styles.viewButton}
                          >
                            View Details
                          </Link>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <div style={styles.emptyState}>
              <span style={{ fontSize: 48 }}>📭</span>
              <p style={{ color: "#636e72", margin: "12px 0 20px" }}>
                No decisions yet
              </p>
              <Link to="/decisions/add" style={styles.addButton}>
                Create your first decision
              </Link>
            </div>
          )}
        </section>

        <section style={styles.activeSection}>
          <h2 style={styles.sectionTitle}>
            <span>🎯</span> Active Decisions
          </h2>
          {activeDecisions.length > 0 ? (
            <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
              {activeDecisions.map((d) => {
                const profit =
                  (parseFloat(d.actual_revenue) || 0) -
                  (parseFloat(d.actual_cost) || 0);
                const expectedProfit =
                  (parseFloat(d.expected_revenue) || 0) -
                  (parseFloat(d.expected_cost) || 0);
                const progress =
                  expectedProfit > 0
                    ? Math.min(Math.round((profit / expectedProfit) * 100), 100)
                    : 0;
                const isRisk = d.performance_label === "risk";
                return (
                  <div key={d.id} style={styles.activeCard}>
                    <div style={styles.activeHeader}>
                      <span style={styles.activeTitle}>{d.title}</span>
                      <span
                        style={{
                          ...styles.activeStatus,
                          background: isRisk ? "#ffebee" : "#e8f5e9",
                          color: isRisk ? "#c62828" : "#2e7d32",
                        }}
                      >
                        {isRisk ? "Needs Attention" : "On Track"}
                      </span>
                    </div>
                    <div style={styles.activeProgress}>
                      <div style={styles.progressLabel}>
                        <span>Progress</span>
                        <span>{progress}%</span>
                      </div>
                      <div style={styles.progressBar}>
                        <div
                          style={{
                            ...styles.progressFill,
                            width: `${Math.max(progress, 0)}%`,
                          }}
                        />
                      </div>
                    </div>
                    <div style={styles.activeFooter}>
                      <span style={{ fontSize: 13, color: "#636e72" }}>
                        Impact: {formatCurrency(profit)}
                      </span>
                      <Link
                        to={`/decisions/${d.id}`}
                        style={{
                          color: "#667eea",
                          textDecoration: "none",
                          fontSize: 13,
                          fontWeight: 600,
                        }}
                      >
                        Details →
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div style={{ textAlign: "center", padding: "32px 16px" }}>
              <span style={{ fontSize: 40 }}>🎯</span>
              <p style={{ color: "#636e72", fontSize: 14, margin: "12px 0 0" }}>
                No active decisions
              </p>
            </div>
          )}
        </section>
      </div>
      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  );
}

const styles = {
  container: {
    minHeight: "100vh",
    background: "linear-gradient(135deg, #f5f7fa 0%, #e4e8ec 100%)",
    padding: "24px",
    position: "relative",
    overflow: "hidden",
  },
  bgGradient: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    height: "300px",
    background: "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
    opacity: 0.05,
    pointerEvents: "none",
  },
  loadingContainer: {
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    minHeight: "60vh",
    gap: "16px",
  },
  spinner: {
    width: "48px",
    height: "48px",
    border: "4px solid #e8eaf0",
    borderTop: "4px solid #667eea",
    borderRadius: "50%",
    animation: "spin 1s linear infinite",
  },
  loadingText: { color: "#636e72", fontSize: "14px" },
  header: { marginBottom: "32px", position: "relative", zIndex: 1 },
  headerContent: {
    maxWidth: "1200px",
    margin: "0 auto",
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    flexWrap: "wrap",
    gap: "20px",
  },
  title: {
    fontSize: "28px",
    fontWeight: "700",
    color: "#1a1a2e",
    margin: "0 0 8px 0",
  },
  userName: {
    background: "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
    WebkitBackgroundClip: "text",
    WebkitTextFillColor: "transparent",
    backgroundClip: "text",
  },
  subtitle: { fontSize: "15px", color: "#636e72", margin: 0 },
  addButton: {
    display: "flex",
    alignItems: "center",
    gap: "8px",
    background: "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
    color: "white",
    padding: "14px 28px",
    borderRadius: "12px",
    textDecoration: "none",
    fontWeight: "600",
    fontSize: "15px",
    boxShadow: "0 4px 15px rgba(102, 126, 234, 0.4)",
  },
  cardsSection: { marginBottom: "32px", position: "relative", zIndex: 1 },
  cardsGrid: {
    maxWidth: "1200px",
    margin: "0 auto",
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
    gap: "20px",
  },
  card: {
    background: "rgba(255,255,255,0.9)",
    backdropFilter: "blur(10px)",
    borderRadius: "16px",
    padding: "24px",
    boxShadow: "0 4px 20px rgba(0,0,0,0.08)",
    border: "1px solid rgba(255,255,255,0.8)",
  },
  cardIcon: { fontSize: "32px", marginBottom: "12px" },
  cardContent: { display: "flex", flexDirection: "column", gap: "4px" },
  cardValue: { fontSize: "28px", fontWeight: "700", color: "#1a1a2e" },
  cardLabel: { fontSize: "14px", fontWeight: "600", color: "#1a1a2e" },
  cardDesc: { fontSize: "12px", color: "#636e72" },
  alertsSection: {
    maxWidth: "1200px",
    margin: "0 auto 32px auto",
    position: "relative",
    zIndex: 1,
  },
  sectionTitle: {
    fontSize: "18px",
    fontWeight: "700",
    color: "#1a1a2e",
    margin: "0 0 16px 0",
    display: "flex",
    alignItems: "center",
    gap: "8px",
  },
  alertsGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
    gap: "12px",
  },
  alertCard: {
    display: "flex",
    alignItems: "center",
    gap: "12px",
    padding: "16px 20px",
    borderRadius: "12px",
  },
  alert_danger: {
    background: "linear-gradient(135deg, #ffebee 0%, #ffcdd2 100%)",
    color: "#c62828",
    border: "1px solid #ffcdd2",
  },
  alert_warning: {
    background: "linear-gradient(135deg, #fff3e0 0%, #ffe0b2 100%)",
    color: "#ef6c00",
    border: "1px solid #ffe0b2",
  },
  alert_info: {
    background: "linear-gradient(135deg, #e3f2fd 0%, #bbdefb 100%)",
    color: "#1565c0",
    border: "1px solid #bbdefb",
  },
  alert_success: {
    background: "linear-gradient(135deg, #e8f5e9 0%, #c8e6c9 100%)",
    color: "#2e7d32",
    border: "1px solid #c8e6c9",
  },
  performanceSection: {
    maxWidth: "1200px",
    margin: "0 auto 32px auto",
    position: "relative",
    zIndex: 1,
  },
  performanceGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
    gap: "16px",
  },
  perfCard: {
    background: "white",
    borderRadius: "12px",
    padding: "20px",
    boxShadow: "0 2px 12px rgba(0,0,0,0.06)",
  },
  perfValue: { fontSize: "32px", fontWeight: "700", color: "#1a1a2e" },
  perfLabel: { fontSize: "14px", color: "#636e72", marginBottom: "12px" },
  perfBar: {
    height: "6px",
    background: "#e8eaf0",
    borderRadius: "3px",
    overflow: "hidden",
  },
  perfBarFill: {
    height: "100%",
    borderRadius: "3px",
    transition: "width 0.5s ease",
  },
  twoColumn: {
    maxWidth: "1200px",
    margin: "0 auto",
    display: "grid",
    gridTemplateColumns: "1.5fr 1fr",
    gap: "24px",
    position: "relative",
    zIndex: 1,
  },
  tableSection: {
    background: "white",
    borderRadius: "16px",
    padding: "24px",
    boxShadow: "0 4px 20px rgba(0,0,0,0.08)",
  },
  tableTitleRow: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: "16px",
  },
  viewAllLink: {
    color: "#667eea",
    textDecoration: "none",
    fontSize: "14px",
    fontWeight: "600",
  },
  table: { width: "100%", borderCollapse: "collapse" },
  th: {
    textAlign: "left",
    padding: "12px 16px",
    fontSize: "12px",
    fontWeight: "600",
    color: "#636e72",
    textTransform: "uppercase",
    letterSpacing: "0.5px",
    borderBottom: "2px solid #e8eaf0",
  },
  td: {
    padding: "16px",
    borderBottom: "1px solid #f0f0f0",
    fontSize: "14px",
    color: "#1a1a2e",
  },
  statusBadge: {
    padding: "4px 10px",
    borderRadius: "20px",
    fontSize: "12px",
    fontWeight: "600",
  },
  viewButton: {
    color: "#667eea",
    textDecoration: "none",
    fontSize: "13px",
    fontWeight: "600",
    padding: "6px 12px",
    borderRadius: "6px",
    background: "#f0eeff",
  },
  activeSection: {
    background: "white",
    borderRadius: "16px",
    padding: "24px",
    boxShadow: "0 4px 20px rgba(0,0,0,0.08)",
  },
  activeCard: {
    background: "linear-gradient(135deg, #f8f9ff 0%, #f0f4ff 100%)",
    borderRadius: "12px",
    padding: "16px",
    border: "1px solid #e8eaf0",
  },
  activeHeader: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: "12px",
    gap: "8px",
  },
  activeTitle: {
    fontWeight: "600",
    fontSize: "14px",
    color: "#1a1a2e",
    flex: 1,
  },
  activeStatus: {
    padding: "4px 8px",
    borderRadius: "6px",
    fontSize: "11px",
    fontWeight: "600",
    whiteSpace: "nowrap",
  },
  activeProgress: { marginBottom: "12px" },
  progressLabel: {
    display: "flex",
    justifyContent: "space-between",
    fontSize: "12px",
    color: "#636e72",
    marginBottom: "6px",
  },
  progressBar: {
    height: "6px",
    background: "#e8eaf0",
    borderRadius: "3px",
    overflow: "hidden",
  },
  progressFill: {
    height: "100%",
    background: "linear-gradient(90deg, #667eea, #764ba2)",
    borderRadius: "3px",
    transition: "width 0.5s ease",
  },
  activeFooter: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
  },
  emptyState: { textAlign: "center", padding: "48px 24px" },
};

export default Dashboard;
