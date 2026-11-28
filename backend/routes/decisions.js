const express = require("express");
const router = express.Router();
const db = require("../db");
const jwt = require("jsonwebtoken");

const SECRET = process.env.JWT_SECRET;

const auth = (req, res, next) => {
  const token = req.headers.authorization?.split(" ")[1];
  if (!token)
    return res.status(401).json({ success: false, error: "Token required" });
  try {
    req.user = jwt.verify(token, SECRET, {
      issuer: "smarttrack",
      audience: "smarttrack-app",
    });
    next();
  } catch {
    res.status(401).json({ success: false, error: "Invalid or expired token" });
  }
};

// Performance hesaplama helper
const calculatePerformance = (totalProfit, expectedProfit) => {
  if (expectedProfit <= 0) {
    if (totalProfit > 0) return { score: 100, label: "yuksek_basari" };
    if (totalProfit === 0) return { score: 20, label: "dusuk_basari" };
    return { score: 0, label: "risk" };
  }
  const score = Math.round((totalProfit / expectedProfit) * 100);
  const clampedScore = Math.max(0, Math.min(score, 150));
  let label;
  if (totalProfit < 0) {
    label = "risk";
  } else if (score >= 80) {
    label = "yuksek_basari";
  } else if (score >= 50) {
    label = "orta_basari";
  } else if (score >= 20) {
    label = "dusuk_basari";
  } else {
    label = "risk";
  }
  return { score: clampedScore, label };
};

// Performance yeniden hesapla (internal helper)
const recalculatePerformance = async (decisionId) => {
  const [decisionRows] = await db.query(
    "SELECT expected_revenue, expected_cost FROM decisions WHERE id=?",
    [decisionId],
  );
  if (decisionRows.length === 0) return;

  const decision = decisionRows[0];
  const expectedProfit =
    parseFloat(decision.expected_revenue) - parseFloat(decision.expected_cost);

  const [measurements] = await db.query(
    "SELECT actual_revenue, actual_cost FROM measurements WHERE decision_id=?",
    [decisionId],
  );

  if (measurements.length === 0) return;

  const totalProfit = measurements.reduce(
    (sum, m) =>
      sum + (parseFloat(m.actual_revenue) - parseFloat(m.actual_cost)),
    0,
  );

  const { score, label } = calculatePerformance(totalProfit, expectedProfit);

  await db.query(
    "UPDATE decisions SET performance_score=?, performance_label=? WHERE id=?",
    [score, label, decisionId],
  );
};

// Tüm kararları listele
router.get("/", auth, async (req, res) => {
  try {
    const [rows] = await db.query(
      `SELECT d.*,
        c.name as category_name,
        c.color as category_color,
        COALESCE(SUM(m.actual_revenue), 0) as actual_revenue,
        COALESCE(SUM(m.actual_cost), 0) as actual_cost,
        COALESCE(SUM(m.actual_revenue) - SUM(m.actual_cost), 0) as actual_profit,
        COUNT(m.id) as measurement_count,
        (d.expected_revenue - d.expected_cost) as expected_profit_calc
       FROM decisions d
       LEFT JOIN categories c ON d.category_id = c.id
       LEFT JOIN measurements m ON d.id = m.decision_id
       WHERE d.user_id = ?
       GROUP BY d.id
       ORDER BY d.created_at DESC`,
      [req.user.id],
    );
    res.json({ success: true, data: rows });
  } catch (err) {
    console.error("[Decisions GET]", err.message);
    res
      .status(500)
      .json({ success: false, error: "Failed to fetch decisions" });
  }
});

// Benzer karar ara
router.get("/search/similar", auth, async (req, res) => {
  const { title, category_id } = req.query;
  try {
    const keywords = title ? title.split(" ").filter((w) => w.length > 2) : [];
    if (keywords.length === 0) return res.json({ success: true, data: [] });

    const likeConditions = keywords.map(() => "d.title LIKE ?").join(" OR ");
    const likeValues = keywords.map((k) => `%${k}%`);

    const [rows] = await db.query(
      `SELECT d.*, c.name as category_name,
        COALESCE(SUM(m.actual_revenue) - SUM(m.actual_cost), 0) as actual_profit
       FROM decisions d
       LEFT JOIN categories c ON d.category_id = c.id
       LEFT JOIN measurements m ON d.id = m.decision_id
       WHERE d.user_id = ? AND (${likeConditions} OR d.category_id = ?)
       GROUP BY d.id
       ORDER BY d.created_at DESC
       LIMIT 5`,
      [req.user.id, ...likeValues, category_id || 0],
    );
    res.json({ success: true, data: rows });
  } catch (err) {
    console.error("[Similar Search]", err.message);
    res.status(500).json({ success: false, error: "Search failed" });
  }
});

