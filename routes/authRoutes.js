const express = require("express");
const router = express.Router();
const { protect } = require("../middleware/authMiddleware");
const {
    register,
    login,
    getMe,
    changePassword,
} = require("../controllers/authController");

// ─── Public Routes ──────────────────────────────────────────
// POST /api/auth/register
router.post("/register", register);

// POST /api/auth/login
router.post("/login", login);

// ─── Protected Routes ───────────────────────────────────────
// GET /api/auth/me
router.get("/me", protect, getMe);

// PUT /api/auth/change-password
router.put("/change-password", protect, changePassword);

module.exports = router;
