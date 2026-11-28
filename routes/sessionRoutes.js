
const express = require("express");
const router = express.Router();

const authMiddleware = require("../middleware/authMiddleware");
const roleMiddleware = require("../middleware/roleMiddleware");

const {
  startSession,
  joinSession,
  nextQuestion,
  submitAnswer
} = require("../controllers/sessionController");

// Start Quiz Session - Teacher/Admin
router.post(
  "/start",
  authMiddleware,
  roleMiddleware("teacher", "admin"),
  startSession
);

// Join Session - Student
router.post(
  "/join",
  authMiddleware,
  roleMiddleware("student"),
  joinSession
);
// Student - Submit Answer
router.post(
  "/:sessionId/answer",
  authMiddleware,
  roleMiddleware("student"),
  submitAnswer
);
// Teacher - Next Question
router.post(
  "/:sessionId/next",
  authMiddleware,
  roleMiddleware("teacher", "admin"),
  nextQuestion
);

module.exports = router;