// Kategorileri getir
router.get("/meta/categories", auth, async (req, res) => {
  try {
    const [rows] = await db.query("SELECT * FROM categories ORDER BY id");
    res.json({ success: true, data: rows });
  } catch (err) {
    console.error("[Categories GET]", err.message);
    res
      .status(500)
      .json({ success: false, error: "Failed to fetch categories" });
  }
});

// Tek karar getir
router.get("/:id", auth, async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    if (isNaN(id))
      return res
        .status(400)
        .json({ success: false, error: "Invalid decision ID" });

    const [rows] = await db.query(
      `SELECT d.*, c.name as category_name, c.color as category_color,
        COALESCE(SUM(m.actual_revenue), 0) as actual_revenue,
        COALESCE(SUM(m.actual_cost), 0) as actual_cost,
        COALESCE(SUM(m.actual_revenue) - SUM(m.actual_cost), 0) as actual_profit,
        COUNT(m.id) as measurement_count
       FROM decisions d
       LEFT JOIN categories c ON d.category_id = c.id
       LEFT JOIN measurements m ON d.id = m.decision_id
       WHERE d.id = ? AND d.user_id = ?
       GROUP BY d.id`,
      [id, req.user.id],
    );
    if (rows.length === 0)
      return res
        .status(404)
        .json({ success: false, error: "Decision not found" });

    const [measurements] = await db.query(
      `SELECT *, (actual_revenue - actual_cost) as actual_profit
       FROM measurements
       WHERE decision_id = ?
       ORDER BY measured_at ASC`,
      [id],
    );

    res.json({ success: true, data: { ...rows[0], measurements } });
  } catch (err) {
    console.error("[Decision GET]", err.message);
    res.status(500).json({ success: false, error: "Failed to fetch decision" });
  }
});

