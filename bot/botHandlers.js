const { getBot } = require("./telegramBot");
const handlePresent = require("./handlers/presentHandler");
const handleStatus = require("./handlers/statusHandler");
const handleReport = require("./handlers/reportHandler");
const handleHelp = require("./handlers/helpHandler");
const handleCheckout = require("./handlers/checkoutHandler");
const logger = require("../config/logger");

const initBotHandlers = () => {
    const bot = getBot();

    // ─── /start ─────────────────────────────────────────────
    bot.onText(/\/start/, (msg) => {
        logger.debug(`/start from ${msg.from.id}`);
        handleHelp(bot, msg);
    });

    // ─── /help ──────────────────────────────────────────────
    bot.onText(/\/help/, (msg) => {
        logger.debug(`/help from ${msg.from.id}`);
        handleHelp(bot, msg);
    });

    // ─── Message Router ─────────────────────────────────────
    bot.on("message", async (msg) => {
        if (!msg.text) return;

        const text = msg.text.trim().toLowerCase();

        // Skip commands handled by onText
        if (text.startsWith("/start") || text.startsWith("/help")) return;

        logger.debug(`Message from ${msg.from.id}: "${text}"`);

        switch (text) {
            case "present":
                await handlePresent(bot, msg);
                break;

            case "status":
                await handleStatus(bot, msg);
                break;

            case "report":
                await handleReport(bot, msg);
                break;

            case "checkout":
                await handleCheckout(bot, msg);
                break;

            default:
                // Unknown command — send help hint
                bot.sendMessage(
                    msg.chat.id,
                    `🤔 I didn't understand that.\n\nType \`/help\` to see available commands.`,
                    { parse_mode: "Markdown" }
                );
        }
    });

    logger.info("✅ Bot handlers registered successfully");
};

module.exports = initBotHandlers;
