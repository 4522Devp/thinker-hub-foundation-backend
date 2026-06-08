const mongoose = require("mongoose");

const attendanceSchema = new mongoose.Schema(
    {
        telegramId: {
            type: String,
            required: true,
            index: true,
        },
        userId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
        },
        date: {
            type: String, // "YYYY-MM-DD" format for easy querying
            required: true,
            index: true,
        },
        markedAt: {
            type: Date,
            required: true,
            default: Date.now,
        },
        // Optional: checkout time
        checkedOutAt: {
            type: Date,
            default: null,
        },
        // Status: present, absent, late, half-day
        status: {
            type: String,
            enum: ["present", "late", "half-day"],
            default: "present",
        },
        // Whether marked inside office (for future location feature)
        locationVerified: {
            type: Boolean,
            default: false,
        },
        // Notes from admin
        notes: {
            type: String,
            default: null,
        },
        // Source: bot or manual (admin entered)
        source: {
            type: String,
            enum: ["bot", "manual"],
            default: "bot",
        },
    },
    {
        timestamps: true,
    }
);

// Compound index: one attendance per user per day
attendanceSchema.index({ telegramId: 1, date: 1 }, { unique: true });

// Virtual: duration (if checked out)
attendanceSchema.virtual("duration").get(function () {
    if (!this.checkedOutAt) return null;
    const diff = this.checkedOutAt - this.markedAt;
    const hours = Math.floor(diff / 3600000);
    const minutes = Math.floor((diff % 3600000) / 60000);
    return `${hours}h ${minutes}m`;
});

module.exports = mongoose.model("Attendance", attendanceSchema);
