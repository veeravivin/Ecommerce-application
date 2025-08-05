// backend/routes/auth.js
const express = require("express");
const router = express.Router();
const db = require("../db");
const jwt = require("jsonwebtoken");
const { hashPassword, verifyPassword } = require("../utils/hash");
require("dotenv").config();

// 👤 SIGNUP
router.post("/signup", async (req, res) => {
  const { first_name, last_name, email, dob, password } = req.body;

  try {
    // Check if user already exists
    const [rows] = await db.query("SELECT * FROM users WHERE email = ?", [email]);
    if (rows.length > 0) {
      return res.status(400).json({ message: "Email already registered" });
    }

    // Hash password
    const { salt, hash } = await hashPassword(password);

    // Save to DB
    await db.query(
      "INSERT INTO users (first_name, last_name, email, dob, password_hash, salt) VALUES (?, ?, ?, ?, ?, ?)",
      [first_name, last_name, email, dob, hash, salt]
    );

    res.status(201).json({ message: "User registered successfully" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Something went wrong" });
  }
});

// 🔐 SIGNIN
router.post("/signin", async (req, res) => {
  const { email, password } = req.body;

  try {
    const [rows] = await db.query("SELECT * FROM users WHERE email = ?", [email]);

    if (rows.length === 0) {
      return res.status(400).json({ message: "Invalid email or password" });
    }

    const user = rows[0];
    const isValid = await verifyPassword(password, user.salt, user.password_hash);

    if (!isValid) {
      return res.status(400).json({ message: "Invalid email or password" });
    }

    // Generate JWT
    const token = jwt.sign(
      { id: user.id, email: user.email },
      process.env.JWT_SECRET,
      { expiresIn: "7d" }
    );

    res.json({ token });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Something went wrong" });
  }
});

// 🔄 REFRESH TOKEN
router.post("/refresh", async (req, res) => {
  const { token } = req.body;

  if (!token) {
    return res.status(401).json({ message: "Token is required" });
  }

  try {
    // Verify the token (even if expired, we can still get the payload)
    const decoded = jwt.verify(token, process.env.JWT_SECRET, { ignoreExpiration: true });
    
    // Check if user still exists
    const [rows] = await db.query("SELECT * FROM users WHERE id = ?", [decoded.id]);
    
    if (rows.length === 0) {
      return res.status(401).json({ message: "User not found" });
    }

    // Generate new token
    const newToken = jwt.sign(
      { id: decoded.id, email: decoded.email },
      process.env.JWT_SECRET,
      { expiresIn: "7d" }
    );

    res.json({ token: newToken });
  } catch (err) {
    console.error(err);
    res.status(401).json({ message: "Invalid token" });
  }
});

// 📧 CHECK EMAIL AVAILABILITY
router.get("/check-email", async (req, res) => {
  const { email } = req.query;

  if (!email) {
    return res.status(400).json({ message: "Email is required" });
  }

  try {
    // Check if email already exists
    const [rows] = await db.query("SELECT id FROM users WHERE email = ?", [email]);
    
    res.json({ 
      available: rows.length === 0,
      message: rows.length === 0 ? "Email is available" : "Email is already registered"
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Error checking email availability" });
  }
});

module.exports = router;
