const jwt = require("jsonwebtoken");
const Admin = require("../models/Admin");
const logger = require("../config/logger");

/**
 * Verify JWT access token
 */
const protect = async (req, res, next) => {
    try {
        let token;

        if (
            req.headers.authorization &&
            req.headers.authorization.startsWith("Bearer")
        ) {
            token = req.headers.authorization.split(" ")[1];
        }

        if (!token) {
            return res.status(401).json({
                success: false,
                message: "Access denied. No token provided.",
            });
        }

        // Verify token
        const decoded = jwt.verify(token, process.env.JWT_SECRET);

        // Get admin from DB
        const admin = await Admin.findById(decoded.id);
        if (!admin || !admin.isActive) {
            return res.status(401).json({
                success: false,
                message: "Token is invalid or admin account is deactivated.",
            });
        }

        req.admin = admin;
        next();
    } catch (error) {
        logger.error(`Auth middleware error: ${error.message}`);

        if (error.name === "JsonWebTokenError") {
            return res.status(401).json({
                success: false,
                message: "Invalid token.",
            });
        }
        if (error.name === "TokenExpiredError") {
            return res.status(401).json({
                success: false,
                message: "Token has expired. Please login again.",
            });
        }

        res.status(500).json({ success: false, message: "Server error." });
    }
};

/**
 * Restrict to specific roles
 */
const restrictTo = (...roles) => {
    return (req, res, next) => {
        if (!roles.includes(req.admin.role)) {
            return res.status(403).json({
                success: false,
                message: `Access denied. Requires role: ${roles.join(" or ")}`,
            });
        }
        next();
    };
};

module.exports = { protect, restrictTo };
