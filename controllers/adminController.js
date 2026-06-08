const User = require("../models/User");
const Attendance = require("../models/Attendance");
const Admin = require("../models/Admin");
const moment = require("moment");
const logger = require("../config/logger");

// ─── GET /api/admin/dashboard ──────────────────────────────
/**
 * Dashboard overview stats
 */
const getDashboard = async (req, res, next) => {
    try {
        const today = moment().format("YYYY-MM-DD");
        const thisMonth = moment().format("YYYY-MM");
        const startOfMonth = `${thisMonth}-01`;
        const endOfMonth = moment().endOf("month").format("YYYY-MM-DD");

        const [
            totalUsers,
            activeUsers,
            todayCount,
            monthCount,
            lateCount,
            recentAttendance,
        ] = await Promise.all([
            User.countDocuments(),
            User.countDocuments({ isActive: true }),
            Attendance.countDocuments({ date: today }),
            Attendance.countDocuments({
                date: { $gte: startOfMonth, $lte: endOfMonth },
            }),
            Attendance.countDocuments({
                date: { $gte: startOfMonth, $lte: endOfMonth },
                status: "late",
            }),
            Attendance.find({ date: today })
                .populate("userId", "name username department")
                .sort({ markedAt: -1 })
                .limit(10),
        ]);

        // Absent today
        const absentToday = Math.max(0, activeUsers - todayCount);

        // Last 7 days attendance count for mini chart
        const last7Days = [];
        for (let i = 6; i >= 0; i--) {
            const d = moment().subtract(i, "days").format("YYYY-MM-DD");
            const count = await Attendance.countDocuments({ date: d });
            last7Days.push({ date: d, count });
        }

        res.status(200).json({
            success: true,
            data: {
                totalUsers,
                activeUsers,
                todayPresent: todayCount,
                todayAbsent: absentToday,
                monthTotal: monthCount,
                monthLate: lateCount,
                recentAttendance,
                last7Days,
            },
        });
    } catch (error) {
        next(error);
    }
};

// ─── GET /api/admin/users ──────────────────────────────────
/**
 * Get all users (paginated, searchable)
 */
const getAllUsers = async (req, res, next) => {
    try {
        const {
            page = 1,
            limit = 20,
            search,
            department,
            isActive,
        } = req.query;

        const filter = {};
        if (department) filter.department = department;
        if (isActive !== undefined) filter.isActive = isActive === "true";
        if (search) {
            filter.$or = [
                { name: { $regex: search, $options: "i" } },
                { username: { $regex: search, $options: "i" } },
                { telegramId: { $regex: search, $options: "i" } },
                { employeeId: { $regex: search, $options: "i" } },
            ];
        }

        const skip = (parseInt(page) - 1) * parseInt(limit);

        const [users, total] = await Promise.all([
            User.find(filter).sort({ createdAt: -1 }).skip(skip).limit(parseInt(limit)),
            User.countDocuments(filter),
        ]);

        res.status(200).json({
            success: true,
            total,
            page: parseInt(page),
            totalPages: Math.ceil(total / parseInt(limit)),
            data: users,
        });
    } catch (error) {
        next(error);
    }
};

// ─── GET /api/admin/users/:telegramId ──────────────────────

const getUserById = async (req, res, next) => {
    try {
        const { telegramId } = req.params;

        const user = await User.findOne({ telegramId });
        if (!user) {
            return res.status(404).json({ success: false, message: "User not found." });
        }

        // This month stats
        const thisMonth = moment().format("YYYY-MM");
        const startDate = `${thisMonth}-01`;
        const endDate = moment().format("YYYY-MM-DD");

        const records = await Attendance.find({
            telegramId,
            date: { $gte: startDate, $lte: endDate },
        }).sort({ date: -1 });

        const presentCount = records.filter((r) => r.status === "present").length;
        const lateCount = records.filter((r) => r.status === "late").length;
        const totalDays = moment().date();

        res.status(200).json({
            success: true,
            data: {
                user,
                thisMonthStats: {
                    present: presentCount,
                    late: lateCount,
                    absent: totalDays - records.length,
                    total: records.length,
                    percentage: Math.round((records.length / totalDays) * 100),
                },
                recentRecords: records.slice(0, 10),
            },
        });
    } catch (error) {
        next(error);
    }
};

