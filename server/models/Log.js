import mongoose from "mongoose";

const logSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    habit: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Habit",
      required: true,
    },
    completedDate: {
      type: String,
      required: true,
    },
  },
  { timestamps: true }
);

// Compound index to prevent duplicate completions for same user/habit/date
logSchema.index({ user: 1, habit: 1, completedDate: 1 }, { unique: true });

const Log = mongoose.model("Log", logSchema);

export default Log;