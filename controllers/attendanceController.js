const moment = require("moment");
const Attendance = require("../models/Attendance");
const User = require("../models/User");
const logger = require("../config/logger");


const getAllAttendance = async (req, res, next) => {
    try {
        const {
            page = 1,
            limit = 20,
            date,
            telegramId,
            status,
            startDate,
            endDate,
        } = req.query;

        const filter = {};

        if (date) filter.date = date;
        if (telegramId) filter.telegramId = telegramId;
        if (status) filter.status = status;
        if (startDate || endDate) {
            filter.date = {};
            if (startDate) filter.date.$gte = startDate;
            if (endDate) filter.date.$lte = endDate;
        }

        const skip = (parseInt(page) - 1) * parseInt(limit);

        const [records, total] = await Promise.all([
            Attendance.find(filter)
                .populate("userId", "name username department employeeId")
                .sort({ date: -1, markedAt: -1 })
                .skip(skip)
                .limit(parseInt(limit)),
            Attendance.countDocuments(filter),
        ]);

        res.status(200).json({
            success: true,
            total,
            page: parseInt(page),
            totalPages: Math.ceil(total / parseInt(limit)),
            data: records,
        });
    } catch (error) {
        next(error);
    }
};

const getTodayAttendance = async (req, res, next) => {
    try {
        const today = moment().format("YYYY-MM-DD");

        const records = await Attendance.find({ date: today })
            .populate("userId", "name username department employeeId")
            .sort({ markedAt: 1 });

        // Total registered users
        const totalUsers = await User.countDocuments({ isActive: true });

        res.status(200).json({
            success: true,
            date: today,
            totalUsers,
            presentCount: records.length,
            absentCount: Math.max(0, totalUsers - records.length),
            data: records,
        });
    } catch (error) {
        next(error);
    }
};


const getAttendanceSummary = async (req, res, next) => {
    try {
        const { month, telegramId } = req.query;

        const targetMonth = month || moment().format("YYYY-MM");
        const startDate = `${targetMonth}-01`;
        const endDate = moment(startDate).endOf("month").format("YYYY-MM-DD");

        const filter = {
            date: { $gte: startDate, $lte: endDate },
        };
        if (telegramId) filter.telegramId = telegramId;

        // Aggregate by status
        const summary = await Attendance.aggregate([
            { $match: filter },
            {
                $group: {
                    _id: "$status",
                    count: { $sum: 1 },
                },
            },
        ]);

        // Daily attendance count for the month (for charts)
        const dailyCounts = await Attendance.aggregate([
            { $match: filter },
            {
                $group: {
                    _id: "$date",
                    count: { $sum: 1 },
                },
            },
            { $sort: { _id: 1 } },
        ]);

        const stats = { present: 0, late: 0, "half-day": 0 };
        summary.forEach((s) => {
            stats[s._id] = s.count;
        });

        res.status(200).json({
            success: true,
            month: targetMonth,
            stats,
            totalMarked: Object.values(stats).reduce((a, b) => a + b, 0),
            dailyCounts,
        });
    } catch (error) {
        next(error);
    }
};

// ─── GET /api/attendance/user/:telegramId ──────────────────
/**
 * Get attendance history for a specific user
 */
const getUserAttendance = async (req, res, next) => {
    try {
        const { telegramId } = req.params;
        const { month, startDate, endDate, page = 1, limit = 30 } = req.query;

        const filter = { telegramId };

        if (month) {
            filter.date = {
                $gte: `${month}-01`,
                $lte: moment(`${month}-01`).endOf("month").format("YYYY-MM-DD"),
            };
        } else if (startDate || endDate) {
            filter.date = {};
            if (startDate) filter.date.$gte = startDate;
            if (endDate) filter.date.$lte = endDate;
        }

        const skip = (parseInt(page) - 1) * parseInt(limit);

        const user = await User.findOne({ telegramId });
        if (!user) {
            return res.status(404).json({
                success: false,
                message: "User not found.",
            });
        }

        const [records, total] = await Promise.all([
            Attendance.find(filter).sort({ date: -1 }).skip(skip).limit(parseInt(limit)),
            Attendance.countDocuments(filter),
        ]);

        // Stats
        const presentCount = records.filter((r) => r.status === "present").length;
        const lateCount = records.filter((r) => r.status === "late").length;

        res.status(200).json({
            success: true,
            user,
            total,
            page: parseInt(page),
            totalPages: Math.ceil(total / parseInt(limit)),
            stats: { present: presentCount, late: lateCount },
            data: records,
        });
    } catch (error) {
        next(error);
    }
};

// ─── POST /api/attendance/manual ───────────────────────────
/**
 * Admin: manually mark attendance for a user
 */
const manualMark = async (req, res, next) => {
    try {
        const { telegramId, date, status, notes } = req.body;

        const targetDate = date || moment().format("YYYY-MM-DD");

        const user = await User.findOne({ telegramId });
        if (!user) {
            return res.status(404).json({
                success: false,
                message: "User not found.",
            });
        }

        const existing = await Attendance.findOne({ telegramId, date: targetDate });
        if (existing) {
            return res.status(409).json({
                success: false,
                message: `Attendance already marked for ${targetDate}.`,
                data: existing,
            });
        }

        const record = await Attendance.create({
            telegramId,
            userId: user._id,
            date: targetDate,
            markedAt: new Date(),
            status: status || "present",
            notes: notes || null,
            source: "manual",
        });

        logger.info(
            `Manual attendance marked by admin for ${user.name} on ${targetDate}`
        );

        res.status(201).json({
            success: true,
            message: "Attendance marked manually.",
            data: record,
        });
    } catch (error) {
        next(error);
    }
};

// ─── PUT /api/attendance/:id ───────────────────────────────
/**
 * Admin: update an attendance record
 */
const updateAttendance = async (req, res, next) => {
    try {
        const { id } = req.params;
        const { status, notes, checkedOutAt } = req.body;

        const record = await Attendance.findByIdAndUpdate(
            id,
            { status, notes, checkedOutAt },
            { new: true, runValidators: true }
        );

        if (!record) {
            return res.status(404).json({
                success: false,
                message: "Attendance record not found.",
            });
        }

        res.status(200).json({
            success: true,
            message: "Attendance updated.",
            data: record,
        });
    } catch (error) {
        next(error);
    }
};

// ─── DELETE /api/attendance/:id ────────────────────────────
/**
 * Admin: delete an attendance record
 */
const deleteAttendance = async (req, res, next) => {
    try {
        const { id } = req.params;

        const record = await Attendance.findByIdAndDelete(id);
        if (!record) {
            return res.status(404).json({
                success: false,
                message: "Attendance record not found.",
            });
        }

        logger.info(`Attendance record deleted: ${id}`);

        res.status(200).json({
            success: true,
            message: "Attendance record deleted.",
        });
    } catch (error) {
        next(error);
    }
};

module.exports = {
    getAllAttendance,
    getTodayAttendance,
    getAttendanceSummary,
    getUserAttendance,
    manualMark,
    updateAttendance,
    deleteAttendance,
};
