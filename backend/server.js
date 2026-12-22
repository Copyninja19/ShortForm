
require('dotenv').config();
const { connectDB } = require("./config/db");
const { connectRedis } = require("./config/redis");
const app = require('./app');

const PORT = process.env.PORT || 5000;

const startServer = async () => {
    try {
        await connectDB();
        await connectRedis();

        require("./workers/clickWorker");
        require("./workers/batchWorker");

        app.listen(PORT, () => {
            console.log(`Server running on port ${PORT}`);
        });

    } catch (err) {
        console.error("Server startup failed:", err.message);
        process.exit(1);
    }
};

startServer();
