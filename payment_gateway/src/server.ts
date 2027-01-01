import { app } from "./app.js";
import { env } from "./config/env.js";
import { pool } from "./database/pool.js";

const server = app.listen(env.PORT, () => {
    console.log("------------------------------------");
    console.log("Feasto Pay Gateway");
    console.log(`Environment: ${env.NODE_ENV}`);
    console.log(`Port: ${env.PORT}`);
    console.log(`URL: http://localhost:${env.PORT}`);
    console.log("------------------------------------");
});

async function shutdown(signal: string) {
    console.log(`\n${signal} received. Shutting down...`);

    server.close(async () => {
        try {
            await pool.end();
            console.log("PostgreSQL pool closed.");
            process.exit(0);
        } catch (error) {
            console.error("Shutdown error:", error);
            process.exit(1);
        }
    });
}

process.on("SIGINT", () => void shutdown("SIGINT"));
process.on("SIGTERM", () => void shutdown("SIGTERM"));
