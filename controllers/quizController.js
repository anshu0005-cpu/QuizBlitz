
const Quiz = require("../models/Quiz");

// CREATE QUIZ
const createQuiz = async (req, res) => {
  try {
    const { title, description, questions } = req.body;

    if (!title || !questions || questions.length === 0) {
      return res.status(400).json({
        message: "Title and questions are required"
      });
    }

    const quiz = await Quiz.create({
      title,
      description,
      questions,
      teacher: req.user.id
    });

    res.status(201).json({
      message: "Quiz created successfully",
      quiz
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// GET ALL QUIZZES
const getQuizzes = async (req, res) => {
  try {
    const filter =
      req.user.role === "admin"
        ? {}
        : { teacher: req.user.id };

    const quizzes = await Quiz.find(filter);

    res.status(200).json({ quizzes });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// GET SINGLE QUIZ
const getQuizById = async (req, res) => {
  try {
    const filter = { _id: req.params.id };

    if (req.user.role !== "admin") {
      filter.teacher = req.user.id;
    }

    const quiz = await Quiz.findOne(filter);

    if (!quiz) {
      return res.status(404).json({
        message: "Quiz not found"
      });
    }

    res.status(200).json({ quiz });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// UPDATE QUIZ
const updateQuiz = async (req, res) => {
  try {
    const filter = { _id: req.params.id };

    if (req.user.role !== "admin") {
      filter.teacher = req.user.id;
    }

    const quiz = await Quiz.findOneAndUpdate(
      filter,
      req.body,
      { new: true, runValidators: true }
    );

    if (!quiz) {
      return res.status(404).json({
        message: "Quiz not found"
      });
    }

    res.status(200).json({
      message: "Quiz updated successfully",
      quiz
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// DELETE QUIZ
const deleteQuiz = async (req, res) => {
  try {
    const filter = { _id: req.params.id };

    if (req.user.role !== "admin") {
      filter.teacher = req.user.id;
    }

    const quiz = await Quiz.findOneAndDelete(filter);

    if (!quiz) {
      return res.status(404).json({
        message: "Quiz not found"
      });
    }

    res.status(200).json({
      message: "Quiz deleted successfully"
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = {
  createQuiz,
  getQuizzes,
  getQuizById,
  updateQuiz,
  deleteQuiz
};
