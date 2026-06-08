/**
 * Handle /help and /start commands
 */
const handleHelp = async (bot, msg) => {
    const chatId = msg.chat.id;
    const from = msg.from;
    const name = from.first_name || "there";

    await bot.sendMessage(
        chatId,
        `👋 *Hey ${name}! Welcome to Attendance Bot*\n\n` +
        `I help you track your daily attendance easily.\n\n` +
        `━━━━━━━━━━━━━━━━━━━━\n` +
        `📌 *Available Commands:*\n\n` +
        `✅ \`present\` — Mark your attendance for today\n` +
        `📋 \`status\` — Check today's attendance status\n` +
        `📊 \`report\` — View your monthly report\n` +
        `🚪 \`checkout\` — Mark your check-out time\n` +
        `❓ \`/help\` — Show this help message\n\n` +
        `━━━━━━━━━━━━━━━━━━━━\n` +
        `⏰ *Office Hours:* 9:00 AM – 6:00 PM\n` +
        `📌 *Late threshold:* After 9:30 AM\n\n` +
        `_Type \`present\` to get started! 🚀_`,
        { parse_mode: "Markdown" }
    );
};

module.exports = handleHelp;