// Yeni karar ekle
router.post("/", auth, async (req, res) => {
  const {
    title,
    category_id,
    description,
    expected_revenue,
    expected_cost,
    start_date,
    end_date,
    status,
    tags,
    notes,
  } = req.body;

  if (!title || !title.trim())
    return res.status(400).json({ success: false, error: "Title is required" });
  if (!category_id)
    return res
      .status(400)
      .json({ success: false, error: "Category is required" });
  if (!start_date)
    return res
      .status(400)
      .json({ success: false, error: "Start date is required" });

  try {
    const [result] = await db.query(
      `INSERT INTO decisions (user_id, category_id, title, description, expected_revenue, expected_cost, start_date, end_date, status, tags, notes)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        req.user.id,
        parseInt(category_id),
        title.trim().substring(0, 255),
        description?.trim() || null,
        parseFloat(expected_revenue) || 0,
        parseFloat(expected_cost) || 0,
        start_date,
        end_date || null,
        status || "aktif",
        tags?.trim().substring(0, 255) || null,
        notes?.trim() || null,
      ],
    );
    res
      .status(201)
      .json({
        success: true,
        id: result.insertId,
        message: "Decision created",
      });
  } catch (err) {
    console.error("[Decision POST]", err.message);
    res
      .status(500)
      .json({ success: false, error: "Failed to create decision" });
  }
});

// Karar güncelle
router.put("/:id", auth, async (req, res) => {
  const id = parseInt(req.params.id);
  if (isNaN(id))
    return res
      .status(400)
      .json({ success: false, error: "Invalid decision ID" });

  const {
    title,
    category_id,
    description,
    expected_revenue,
    expected_cost,
    start_date,
    end_date,
    status,
    tags,
    notes,
  } = req.body;

  if (!title || !title.trim())
    return res.status(400).json({ success: false, error: "Title is required" });

  try {
    const [result] = await db.query(
      `UPDATE decisions SET 
        title=?, category_id=?, description=?, expected_revenue=?, expected_cost=?,
        start_date=?, end_date=?, status=?, tags=?, notes=?, updated_at=NOW()
       WHERE id=? AND user_id=?`,
      [
        title.trim().substring(0, 255),
        parseInt(category_id),
        description?.trim() || null,
        parseFloat(expected_revenue) || 0,
        parseFloat(expected_cost) || 0,
        start_date,
        end_date || null,
        status || "aktif",
        tags?.trim().substring(0, 255) || null,
        notes?.trim() || null,
        id,
        req.user.id,
      ],
    );
    if (result.affectedRows === 0)
      return res
        .status(404)
        .json({ success: false, error: "Decision not found" });

    await recalculatePerformance(id);

    res.json({ success: true, message: "Decision updated" });
  } catch (err) {
    console.error("[Decision PUT]", err.message);
    res
      .status(500)
      .json({ success: false, error: "Failed to update decision" });
  }
});

// Karar sil
router.delete("/:id", auth, async (req, res) => {
  const id = parseInt(req.params.id);
  if (isNaN(id))
    return res
      .status(400)
      .json({ success: false, error: "Invalid decision ID" });

  try {
    const [result] = await db.query(
      "DELETE FROM decisions WHERE id=? AND user_id=?",
      [id, req.user.id],
    );
    if (result.affectedRows === 0)
      return res
        .status(404)
        .json({ success: false, error: "Decision not found" });
    res.json({ success: true, message: "Decision deleted" });
  } catch (err) {
    console.error("[Decision DELETE]", err.message);
    res
      .status(500)
      .json({ success: false, error: "Failed to delete decision" });
  }
});

// Ölçüm ekle
router.post("/:id/measurements", auth, async (req, res) => {
  const id = parseInt(req.params.id);
  if (isNaN(id))
    return res
      .status(400)
      .json({ success: false, error: "Invalid decision ID" });

  const { measured_at, actual_revenue, actual_cost, note } = req.body;
  if (!measured_at)
    return res
      .status(400)
      .json({ success: false, error: "Measurement date is required" });

  try {
    const [decisionRows] = await db.query(
      "SELECT * FROM decisions WHERE id=? AND user_id=?",
      [id, req.user.id],
    );
    if (decisionRows.length === 0)
      return res
        .status(404)
        .json({ success: false, error: "Decision not found" });

    await db.query(
      `INSERT INTO measurements (decision_id, measured_at, actual_revenue, actual_cost, note)
       VALUES (?, ?, ?, ?, ?)`,
      [
        id,
        measured_at,
        parseFloat(actual_revenue) || 0,
        parseFloat(actual_cost) || 0,
        note?.trim() || null,
      ],
    );

    await recalculatePerformance(id);

    res.status(201).json({ success: true, message: "Measurement added" });
  } catch (err) {
    console.error("[Measurement POST]", err.message);
    res
      .status(500)
      .json({ success: false, error: "Failed to add measurement" });
  }
});

// Ölçüm sil
router.delete("/:id/measurements/:mid", auth, async (req, res) => {
  const id = parseInt(req.params.id);
  const mid = parseInt(req.params.mid);
  if (isNaN(id) || isNaN(mid))
    return res.status(400).json({ success: false, error: "Invalid ID" });

  try {
    const [decisionRows] = await db.query(
      "SELECT id FROM decisions WHERE id=? AND user_id=?",
      [id, req.user.id],
    );
    if (decisionRows.length === 0)
      return res
        .status(404)
        .json({ success: false, error: "Decision not found" });

    const [result] = await db.query(
      "DELETE FROM measurements WHERE id=? AND decision_id=?",
      [mid, id],
    );
    if (result.affectedRows === 0)
      return res
        .status(404)
        .json({ success: false, error: "Measurement not found" });

    await recalculatePerformance(id);

    res.json({ success: true, message: "Measurement deleted" });
  } catch (err) {
    console.error("[Measurement DELETE]", err.message);
    res
      .status(500)
      .json({ success: false, error: "Failed to delete measurement" });
  }
});

module.exports = router;
