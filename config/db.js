const mongoose = require("mongoose");
const logger = require("./logger");

const connectDB = async () => {
    try {
        const conn = await mongoose.connect(process.env.MONGO_URI);

        logger.info(`✅ MongoDB Connected: ${conn.connection.host}`);
    } catch (error) {
        logger.error(`❌ MongoDB Connection Error: ${error.message}`);
        process.exit(1);
    }
};

// Handle connection events
mongoose.connection.on("disconnected", () => {
    logger.warn("⚠️  MongoDB Disconnected. Attempting to reconnect...");
});

mongoose.connection.on("reconnected", () => {
    logger.info("✅ MongoDB Reconnected");
});

module.exports = connectDB;
