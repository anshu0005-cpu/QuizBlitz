
const crypto = require("crypto");

const Quiz = require("../models/Quiz");
const Session = require("../models/Session");
const Result = require("../models/Result");

// 1. Start Quiz Session - Teacher
const startSession = async (req, res) => {
  try {
    const { quizId } = req.body;

    if (!quizId) {
      return res.status(400).json({
        message: "Quiz ID is required"
      });
    }

    const quiz = await Quiz.findOne({
      _id: quizId,
      teacher: req.user.id
    });

    if (!quiz) {
      return res.status(404).json({
        message: "Quiz not found or access denied"
      });
    }

    let pin;
    let existingSession;

    do {
      pin = crypto.randomInt(100000, 1000000).toString();

      existingSession = await Session.findOne({ pin });
    } while (existingSession);

    const session = await Session.create({
      quiz: quiz._id,
      teacher: req.user.id,
      pin
    });

    res.status(201).json({
      message: "Quiz session started successfully",
      session
    });

  } catch (error) {
    res.status(500).json({
      message: error.message
    });
  }
};


// 2. Join Session - Student
const joinSession = async (req, res) => {
  try {
    const { pin } = req.body;

    if (!pin) {
      return res.status(400).json({
        message: "Session PIN is required"
      });
    }

    const session = await Session.findOne({ pin });

    if (!session) {
      return res.status(404).json({
        message: "Invalid session PIN"
      });
    }

    if (session.status !== "waiting") {
      return res.status(400).json({
        message: "Session is not accepting students"
      });
    }

    if (session.students.some(
      studentId => studentId.toString() === req.user.id
    )) {
      return res.status(200).json({
        message: "Already joined session",
        sessionId: session._id
      });
    }

    session.students.push(req.user.id);
    await session.save();

    res.status(200).json({
      message: "Joined session successfully",
      sessionId: session._id,
      pin: session.pin
    });

  } catch (error) {
    res.status(500).json({
      message: error.message
    });
  }
};


// 3. Next Question - Teacher
const nextQuestion = async (req, res) => {
  try {
    const { sessionId } = req.params;

    const session = await Session.findOne({
      _id: sessionId,
      teacher: req.user.id
    });

    if (!session) {
      return res.status(404).json({
        message: "Session not found"
      });
    }

    if (session.status === "completed") {
      return res.status(400).json({
        message: "Quiz is already completed"
      });
    }

    const quiz = await Quiz.findById(session.quiz);

    if (!quiz) {
      return res.status(404).json({
        message: "Quiz not found"
      });
    }

    const nextIndex = session.currentQuestionIndex + 1;

    // Check if all questions are completed
    if (nextIndex >= quiz.questions.length) {
      session.status = "completed";
      session.endedAt = new Date();

      await session.save();

      const io = req.app.get("io");

      if (io) {
        io.to(sessionId).emit("quizCompleted", {
          message: "Quiz completed successfully"
        });
      }

      return res.status(200).json({
        message: "Quiz completed successfully"
      });
    }

    session.currentQuestionIndex = nextIndex;
    session.status = "active";
    session.startedAt = session.startedAt || new Date();

    await session.save();

    const question = quiz.questions[nextIndex];

    const questionData = {
      questionText: question.questionText,
      options: question.options,
      topic: question.topic
    };

// Send question to all students using Socket.IO
const io = req.app.get("io");

console.log("Socket.IO instance:", !!io);
console.log("Sending question to room:", sessionId);

if (io) {
  io.to(sessionId).emit("newQuestion", {
    question: questionData,
    currentQuestion: nextIndex + 1,
    totalQuestions: quiz.questions.length
  });

  console.log("Question broadcast completed");
} else {
  console.log("Socket.IO instance not found");
}

return res.status(200).json({
  message: "Next question started",
  question: questionData,
  currentQuestion: nextIndex + 1,
  totalQuestions: quiz.questions.length
});

} catch (error) {
  res.status(500).json({
    message: error.message
  });
}
};
// 4. Submit Answer - Student
const submitAnswer = async (req, res) => {
  try {
    const { sessionId } = req.params;
    const { selectedAnswer } = req.body;

    if (typeof selectedAnswer !== "string" || !selectedAnswer.trim()) {
      return res.status(400).json({
        message: "Selected answer is required"
      });
    }

    const session = await Session.findById(sessionId);

    if (!session) {
      return res.status(404).json({
        message: "Session not found"
      });
    }

    if (session.status !== "active") {
      return res.status(400).json({
        message: "Quiz is not active"
      });
    }

    const isJoined = session.students.some(
      studentId => studentId.toString() === req.user.id
    );

    if (!isJoined) {
      return res.status(403).json({
        message: "You have not joined this session"
      });
    }

    const quiz = await Quiz.findById(session.quiz);

    if (!quiz) {
      return res.status(404).json({
        message: "Quiz not found"
      });
    }

    const question = quiz.questions[session.currentQuestionIndex];

    if (!question) {
      return res.status(404).json({
        message: "Question not found"
      });
    }

    let result = await Result.findOne({
      session: sessionId,
      student: req.user.id
    });

    if (!result) {
      result = new Result({
        session: sessionId,
        student: req.user.id,
        answers: [],
        totalScore: 0
      });
    }

    const alreadyAnswered = result.answers.some(
      answer => answer.question.toString() === question._id.toString()
    );

    if (alreadyAnswered) {
      return res.status(400).json({
        message: "You have already answered this question"
      });
    }

    const isCorrect =
      selectedAnswer.trim().toLowerCase() ===
      question.correctAnswer.trim().toLowerCase();

    const points = isCorrect ? 10 : 0;

    result.answers.push({
      question: question._id,
      selectedAnswer,
      isCorrect,
      points
    });

    result.totalScore += points;

    await result.save();

    res.status(200).json({
      message: "Answer submitted successfully",
      isCorrect,
      points,
      totalScore: result.totalScore
    });

  } catch (error) {
    res.status(500).json({
      message: error.message
    });
  }
};


// Export all functions
module.exports = {
  startSession,
  joinSession,
  nextQuestion,
  submitAnswer
};
