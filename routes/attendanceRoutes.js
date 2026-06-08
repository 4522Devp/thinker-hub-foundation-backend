const express = require("express");
const router = express.Router();
const { protect } = require("../middleware/authMiddleware");
const {
    getAllAttendance,
    getTodayAttendance,
    getAttendanceSummary,
    getUserAttendance,
    manualMark,
    updateAttendance,
    deleteAttendance,
} = require("../controllers/attendanceController");

// All attendance routes require auth
router.use(protect);

// ─── GET /api/attendance ────────────────────────────────────
// Paginated, filterable list of all records
router.get("/", getAllAttendance);

// ─── GET /api/attendance/today ──────────────────────────────
// Today's attendance snapshot
router.get("/today", getTodayAttendance);

// ─── GET /api/attendance/summary ───────────────────────────
// Monthly summary stats + daily counts (for charts)
router.get("/summary", getAttendanceSummary);

// ─── GET /api/attendance/user/:telegramId ──────────────────
// Attendance history for specific user
router.get("/user/:telegramId", getUserAttendance);

// ─── POST /api/attendance/manual ───────────────────────────
// Admin manually marks attendance
router.post("/manual", manualMark);

// ─── PUT /api/attendance/:id ───────────────────────────────
// Update a specific attendance record
router.put("/:id", updateAttendance);

// ─── DELETE /api/attendance/:id ────────────────────────────
// Delete a specific attendance record
router.delete("/:id", deleteAttendance);

module.exports = router;
