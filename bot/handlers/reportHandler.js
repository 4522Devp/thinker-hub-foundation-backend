const moment = require("moment");
const User = require("../../models/User");
const Attendance = require("../../models/Attendance");
const logger = require("../../config/logger");

/**
 * Handle "report" command - monthly attendance summary
 */
const handleReport = async (bot, msg) => {
    const chatId = msg.chat.id;
    const from = msg.from;

    try {
        const user = await User.findOne({ telegramId: String(from.id) });
        if (!user) {
            return bot.sendMessage(
                chatId,
                "⚠️ You are not registered yet.\n\nType `present` to mark your first attendance!",
                { parse_mode: "Markdown" }
            );
        }

        // Current month stats
        const startOfMonth = moment().startOf("month").format("YYYY-MM-DD");
        const today = moment().format("YYYY-MM-DD");
        const totalWorkingDays = moment().date(); // Days passed in current month

        const records = await Attendance.find({
            telegramId: String(from.id),
            date: { $gte: startOfMonth, $lte: today },
        }).sort({ date: 1 });

        const presentCount = records.filter((r) => r.status === "present").length;
        const lateCount = records.filter((r) => r.status === "late").length;
        const totalPresent = records.length;
        const absentCount = totalWorkingDays - totalPresent;
        const attendancePercent = totalWorkingDays > 0
            ? Math.round((totalPresent / totalWorkingDays) * 100)
            : 0;

        // Build last 7 days summary
        const last7 = [];
        for (let i = 6; i >= 0; i--) {
            const d = moment().subtract(i, "days");
            const dateStr = d.format("YYYY-MM-DD");
            const dayName = d.format("ddd");
            const record = records.find((r) => r.date === dateStr);
            if (record) {
                const emoji = record.status === "present" ? "✅" : "⏰";
                last7.push(`${dayName}: ${emoji}`);
            } else {
                last7.push(`${dayName}: ❌`);
            }
        }

        const percentBar = getProgressBar(attendancePercent);

        await bot.sendMessage(
            chatId,
            `📊 *Monthly Report - ${moment().format("MMMM YYYY")}*\n\n` +
            `👤 *Name:* ${user.name}\n\n` +
            `━━━━━━━━━━━━━━━━━━━━\n` +
            `✅ *Present:* ${presentCount} days\n` +
            `⏰ *Late:* ${lateCount} days\n` +
            `❌ *Absent:* ${absentCount} days\n` +
            `📅 *Total Marked:* ${totalPresent}/${totalWorkingDays}\n\n` +
            `📈 *Attendance Rate:*\n${percentBar} ${attendancePercent}%\n\n` +
            `━━━━━━━━━━━━━━━━━━━━\n` +
            `📆 *Last 7 Days:*\n${last7.join("  |  ")}`,
            { parse_mode: "Markdown" }
        );
    } catch (error) {
        logger.error(`Error in handleReport: ${error.message}`);
        bot.sendMessage(chatId, "❌ Something went wrong. Please try again later.");
    }
};

/**
 * Generate ASCII progress bar
 */
const getProgressBar = (percent) => {
    const filled = Math.round(percent / 10);
    const empty = 10 - filled;
    return "█".repeat(filled) + "░".repeat(empty);
};

module.exports = handleReport;
