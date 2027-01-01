import { Router } from "express";
import { createPaymentController } from "./payment.controller.js";
import { scanPaymentController } from "./payment-scan.controller.js";

const router = Router();

router.post("/", createPaymentController);

router.get("/scan/:token", scanPaymentController);

export default router;