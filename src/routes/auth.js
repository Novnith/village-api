const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const { v4: uuidv4 } = require("uuid");
const { query } = require("../db");

const router = express.Router();

router.post("/register", async (req, res) => {
  try {
    const { email, password, business_name } = req.body;
    if (!email || !password) return res.status(400).json({ success: false, error: "Email and password required" });
    if (password.length < 8) return res.status(400).json({ success: false, error: "Password must be at least 8 characters" });

    const exists = await query("SELECT id FROM users WHERE email = $1", [email]);
    if (exists.rows.length > 0) return res.status(409).json({ success: false, error: "Email already registered" });

    const hashed = await bcrypt.hash(password, 10);
    const api_key = "ak_" + uuidv4().replace(/-/g, "").slice(0, 32);

    const result = await query(
      "INSERT INTO users (email, password, business_name, role, plan, status, api_key) VALUES ($1,$2,$3,'user','free','active',$4) RETURNING id, email, business_name, role, plan, status, api_key",
      [email, hashed, business_name || null, api_key]
    );

    const user = result.rows[0];
    const token = jwt.sign({ id: user.id, email: user.email, role: user.role }, process.env.JWT_SECRET, { expiresIn: "24h" });
    res.status(201).json({ success: true, token, user });
  } catch (err) {
    console.error("Register error:", err.message);
    res.status(500).json({ success: false, error: "Registration failed: " + err.message });
  }
});

router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) return res.status(400).json({ success: false, error: "Email and password required" });

    const result = await query("SELECT * FROM users WHERE email = $1", [email]);
    const user = result.rows[0];
    if (!user || !(await bcrypt.compare(password, user.password))) {
      return res.status(401).json({ success: false, error: "Invalid email or password" });
    }

    const token = jwt.sign({ id: user.id, email: user.email, role: user.role }, process.env.JWT_SECRET, { expiresIn: "24h" });
    delete user.password;
    res.json({ success: true, token, user });
  } catch (err) {
    console.error("Login error:", err.message);
    res.status(500).json({ success: false, error: "Login failed: " + err.message });
  }
});

module.exports = router;
