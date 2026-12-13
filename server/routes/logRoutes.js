
import express from "express";
import {
  getTodayLogs,
  getLogsRange,
  postLog,
  deleteLog,
} from "../controllers/logController.js";
import protect from "../middleware/authMiddleware.js";

const router = express.Router();

router.use(protect);

router.get("/today", getTodayLogs);
router.get("/range", getLogsRange);
router.post("/", postLog);
router.delete("/", deleteLog);

export default router;
