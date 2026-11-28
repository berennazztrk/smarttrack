const express = require("express");
const router = express.Router();
const db = require("../db");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const { body, validationResult } = require("express-validator");

const SECRET = process.env.JWT_SECRET;

// Input validation middleware
const validateRegister = [
  body("name")
    .trim()
    .notEmpty()
    .withMessage("Name is required")
    .isLength({ max: 100 })
    .withMessage("Name too long"),
  body("email")
    .trim()
    .isEmail()
    .withMessage("Invalid email address")
    .normalizeEmail(),
  body("password")
    .isLength({ min: 6 })
    .withMessage("Password must be at least 6 characters")
    .isLength({ max: 100 })
    .withMessage("Password too long"),
  body("business_name")
    .trim()
    .notEmpty()
    .withMessage("Business name is required")
    .isLength({ max: 150 })
    .withMessage("Business name too long"),
];

const validateLogin = [
  body("email")
    .trim()
    .isEmail()
    .withMessage("Invalid email address")
    .normalizeEmail(),
  body("password")
    .notEmpty()
    .withMessage("Password is required")
    .isLength({ max: 100 }),
];

const handleValidation = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res
      .status(400)
      .json({ success: false, error: errors.array()[0].msg });
  }
  next();
};

// Register
router.post(
  "/register",
  validateRegister,
  handleValidation,
  async (req, res) => {
    const { name, email, password, business_name } = req.body;
    try {
      const [existing] = await db.query(
        "SELECT id FROM users WHERE email = ?",
        [email],
      );
      if (existing.length > 0) {
        return res
          .status(400)
          .json({ error: "This email is already registered" });
      }
      const hashed = await bcrypt.hash(password, 12); // Salt factor 12 (daha güvenli)
      const [result] = await db.query(
        "INSERT INTO users (name, email, password, business_name) VALUES (?, ?, ?, ?)",
        [name, email, hashed, business_name],
      );
      const token = jwt.sign({ id: result.insertId, email }, SECRET, {
        expiresIn: "7d",
        issuer: "smarttrack",
        audience: "smarttrack-app",
      });
      res
        .status(201)
        .json({
          token,
          user: { id: result.insertId, name, email, business_name },
        });
    } catch (err) {
      console.error("[Register Error]", err.message);
      res.status(500).json({ error: "Registration failed. Please try again." });
    }
  },
);

// Login
router.post("/login", validateLogin, handleValidation, async (req, res) => {
  const { email, password } = req.body;
  try {
    const [rows] = await db.query("SELECT * FROM users WHERE email = ?", [
      email,
    ]);

    // Timing attack önlemek için kullanıcı bulunamazsa da bcrypt çalıştır
    const dummyHash = "$2a$12$invalidhashfortimingprotection123456789012";
    const user = rows[0] || { password: dummyHash };

    const match = await bcrypt.compare(password, user.password);
    if (!rows[0] || !match) {
      return res.status(401).json({ error: "Invalid email or password" });
    }

    const token = jwt.sign({ id: user.id, email: user.email }, SECRET, {
      expiresIn: "7d",
      issuer: "smarttrack",
      audience: "smarttrack-app",
    });
    res.json({
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        business_name: user.business_name,
      },
    });
  } catch (err) {
    console.error("[Login Error]", err.message);
    res.status(500).json({ error: "Login failed. Please try again." });
  }
});

// Profil güncelle
router.put("/profile", async (req, res) => {
  const token = req.headers.authorization?.split(" ")[1];
  if (!token) return res.status(401).json({ error: "Token required" });
  try {
    const decoded = jwt.verify(token, SECRET, {
      issuer: "smarttrack",
      audience: "smarttrack-app",
    });
    const { name, business_name, email } = req.body;
    if (!name || !email)
      return res.status(400).json({ error: "Name and email are required" });
    await db.query(
      "UPDATE users SET name=?, business_name=?, email=? WHERE id=?",
      [name.trim(), business_name?.trim(), email.trim(), decoded.id],
    );
    res.json({ success: true, message: "Profile updated" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Şifre değiştir
router.put("/change-password", async (req, res) => {
  const token = req.headers.authorization?.split(" ")[1];
  if (!token) return res.status(401).json({ error: "Token required" });
  try {
    const decoded = jwt.verify(token, SECRET, {
      issuer: "smarttrack",
      audience: "smarttrack-app",
    });
    const { currentPassword, newPassword } = req.body;
    if (!newPassword || newPassword.length < 6)
      return res
        .status(400)
        .json({ error: "New password must be at least 6 characters" });
    const [rows] = await db.query("SELECT * FROM users WHERE id=?", [
      decoded.id,
    ]);
    if (rows.length === 0)
      return res.status(404).json({ error: "User not found" });
    const match = await bcrypt.compare(currentPassword, rows[0].password);
    if (!match)
      return res.status(400).json({ error: "Current password is incorrect" });
    const hashed = await bcrypt.hash(newPassword, 12);
    await db.query("UPDATE users SET password=? WHERE id=?", [
      hashed,
      decoded.id,
    ]);
    res.json({ success: true, message: "Password changed" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
