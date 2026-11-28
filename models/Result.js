
const mongoose = require("mongoose");

const answerSchema = new mongoose.Schema({
  question: {
    type: mongoose.Schema.Types.ObjectId,
    required: true
  },

  selectedAnswer: {
    type: String
  },

  isCorrect: {
    type: Boolean,
    default: false
  },

  points: {
    type: Number,
    default: 0
  }
});

const resultSchema = new mongoose.Schema(
  {
    session: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Session",
      required: true
    },

    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },

    answers: [answerSchema],

    totalScore: {
      type: Number,
      default: 0
    }
  },
  { timestamps: true }
);

const Result = mongoose.model("Result", resultSchema);

module.exports = Result;
