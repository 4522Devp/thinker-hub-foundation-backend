const jwt = require("jsonwebtoken");
const Admin = require("../models/Admin");
const logger = require("../config/logger");

// ─── Helpers ────────────────────────────────────────────────

const generateAccessToken = (id) => {
    return jwt.sign({ id }, process.env.JWT_SECRET, {
        expiresIn: "7d",
    });
};

// ─── Controllers ────────────────────────────────────────────

/**
 * POST /api/auth/register
 * Register a new admin (requires ADMIN_REGISTRATION_KEY)
 */
const register = async (req, res, next) => {
    try {
        const { name, email, password, adminKey, role } = req.body;

        // Validate admin registration key
        if (adminKey !== process.env.ADMIN_REGISTRATION_KEY) {
            return res.status(403).json({
                success: false,
                message: "Invalid admin registration key.",
            });
        }

        // Check if email already exists
        const existing = await Admin.findOne({ email });
        if (existing) {
            return res.status(409).json({
                success: false,
                message: "An admin with this email already exists.",
            });
        }

        const admin = await Admin.create({
            name,
            email,
            password,
            role: role || "admin",
        });

        const token = generateAccessToken(admin._id);

        logger.info(`New admin registered: ${email} [${admin.role}]`);

        res.status(201).json({
            success: true,
            message: "Admin registered successfully.",
            token,
            admin,
        });
    } catch (error) {
        next(error);
    }
};

/**
 * POST /api/auth/login
 * Admin login
 */
const login = async (req, res, next) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({
                success: false,
                message: "Email and password are required.",
            });
        }

        // Get admin with password field
        const admin = await Admin.findOne({ email }).select("+password");
        if (!admin || !admin.isActive) {
            return res.status(401).json({
                success: false,
                message: "Invalid credentials.",
            });
        }

        const isMatch = await admin.comparePassword(password);
        if (!isMatch) {
            return res.status(401).json({
                success: false,
                message: "Invalid credentials.",
            });
        }

        // Update last login
        admin.lastLogin = new Date();
        await admin.save();

        const token = generateAccessToken(admin._id);

        logger.info(`Admin login: ${email}`);

        res.status(200).json({
            success: true,
            message: "Login successful.",
            token,
            admin,
        });
    } catch (error) {
        next(error);
    }
};


const getMe = async (req, res) => {
    res.status(200).json({
        success: true,
        admin: req.admin,
    });
};


const changePassword = async (req, res, next) => {
    try {
        const { currentPassword, newPassword } = req.body;

        const admin = await Admin.findById(req.admin._id).select("+password");

        const isMatch = await admin.comparePassword(currentPassword);
        if (!isMatch) {
            return res.status(401).json({
                success: false,
                message: "Current password is incorrect.",
            });
        }

        admin.password = newPassword;
        await admin.save();

        res.status(200).json({
            success: true,
            message: "Password changed successfully.",
        });
    } catch (error) {
        next(error);
    }
};

module.exports = { register, login, getMe, changePassword };
