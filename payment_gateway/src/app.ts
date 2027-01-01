import express, {
    type NextFunction,
    type Request,
    type Response
} from "express";

import { checkDatabaseConnection } from "./database/pool.js";
import paymentProcessingRoutes from "./modules/payments/payment-processing.routes.js";

import paymentRoutes from "./modules/payments/payment.routes.js";

export const app = express();

app.disable("x-powered-by");

app.use(express.json({ limit: "100kb" }));

// Basic health check
app.get("/health", async (_req, res) => {
    try {
        const databaseConnected = await checkDatabaseConnection();

        return res.status(200).json({
            success: true,
            service: "feasto-payment-gateway",
            status: "healthy",
            database: "connected",
            timestamp: new Date().toISOString()
        });
    } catch {
        return res.status(503).json({
            success: false,
            service: "feasto-payment-gateway",
            status: "unhealthy",
            database: "disconnected",
            timestamp: new Date().toISOString()
        });
    }
});

// Unknown routes
app.use((_req, res) => {
    res.status(404).json({
        success: false,
        message: "Route not found"
    });
});

app.use("/api/v1/payment-intents", paymentRoutes);
app.use("/api/v1/payments", paymentProcessingRoutes);

// Centralized error handler
app.use(
    (
        error: Error,
        _req: Request,
        res: Response,
        _next: NextFunction
    ) => {
        console.error(error);

        res.status(500).json({
            success: false,
            message: "Internal server error"
        });
    }
);
