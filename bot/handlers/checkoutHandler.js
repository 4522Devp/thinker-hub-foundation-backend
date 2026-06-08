const moment = require("moment");
const User = require("../../models/User");
const Attendance = require("../../models/Attendance");
const logger = require("../../config/logger");

/**
 * Handle "checkout" command
 */
const handleCheckout = async (bot, msg) => {
    const chatId = msg.chat.id;
    const from = msg.from;

    try {
        const today = moment().format("YYYY-MM-DD");
        const nowFormatted = moment().format("hh:mm A");

        const user = await User.findOne({ telegramId: String(from.id) });
        if (!user) {
            return bot.sendMessage(
                chatId,
                "⚠️ You haven't marked attendance today yet.\n\nType `present` first!",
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
                "⚠️ You haven't marked attendance today yet.\n\nType `present` first!",
                { parse_mode: "Markdown" }
            );
        }

        if (attendance.checkedOutAt) {
            const checkoutTime = moment(attendance.checkedOutAt).format("hh:mm A");
            return bot.sendMessage(
                chatId,
                `❌ *Already Checked Out*\n\nYou checked out at *${checkoutTime}* today.`,
                { parse_mode: "Markdown" }
            );
        }

        // Mark checkout
        attendance.checkedOutAt = new Date();
        await attendance.save();

        // Calculate duration
        const duration = attendance.duration;
        const checkInTime = moment(attendance.markedAt).format("hh:mm A");

        await bot.sendMessage(
            chatId,
            `🚪 *Checked Out Successfully!*\n\n` +
            `👤 *Name:* ${user.name}\n` +
            `📅 *Date:* ${moment().format("DD MMM YYYY")}\n` +
            `🕐 *Check-in:* ${checkInTime}\n` +
            `🕕 *Check-out:* ${nowFormatted}\n` +
            `⏱️ *Duration:* ${duration || "N/A"}\n\n` +
            `_See you tomorrow! 👋_`,
            { parse_mode: "Markdown" }
        );

        logger.info(`Checkout: ${user.name} (${user.telegramId}) at ${nowFormatted}`);
    } catch (error) {
        logger.error(`Error in handleCheckout: ${error.message}`);
        bot.sendMessage(chatId, "❌ Something went wrong. Please try again later.");
    }
};

module.exports = handleCheckout;