const updateUser = async (req, res, next) => {
    try {
        const { telegramId } = req.params;
        const { department, employeeId, isActive, name } = req.body;

        const user = await User.findOneAndUpdate(
            { telegramId },
            { department, employeeId, isActive, name },
            { new: true, runValidators: true }
        );

        if (!user) {
            return res.status(404).json({ success: false, message: "User not found." });
        }

        logger.info(`User updated by admin: ${telegramId}`);

        res.status(200).json({
            success: true,
            message: "User updated.",
            data: user,
        });
    } catch (error) {
        next(error);
    }
};

// ─── DELETE /api/admin/users/:telegramId ───────────────────
/**
 * Deactivate or fully delete a user
 */
const deleteUser = async (req, res, next) => {
    try {
        const { telegramId } = req.params;
        const { permanent } = req.query;

        const user = await User.findOne({ telegramId });
        if (!user) {
            return res.status(404).json({ success: false, message: "User not found." });
        }

        if (permanent === "true") {
            // Hard delete user and all records
            await Promise.all([
                User.deleteOne({ telegramId }),
                Attendance.deleteMany({ telegramId }),
            ]);
            logger.warn(`User permanently deleted: ${telegramId}`);
            return res.status(200).json({
                success: true,
                message: "User and all attendance records permanently deleted.",
            });
        }

        // Soft delete (deactivate)
        user.isActive = false;
        await user.save();

        res.status(200).json({
            success: true,
            message: "User deactivated.",
        });
    } catch (error) {
        next(error);
    }
};

// ─── GET /api/admin/admins ─────────────────────────────────
/**
 * Get all admin accounts (superadmin only)
 */
const getAllAdmins = async (req, res, next) => {
    try {
        const admins = await Admin.find().sort({ createdAt: -1 });
        res.status(200).json({ success: true, data: admins });
    } catch (error) {
        next(error);
    }
};

// ─── PUT /api/admin/admins/:id ─────────────────────────────
/**
 * Update admin role/status (superadmin only)
 */
const updateAdmin = async (req, res, next) => {
    try {
        const { id } = req.params;
        const { role, isActive } = req.body;

        const admin = await Admin.findByIdAndUpdate(
            id,
            { role, isActive },
            { new: true }
        );

        if (!admin) {
            return res.status(404).json({ success: false, message: "Admin not found." });
        }

        res.status(200).json({ success: true, message: "Admin updated.", data: admin });
    } catch (error) {
        next(error);
    }
};

// ─── GET /api/admin/report/export ──────────────────────────
/**
 * Export monthly report as JSON (frontend can convert to CSV/Excel)
 */
const exportReport = async (req, res, next) => {
    try {
        const { month, department } = req.query;
        const targetMonth = month || moment().format("YYYY-MM");
        const startDate = `${targetMonth}-01`;
        const endDate = moment(startDate).endOf("month").format("YYYY-MM-DD");

        // Get all active users in the department (if specified)
        const userFilter = { isActive: true };
        if (department) userFilter.department = department;
        const users = await User.find(userFilter);

        const totalDaysInMonth = moment(startDate).daysInMonth();

        const report = await Promise.all(
            users.map(async (user) => {
                const records = await Attendance.find({
                    telegramId: user.telegramId,
                    date: { $gte: startDate, $lte: endDate },
                });

                const present = records.filter((r) => r.status === "present").length;
                const late = records.filter((r) => r.status === "late").length;
                const total = records.length;
                const absent = totalDaysInMonth - total;

                return {
                    name: user.name,
                    username: user.username,
                    telegramId: user.telegramId,
                    employeeId: user.employeeId,
                    department: user.department,
                    present,
                    late,
                    absent,
                    total,
                    percentage: Math.round((total / totalDaysInMonth) * 100),
                };
            })
        );

        res.status(200).json({
            success: true,
            month: targetMonth,
            department: department || "All",
            totalDays: totalDaysInMonth,
            totalEmployees: users.length,
            data: report,
        });
    } catch (error) {
        next(error);
    }
};

module.exports = {
    getDashboard,
    getAllUsers,
    getUserById,
    updateUser,
    deleteUser,
    getAllAdmins,
    updateAdmin,
    exportReport,
};
