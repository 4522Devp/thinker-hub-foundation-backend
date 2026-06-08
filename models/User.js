const mongoose = require("mongoose");

const userSchema = new mongoose.Schema(
    {
        telegramId: {
            type: String,
            required: true,
            unique: true,
            index: true,
        },
        name: {
            type: String,
            required: true,
            trim: true,
        },
        username: {
            type: String,
            trim: true,
            default: null,
        },
        phone: {
            type: String,
            default: null,
        },
        isActive: {
            type: Boolean,
            default: true,
        },
        department: {
            type: String,
            trim: true,
            default: "General",
        },
        employeeId: {
            type: String,
            trim: true,
            default: null,
        },
        // Track when user first registered
        registeredAt: {
            type: Date,
            default: Date.now,
        },
        // Last time user interacted with bot
        lastSeen: {
            type: Date,
            default: Date.now,
        },
    },
    {
        timestamps: true,
    }
);

// Update lastSeen before saving
userSchema.pre("save", function (next) {
    this.lastSeen = new Date();
    next();
});

// Virtual: full display name
userSchema.virtual("displayName").get(function () {
    return this.username ? `@${this.username} (${this.name})` : this.name;
});

module.exports = mongoose.model("User", userSchema);
