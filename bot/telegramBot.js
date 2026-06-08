const TelegramBot = require("node-telegram-bot-api");
const logger = require("../config/logger");

let bot = null;

const getBot = () => {
    if (!bot) {
        const token = process.env.BOT_TOKEN;

        if (!token) {
            logger.error("❌ BOT_TOKEN is not set in environment variables!");
            process.exit(1);
        }

        bot = new TelegramBot(token, {
            polling: {
                interval: 300,
                autoStart: true,
                params: {
                    timeout: 10,
                },
            },
        });

        // Log polling errors
        bot.on("polling_error", (error) => {
            logger.error(`Polling Error: ${error.message}`);
        });

        // Log webhook errors
        bot.on("webhook_error", (error) => {
            logger.error(`Webhook Error: ${error.message}`);
        });

        logger.info("🤖 Telegram Bot initialized and polling...");
    }

    return bot;
};

module.exports = { getBot };
