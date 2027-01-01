import { Router } from "express";

import {
    approvePaymentController,
    rejectPaymentController
} from "./payment-processing.controller.js";

const router = Router();

router.post(
    "/:paymentId/approve",
    approvePaymentController
);

router.post(
    "/:paymentId/reject",
    rejectPaymentController
);

export default router;