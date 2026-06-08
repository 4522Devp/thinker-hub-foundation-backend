require("dotenv").config();
const dns = require('dns');

dns.setServers([
    '1.1.1.1', // Cloudflare DNS
    '8.8.8.8'  // Google DNS
]);

const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const morgan = require("morgan");
const rateLimit = require("express-rate-limit");
const fs = require("fs");
const path = require("path");

const connectDB = require("./config/db");
const logger = require("./config/logger");
const initBotHandlers = require("./bot/botHandlers");
const { errorHandler, notFound } = require("./middleware/errorHandler");

// ─── Ensure logs directory exists ──────────────────────────
const logsDir = path.join(__dirname, "logs");
if (!fs.existsSync(logsDir)) {
    fs.mkdirSync(logsDir, { recursive: true });
}

// ─── Connect to MongoDB ─────────────────────────────────────
connectDB();

// ─── Express App ────────────────────────────────────────────
const app = express();

// ─── Security Middleware ────────────────────────────────────
app.use(helmet());

app.use(
    cors({
        origin: "*",
        methods: ["GET", "POST", "PUT", "DELETE", "PATCH"],
        allowedHeaders: ["Content-Type", "Authorization"],
    })
);

// ─── Rate Limiting ──────────────────────────────────────────
const apiLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 100,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
        success: false,
        message: "Too many requests. Please try again in 15 minutes.",
    },
});

app.use("/api", apiLimiter);

// ─── Request Logging ────────────────────────────────────────
app.use(
    morgan("combined", {
        stream: {
            write: (msg) => logger.http(msg.trim()),
        },
    })
);

// ─── Body Parsing ───────────────────────────────────────────
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true }));

// ─── Health Check ───────────────────────────────────────────
app.get("/health", (req, res) => {
    res.status(200).json({
        success: true,
        status: "ok",
        timestamp: new Date().toISOString(),
        uptime: process.uptime(),
        environment: process.env.NODE_ENV || "development",
    });
});

// ─── API Routes ─────────────────────────────────────────────
app.use("/api/auth", require("./routes/authRoutes"));
app.use("/api/attendance", require("./routes/attendanceRoutes"));
app.use("/api/admin", require("./routes/adminRoutes"));

// ─── API Info ───────────────────────────────────────────────
app.get("/", (req, res) => {
    res.status(200).json({
        success: true,
        message: "📋 Telegram Attendance Bot API",
        version: "1.0.0",
        endpoints: {
            health: "GET /health",
            auth: {
                register: "POST /api/auth/register",
                login: "POST /api/auth/login",
                profile: "GET /api/auth/me",
                changePassword: "PUT /api/auth/change-password",
            },
            attendance: {
                list: "GET /api/attendance",
                today: "GET /api/attendance/today",
                summary: "GET /api/attendance/summary",
                userHistory: "GET /api/attendance/user/:telegramId",
                manualMark: "POST /api/attendance/manual",
                update: "PUT /api/attendance/:id",
                delete: "DELETE /api/attendance/:id",
            },
            admin: {
                dashboard: "GET /api/admin/dashboard",
                users: "GET /api/admin/users",
                userDetail: "GET /api/admin/users/:telegramId",
                updateUser: "PUT /api/admin/users/:telegramId",
                deleteUser: "DELETE /api/admin/users/:telegramId",
                exportReport: "GET /api/admin/report/export",
                admins: "GET /api/admin/admins",
            },
        },
    });
});

// ─── Error Handlers ─────────────────────────────────────────
app.use(notFound);
app.use(errorHandler);

// ─── Start Server ───────────────────────────────────────────
const PORT = process.env.PORT || 5000;

const server = app.listen(PORT, () => {
    logger.info(`Server running on port ${PORT} [${process.env.NODE_ENV || "development"}]`);

    // Initialize Telegram Bot
    try {
        initBotHandlers();
    } catch (err) {
        logger.error(`❌ Failed to initialize bot: ${err.message}`);
    }
});

// ─── Graceful Shutdown ──────────────────────────────────────
const shutdown = (signal) => {
    logger.info(`\n${signal} received. Shutting down gracefully...`);
    server.close(() => {
        logger.info("✅ HTTP server closed.");
        process.exit(0);
    });
    // Force shutdown after 10s
    setTimeout(() => process.exit(1), 10000);
};

process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("SIGINT", () => shutdown("SIGINT"));

// ─── Unhandled Rejections ───────────────────────────────────
process.on("unhandledRejection", (reason, promise) => {
    logger.error(`Unhandled Rejection at: ${promise}\nReason: ${reason}`);
});

process.on("uncaughtException", (err) => {
    logger.error(`Uncaught Exception: ${err.message}`);
    process.exit(1);
});

module.exports = app;
