const moment = require("moment");
const User = require("../../models/User");
const Attendance = require("../../models/Attendance");
const logger = require("../../config/logger");

/**
 * Upsert user from Telegram message context
 */
const getOrCreateUser = async (from) => {
    let user = await User.findOne({ telegramId: String(from.id) });

    if (!user) {
        user = await User.create({
            telegramId: String(from.id),
            name: `${from.first_name}${from.last_name ? " " + from.last_name : ""}`,
            username: from.username || null,
        });
        logger.info(`New user registered: ${user.name} (${user.telegramId})`);
    } else {
        // Update last seen and name (in case user changed it)
        user.lastSeen = new Date();
        user.name = `${from.first_name}${from.last_name ? " " + from.last_name : ""}`;
        user.username = from.username || user.username;
        await user.save();
    }

    return user;
};

/**
 * Handle "present" command - mark attendance
 */
const handlePresent = async (bot, msg) => {
    const chatId = msg.chat.id;
    const from = msg.from;

    try {
        const user = await getOrCreateUser(from);
        const today = moment().format("YYYY-MM-DD");
        const nowFormatted = moment().format("hh:mm A");

        // Check if already marked
        const existing = await Attendance.findOne({
            telegramId: String(from.id),
            date: today,
        });

        if (existing) {
            const markedTime = moment(existing.markedAt).format("hh:mm A");
            return bot.sendMessage(
                chatId,
                `❌ *Attendance Already Marked*\n\n` +
                `You already marked attendance today at *${markedTime}*.\n\n` +
                `Type /status to see your today's record.`,
                { parse_mode: "Markdown" }
            );
        }

        // Determine if late (configurable - 9:30 AM default)
        const cutoffHour = 9;
        const cutoffMinute = 30;
        const now = moment();
        const isLate =
            now.hour() > cutoffHour ||
            (now.hour() === cutoffHour && now.minute() > cutoffMinute);

        const status = isLate ? "late" : "present";

        // Create attendance record
        const attendance = await Attendance.create({
            telegramId: String(from.id),
            userId: user._id,
            date: today,
            markedAt: new Date(),
            status,
        });

        const statusEmoji = isLate ? "⏰" : "✅";
        const statusText = isLate ? "Late Present" : "Present";

        await bot.sendMessage(
            chatId,
            `${statusEmoji} *Attendance Marked!*\n\n` +
            `👤 *Name:* ${user.name}\n` +
            `📅 *Date:* ${moment().format("DD MMM YYYY")}\n` +
            `🕐 *Time:* ${nowFormatted}\n` +
            `📌 *Status:* ${statusText}\n\n` +
            `_Have a great day! 🌟_`,
            { parse_mode: "Markdown" }
        );

        logger.info(
            `Attendance marked: ${user.name} (${user.telegramId}) on ${today} at ${nowFormatted} [${status}]`
        );
    } catch (error) {
        logger.error(`Error in handlePresent: ${error.message}`);
        bot.sendMessage(
            chatId,
            "❌ Something went wrong. Please try again later."
        );
    }
};

module.exports = handlePresent;
