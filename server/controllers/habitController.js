
import Habit from "../models/Habit.js";

// CREATE HABIT
export const createHabit = async (req, res) => {
  try {
    const { name, description, category, frequency, color } = req.body;

    if (!name || !name.trim()) {
      return res.status(400).json({
        success: false,
        message: "Habit name is required",
      });
    }

    const habit = await Habit.create({
      user: req.user._id,
      name,
      description,
      category,
      frequency,
      color,
    });

    return res.status(201).json({
      success: true,
      message: "Habit created successfully",
      habit,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message || "Failed to create habit",
    });
  }
};

// GET ALL HABITS OF LOGGED-IN USER
export const getHabits = async (req, res) => {
  try {
    const habits = await Habit.find({
      user: req.user._id,
      isArchived: false,
    }).sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: habits.length,
      habits,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to fetch habits",
    });
  }
};

// UPDATE HABIT
export const updateHabit = async (req, res) => {
  try {
    const habit = await Habit.findOne({
      _id: req.params.id,
      user: req.user._id,
    });

    if (!habit) {
      return res.status(404).json({
        success: false,
        message: "Habit not found",
      });
    }

    const allowedFields = [
      "name",
      "description",
      "category",
      "frequency",
      "color",
      "isArchived",
    ];

    allowedFields.forEach((field) => {
      if (req.body[field] !== undefined) {
        habit[field] = req.body[field];
      }
    });

    await habit.save();

    return res.status(200).json({
      success: true,
      message: "Habit updated successfully",
      habit,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message || "Failed to update habit",
    });
  }
};

// DELETE HABIT
export const deleteHabit = async (req, res) => {
  try {
    const habit = await Habit.findOneAndDelete({
      _id: req.params.id,
      user: req.user._id,
    });

    if (!habit) {
      return res.status(404).json({
        success: false,
        message: "Habit not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Habit deleted successfully",
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to delete habit",
    });
  }
};
