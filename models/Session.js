
const mongoose = require("mongoose");

const sessionSchema = new mongoose.Schema(
  {
    quiz: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Quiz",
      required: true
    },

    teacher: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },

    pin: {
      type: String,
      required: true,
      unique: true
    },

    students: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User"
      }
    ],

    currentQuestionIndex: {
      type: Number,
      default: -1
    },

    status: {
      type: String,
      enum: ["waiting", "active", "completed"],
      default: "waiting"
    },

    startedAt: {
      type: Date
    },

    endedAt: {
      type: Date
    }
  },
  { timestamps: true }
);

const Session = mongoose.model("Session", sessionSchema);

module.exports = Session;
