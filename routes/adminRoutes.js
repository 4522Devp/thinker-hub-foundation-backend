const express = require("express");
const router = express.Router();
const { protect, restrictTo } = require("../middleware/authMiddleware");
const {
    getDashboard,
    getAllUsers,
    getUserById,
    updateUser,
    deleteUser,
    getAllAdmins,
    updateAdmin,
    exportReport,
} = require("../controllers/adminController");

// All admin routes require authentication
router.use(protect);

// ─── Dashboard ──────────────────────────────────────────────
// GET /api/admin/dashboard
router.get("/dashboard", getDashboard);

// ─── Report Export ──────────────────────────────────────────
// GET /api/admin/report/export?month=YYYY-MM&department=xxx
router.get("/report/export", exportReport);

// ─── Users ──────────────────────────────────────────────────
// GET /api/admin/users
router.get("/users", getAllUsers);

// GET /api/admin/users/:telegramId
router.get("/users/:telegramId", getUserById);

// PUT /api/admin/users/:telegramId
router.put("/users/:telegramId", updateUser);

// DELETE /api/admin/users/:telegramId
router.delete("/users/:telegramId", restrictTo("superadmin"), deleteUser);

// ─── Admin Management (superadmin only) ────────────────────
// GET /api/admin/admins
router.get("/admins", restrictTo("superadmin"), getAllAdmins);

// PUT /api/admin/admins/:id
router.put("/admins/:id", restrictTo("superadmin"), updateAdmin);

module.exports = router;
