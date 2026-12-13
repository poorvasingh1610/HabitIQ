
import express from "express";

import {
  createHabit,
  getHabits,
  updateHabit,
  deleteHabit,
} from "../controllers/habitController.js";

import protect from "../middleware/authMiddleware.js";

const router = express.Router();

// All routes below require authentication
router.use(protect);

router.post("/", createHabit);
router.get("/", getHabits);
router.put("/:id", updateHabit);
router.delete("/:id", deleteHabit);

export default router;
