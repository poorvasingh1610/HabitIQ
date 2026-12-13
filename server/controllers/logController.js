
import Log from "../models/Log.js";
import Habit from "../models/Habit.js";

// Local yyyy-MM-dd date key
const dateKey = (d) => {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
};

// GET /logs/today
export const getTodayLogs = async (req, res) => {
  try {
    const today = dateKey(new Date());

    const logs = await Log.find({
      user: req.user._id,
      completedDate: today,
    });

    res.status(200).json({ success: true, logs });
  } catch (error) {
    console.error("Failed to fetch today logs:", error);
    res.status(500).json({
      success: false,
      message: "Failed to retrieve logs",
    });
  }
};

// GET /logs/range?start=yyyy-MM-dd&end=yyyy-MM-dd
export const getLogsRange = async (req, res) => {
  try {
    const { start, end } = req.query;

    const validDate = /^\d{4}-\d{2}-\d{2}$/;

    if (!start || !end || !validDate.test(start) || !validDate.test(end)) {
      return res.status(400).json({
        success: false,
        message: "Valid start and end dates are required",
      });
    }

    if (start > end) {
      return res.status(400).json({
        success: false,
        message: "Start date cannot be after end date",
      });
    }

    const logs = await Log.find({
      user: req.user._id,
      completedDate: { $gte: start, $lte: end },
    }).lean();

    const formattedLogs = logs.map((log) => ({
      ...log,
      habitId: String(log.habit),
    }));

    res.status(200).json({
      success: true,
      logs: formattedLogs,
    });
  } catch (error) {
    console.error("Failed to fetch logs range:", error);
    res.status(500).json({
      success: false,
      message: "Failed to retrieve logs",
    });
  }
};

// POST /logs
export const postLog = async (req, res) => {
  try {
    const { habitId, date } = req.body;

    if (!habitId || !date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      return res.status(400).json({
        success: false,
        message: "Valid habitId and date are required",
      });
    }

    const habit = await Habit.findOne({
      _id: habitId,
      user: req.user._id,
    });

    if (!habit) {
      return res.status(404).json({
        success: false,
        message: "Habit not found",
      });
    }

    const existing = await Log.findOne({
      user: req.user._id,
      habit: habitId,
      completedDate: date,
    });

    if (existing) {
      return res.status(200).json({
        success: true,
        message: "Already completed",
        log: existing,
      });
    }

    const log = await Log.create({
      user: req.user._id,
      habit: habitId,
      completedDate: date,
    });

    res.status(201).json({
      success: true,
      message: "Habit completed",
      log,
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(200).json({
        success: true,
        message: "Already completed",
      });
    }

    console.error("Failed to post log:", error);
    res.status(500).json({
      success: false,
      message: "Failed to record completion",
    });
  }
};

// DELETE /logs
export const deleteLog = async (req, res) => {
  try {
    const { habitId, date } = req.body;

    if (!habitId || !date) {
      return res.status(400).json({
        success: false,
        message: "habitId and date are required",
      });
    }

    await Log.findOneAndDelete({
      user: req.user._id,
      habit: habitId,
      completedDate: date,
    });

    res.status(200).json({
      success: true,
      message: "Completion removed",
    });
  } catch (error) {
    console.error("Failed to delete log:", error);
    res.status(500).json({
      success: false,
      message: "Failed to remove completion",
    });
  }
};
