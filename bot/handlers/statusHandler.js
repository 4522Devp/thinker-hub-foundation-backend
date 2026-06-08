const moment = require("moment");
const User = require("../../models/User");
const Attendance = require("../../models/Attendance");
const logger = require("../../config/logger");

/**
 * Handle "status" command - show today's attendance
 */
const handleStatus = async (bot, msg) => {
    const chatId = msg.chat.id;
    const from = msg.from;

    try {
        const today = moment().format("YYYY-MM-DD");

        const user = await User.findOne({ telegramId: String(from.id) });
        if (!user) {
            return bot.sendMessage(
                chatId,
                "⚠️ You are not registered yet.\n\nType `present` to mark your first attendance!",
                { parse_mode: "Markdown" }
            );
        }

        const attendance = await Attendance.findOne({
            telegramId: String(from.id),
            date: today,
        });

        if (!attendance) {
            return bot.sendMessage(
                chatId,
                `📋 *Today's Status*\n\n` +
                `📅 *Date:* ${moment().format("DD MMM YYYY")}\n` +
                `❌ *Status:* Not Marked\n\n` +
                `Type \`present\` to mark your attendance now!`,
                { parse_mode: "Markdown" }
            );
        }

        const markedTime = moment(attendance.markedAt).format("hh:mm A");
        const checkoutTime = attendance.checkedOutAt
            ? moment(attendance.checkedOutAt).format("hh:mm A")
            : "Not checked out";

        const statusEmoji =
            attendance.status === "present"
                ? "✅"
                : attendance.status === "late"
                ? "⏰"
                : "🌗";

        await bot.sendMessage(
            chatId,
            `📋 *Today's Status*\n\n` +
            `👤 *Name:* ${user.name}\n` +
            `📅 *Date:* ${moment().format("DD MMM YYYY")}\n` +
            `🕐 *Check-in:* ${markedTime}\n` +
            `🕐 *Check-out:* ${checkoutTime}\n` +
            `${statusEmoji} *Status:* ${attendance.status.charAt(0).toUpperCase() + attendance.status.slice(1)}`,
            { parse_mode: "Markdown" }
        );
    } catch (error) {
        logger.error(`Error in handleStatus: ${error.message}`);
        bot.sendMessage(chatId, "❌ Something went wrong. Please try again later.");
    }
};

module.exports = handleStatus;
