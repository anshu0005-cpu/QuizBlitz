
const express = require("express");
const router = express.Router();

const authMiddleware = require("../middleware/authMiddleware");
const roleMiddleware = require("../middleware/roleMiddleware");

const {
  createQuiz,
  getQuizzes,
  getQuizById,
  updateQuiz,
  deleteQuiz
} = require("../controllers/quizController");

// Create quiz - Teacher/Admin
router.post(
  "/",
  authMiddleware,
  roleMiddleware("teacher", "admin"),
  createQuiz
);

// Get all quizzes
router.get("/", authMiddleware, getQuizzes);

// Get single quiz
router.get("/:id", authMiddleware, getQuizById);

// Update quiz - Teacher/Admin
router.put(
  "/:id",
  authMiddleware,
  roleMiddleware("teacher", "admin"),
  updateQuiz
);

// Delete quiz - Teacher/Admin
router.delete(
  "/:id",
  authMiddleware,
  roleMiddleware("teacher", "admin"),
  deleteQuiz
);

module.exports = router;
