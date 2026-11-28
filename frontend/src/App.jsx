
import { useEffect, useState } from "react";
import socket from "./socket";
import "./App.css";

const API = `${import.meta.env.VITE_API_URL || "http://127.0.0.1:5001"}/api`;

function App() {
  const [page, setPage] = useState("home");
  const [authMode, setAuthMode] = useState("login");

  const [user, setUser] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("user")) || null;
    } catch {
      return null;
    }
  });

  // AUTH STATES
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState("student");
  const [authMessage, setAuthMessage] = useState("");

  const [resetEmail, setResetEmail] = useState("");
const [newPassword, setNewPassword] = useState("");
const [resetMessage, setResetMessage] = useState("");
const [resetToken, setResetToken] = useState("");

  // QUIZ STATES
  const [quizTitle, setQuizTitle] = useState("");
  const [quizDescription, setQuizDescription] = useState("");
  const [questions, setQuestions] = useState([]);

  const [questionText, setQuestionText] = useState("");
  const [option1, setOption1] = useState("");
  const [option2, setOption2] = useState("");
  const [option3, setOption3] = useState("");
  const [option4, setOption4] = useState("");
  const [correctAnswer, setCorrectAnswer] = useState("");
  const [topic, setTopic] = useState("");

  const [quizMessage, setQuizMessage] = useState("");
  const [createdQuiz, setCreatedQuiz] = useState(null);
  const [quizPin, setQuizPin] = useState("");

  // STUDENT STATES
  const [pin, setPin] = useState("");
  const [joinMessage, setJoinMessage] = useState("");
  const [joinedSession, setJoinedSession] = useState(null);

  // SOCKET STATE
  const [socketStatus, setSocketStatus] = useState("Disconnected");

  const token = localStorage.getItem("accessToken");

  // SOCKET CONNECTION
  useEffect(() => {
    const handleConnect = () => {
      setSocketStatus("Connected");
    };

    const handleDisconnect = () => {
      setSocketStatus("Disconnected");
    };

    socket.on("connect", handleConnect);
    socket.on("disconnect", handleDisconnect);

    if (socket.connected) {
      setSocketStatus("Connected");
    }

    return () => {
      socket.off("connect", handleConnect);
      socket.off("disconnect", handleDisconnect);
    };
  }, []);

  // API HELPER
  const apiRequest = async (url, options = {}) => {
    const response = await fetch(`${API}${url}`, {
      ...options,
      headers: {
        "Content-Type": "application/json",
        ...(token
          ? { Authorization: `Bearer ${token}` }
          : {}),
        ...options.headers
      }
    });

    const data = await response.json();

    return { response, data };
  };


  // FORGOT PASSWORD
  const handleForgotPassword = async (e) => {
    e.preventDefault();
    setResetMessage("");

    try {
      const response = await fetch(`${API}/auth/forgot-password`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: resetEmail })
      });

      const data = await response.json();
      setResetMessage(data.message || "Request completed.");
    } catch (error) {
      setResetMessage("Cannot connect to server");
    }
  };

  // RESET PASSWORD
  const handleResetPassword = async (e) => {
    e.preventDefault();
    setResetMessage("");

    try {
      const response = await fetch(
        `${API}/auth/reset-password/${resetToken}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ password: newPassword })
        }
      );

      const data = await response.json();
      setResetMessage(data.message || "Password reset completed.");

      if (response.ok) {
        setNewPassword("");
        setTimeout(() => {
          setPage("auth");
          setAuthMode("login");
          setResetMessage("");
        }, 2000);
      }
    } catch (error) {
      setResetMessage("Cannot connect to server");
    }
  };

  // REGISTER
  const handleRegister = async (e) => {
    e.preventDefault();
    setAuthMessage("");

    try {
      const { response, data } = await apiRequest(
        "/auth/register",
        {
          method: "POST",
          body: JSON.stringify({
            name,
            email,
            password,
            role
          })
        }
      );

      if (!response.ok) {
        setAuthMessage(data.message || "Registration failed");
        return;
      }

      setAuthMessage("Registration successful! Please login.");

      setAuthMode("login");
      setPassword("");

    } catch (error) {
      setAuthMessage("Cannot connect to server");
    }
  };

  // LOGIN
  const handleLogin = async (e) => {
    e.preventDefault();
    setAuthMessage("");

    try {
      const { response, data } = await apiRequest(
        "/auth/login",
        {
          method: "POST",
          body: JSON.stringify({
            email,
            password
          })
        }
      );

      if (!response.ok) {
        setAuthMessage(data.message || "Login failed");
        return;
      }

      localStorage.setItem("accessToken", data.accessToken);
      localStorage.setItem("refreshToken", data.refreshToken);
      localStorage.setItem("user", JSON.stringify(data.user));

      setUser(data.user);
      setPage("dashboard");
      setAuthMessage("");

    } catch (error) {
      setAuthMessage("Cannot connect to server");
    }
  };

  // LOGOUT
  const logout = () => {
    socket.disconnect();

    localStorage.removeItem("accessToken");
    localStorage.removeItem("refreshToken");
    localStorage.removeItem("user");

    setUser(null);
    setPage("home");
    setAuthMode("login");

    setCreatedQuiz(null);
    setQuestions([]);
    setQuizPin("");
    setJoinedSession(null);

    socket.connect();
  };

  // ADD QUESTION
  const addQuestion = () => {
    if (
      !questionText.trim() ||
      !option1.trim() ||
      !option2.trim() ||
      !option3.trim() ||
      !option4.trim() ||
      !correctAnswer.trim() ||
      !topic.trim()
    ) {
      setQuizMessage("Please fill all question fields");
      return;
    }

    const options = [
      option1,
      option2,
      option3,
      option4
    ];

    if (!options.includes(correctAnswer.trim())) {
      setQuizMessage("Correct answer must match one of the options");
      return;
    }

    const newQuestion = {
      questionText,
      options,
      correctAnswer: correctAnswer.trim(),
      topic
    };

    setQuestions((previous) => [...previous, newQuestion]);

    setQuestionText("");
    setOption1("");
    setOption2("");
    setOption3("");
    setOption4("");
    setCorrectAnswer("");
    setTopic("");

    setQuizMessage("Question added successfully!");
  };

  // REMOVE QUESTION
  const removeQuestion = (index) => {
    setQuestions((previous) =>
      previous.filter((_, i) => i !== index)
    );
  };

  // CREATE QUIZ
  const handleCreateQuiz = async (e) => {
    e.preventDefault();
    setQuizMessage("");

    if (questions.length === 0) {
      setQuizMessage("Please add at least one question");
      return;
    }

    try {
      const { response, data } = await apiRequest(
        "/quizzes",
        {
          method: "POST",
          body: JSON.stringify({
            title: quizTitle,
            description: quizDescription,
            questions
          })
        }
      );

      if (!response.ok) {
        setQuizMessage(data.message || "Quiz creation failed");
        return;
      }

      setCreatedQuiz(data.quiz);
      setQuizMessage("Quiz created successfully!");

      setQuizTitle("");
      setQuizDescription("");
      setQuestions([]);

    } catch (error) {
      setQuizMessage("Cannot connect to server");
    }
  };

  // START QUIZ SESSION - TEACHER
  const startQuiz = async () => {
    if (!createdQuiz?._id) {
      setQuizMessage("Create a quiz first");
      return;
    }

    try {
      const { response, data } = await apiRequest(
        "/sessions/start",
        {
          method: "POST",
          body: JSON.stringify({
            quizId: createdQuiz._id
          })
        }
      );

      if (!response.ok) {
        setQuizMessage(data.message || "Could not start quiz");
        return;
      }

      setQuizPin(data.session.pin);
      setQuizMessage("Quiz session started successfully!");

    } catch (error) {
      setQuizMessage("Cannot connect to server");
    }
  };

  // JOIN QUIZ - STUDENT
  const joinQuiz = async (e) => {
    e.preventDefault();
    setJoinMessage("");

    try {
      const { response, data } = await apiRequest(
        "/sessions/join",
        {
          method: "POST",
          body: JSON.stringify({ pin })
        }
      );

      if (!response.ok) {
        setJoinMessage(data.message || "Unable to join quiz");
        return;
      }

      const session = data.session;

      setJoinedSession(session || null);

      if (session?._id) {
        socket.emit("joinSession", session._id);
      }

      setJoinMessage(
        data.message || "Joined session successfully!"
      );

    } catch (error) {
      setJoinMessage("Cannot connect to server");
    }
  };
  // Yahan tumhare existing functions khatam honge

  if (page === "forgot") {
    return (
      <div className="auth-container">
        <div className="auth-card">
          <h2>Forgot Password?</h2>
          <p>Enter your registered email to receive a reset link.</p>

          <form onSubmit={handleForgotPassword}>
            <input
              type="email"
              placeholder="Enter your email"
              value={resetEmail}
              onChange={(e) => setResetEmail(e.target.value)}
              required
            />

            <button className="main-btn" type="submit">
              Send Reset Link
            </button>
          </form>

          {resetMessage && <p>{resetMessage}</p>}

          <p
            className="switch-auth"
            onClick={() => {
              setPage("auth");
              setAuthMode("login");
            }}
          >
            Back to Login
          </p>
        </div>
      </div>
    );
  }

  
    return(
    <div className="app">

      {/* NAVBAR */}
      <nav className="navbar">
        <h2>⚡ QuizBlitz</h2>

        <div>
          <button
            className="nav-btn"
            onClick={() => setPage("home")}
          >
            Home
          </button>

          {user ? (
            <button
              className="main-btn"
              onClick={logout}
            >
              Logout
            </button>
          ) : (
            <>
              <button
                className="nav-btn"
                onClick={() => {
                  setAuthMode("login");
                  setPage("auth");
                }}
              >
                Login
              </button>

              <button
                className="main-btn"
                onClick={() => {
                  setAuthMode("register");
                  setPage("auth");
                }}
              >
                Sign Up
              </button>
            </>
          )}
        </div>
      </nav>

      {/* HOME PAGE */}
      {page === "home" && (
        <section className="hero">

          <div className="hero-content">
            <span className="tag">
              LEARN • PLAY • WIN
            </span>

            <h1>
              Make Learning
              <span> Fun!</span>
            </h1>

            <p>
              Welcome to QuizBlitz, an interactive live
              quiz platform where teachers create quizzes
              and students participate in real time.
            </p>

            {user ? (
              <button
                className="main-btn"
                onClick={() => setPage("dashboard")}
              >
                Go to Dashboard
              </button>
            ) : (
              <button
                className="main-btn"
                onClick={() => {
                  setAuthMode("register");
                  setPage("auth");
                }}
              >
                Get Started
              </button>
            )}
          </div>

          <div className="quiz-card">
            <div className="card-top">
              <span>QUIZBLITZ</span>
              <span className="live-dot">● LIVE</span>
            </div>

            <div className="emoji">🧠</div>

            <h2>Ready to Play?</h2>

            <p>
              Challenge yourself with exciting quizzes.
            </p>

            <div className="stats">
              <div>
                <strong>01</strong>
                <small>Learn</small>
              </div>

              <div>
                <strong>02</strong>
                <small>Play</small>
              </div>

              <div>
                <strong>03</strong>
                <small>Win</small>
              </div>
            </div>
          </div>

        </section>
      )}

      {/* LOGIN AND REGISTER */}
      {page === "auth" && (
        <div className="auth-container">
          <div className="auth-card">

            <span className="tag">QUIZBLITZ ACCOUNT</span>

            <h1>
              {authMode === "login"
                ? "Welcome Back!"
                : "Create Account"}
            </h1>

            <p>
              {authMode === "login"
                ? "Login to continue to QuizBlitz."
                : "Register to start your QuizBlitz journey."}
            </p>

            <form
              onSubmit={
                authMode === "login"
                  ? handleLogin
                  : handleRegister
              }
            >

              {authMode === "register" && (
                <>
                  <label>Name</label>

                  <input
                    type="text"
                    placeholder="Enter your name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                  />

                  <label>Select Role</label>

                  <select
                    value={role}
                    onChange={(e) => setRole(e.target.value)}
                  >
                    <option value="student">Student</option>
                    <option value="teacher">Teacher</option>
                  </select>
                </>
              )}

              <label>Email</label>

              <input
                type="email"
                placeholder="Enter your email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />

              <label>Password</label>

              <input
                type="password"
                placeholder="Enter your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />

              <button className="main-btn" type="submit">
                {authMode === "login"
                  ? "Login"
                  : "Create Account"}
              </button>

              {authMode === "login" && (
  <p
    className="switch-auth"
    onClick={() => {
      setPage("forgot");
      setResetMessage("");
    }}
  >
    Forgot Password?
  </p>
)}

              {authMessage && (
                <p className="auth-message">{authMessage}</p>
              )}

            </form>

            <p className="switch-auth">
              {authMode === "login"
                ? "Don't have an account? "
                : "Already have an account? "}

              <span
                onClick={() => {
                  setAuthMode(
                    authMode === "login"
                      ? "register"
                      : "login"
                  );
                  setAuthMessage("");
                }}
              >
                {authMode === "login"
                  ? "Sign Up"
                  : "Login"}
              </span>
            </p>

          </div>
        </div>
      )}

      {/* DASHBOARD */}
      {page === "dashboard" && user && (
        <div className="auth-container">

          <div className="auth-card dashboard-card">

            <span className="tag">
              QUIZBLITZ DASHBOARD
            </span>

            <h1>Welcome, {user.name}!</h1>

            <p>
              You are logged in as {user.role}.
            </p>

            {/* TEACHER DASHBOARD */}
            {user.role === "teacher" ? (
              <>
                <h2>📚 Teacher Dashboard</h2>

                <form onSubmit={handleCreateQuiz}>

                  <h3>Create New Quiz</h3>

                  <input
                    placeholder="Quiz Title"
                    value={quizTitle}
                    onChange={(e) => setQuizTitle(e.target.value)}
                    required
                  />

                  <input
                    placeholder="Quiz Description"
                    value={quizDescription}
                    onChange={(e) =>
                      setQuizDescription(e.target.value)
                    }
                  />

                  <h3>Add Question</h3>

                  <input
                    placeholder="Enter Question"
                    value={questionText}
                    onChange={(e) =>
                      setQuestionText(e.target.value)
                    }
                  />

                  <input
                    placeholder="Option 1"
                    value={option1}
                    onChange={(e) => setOption1(e.target.value)}
                  />

                  <input
                    placeholder="Option 2"
                    value={option2}
                    onChange={(e) => setOption2(e.target.value)}
                  />

                  <input
                    placeholder="Option 3"
                    value={option3}
                    onChange={(e) => setOption3(e.target.value)}
                  />

                  <input
                    placeholder="Option 4"
                    value={option4}
                    onChange={(e) => setOption4(e.target.value)}
                  />

                  <input
                    placeholder="Correct Answer (exact option)"
                    value={correctAnswer}
                    onChange={(e) =>
                      setCorrectAnswer(e.target.value)
                    }
                  />

                  <input
                    placeholder="Topic"
                    value={topic}
                    onChange={(e) => setTopic(e.target.value)}
                  />

                  <button
                    type="button"
                    className="main-btn"
                    onClick={addQuestion}
                  >
                    + Add Question
                  </button>

                  <p>
                    Questions added: {questions.length}
                  </p>

                  {questions.map((question, index) => (
                    <div key={index}>
                      <p>
                        {index + 1}. {question.questionText}
                      </p>

                      <button
                        type="button"
                        className="nav-btn"
                        onClick={() => removeQuestion(index)}
                      >
                        Remove
                      </button>
                    </div>
                  ))}

                  <button
                    className="main-btn"
                    type="submit"
                  >
                    Create Quiz
                  </button>

                  {quizMessage && (
                    <p className="auth-message">
                      {quizMessage}
                    </p>
                  )}

                </form>

                {createdQuiz && (
                  <div className="quiz-card">
                    <h3>Quiz Created!</h3>

                    <p>{createdQuiz.title}</p>

                    <button
                      className="main-btn"
                      onClick={startQuiz}
                    >
                      Start Live Quiz
                    </button>

                    {quizPin && (
                      <h2>
                        Quiz PIN: {quizPin}
                      </h2>
                    )}
                  </div>
                )}
              </>
            ) : (

              /* STUDENT DASHBOARD */
              <>
                <h2>🎓 Student Dashboard</h2>

                <form onSubmit={joinQuiz}>

                  <h3>Join a Live Quiz</h3>

                  <input
                    type="text"
                    placeholder="Enter Quiz PIN"
                    value={pin}
                    onChange={(e) => setPin(e.target.value)}
                    required
                  />

                  <button
                    className="main-btn"
                    type="submit"
                  >
                    Join Quiz
                  </button>

                  {joinMessage && (
                    <p className="auth-message">
                      {joinMessage}
                    </p>
                  )}

                  {joinedSession && (
                    <p>
                      Session joined successfully!
                    </p>
                  )}

                </form>

                <p>
                  Socket Status: {socketStatus}
                </p>
              </>
            )}

            <button
              className="main-btn"
              onClick={logout}
            >
              Logout
            </button>

          </div>
        </div>
      )}

      <footer>
        © 2026 QuizBlitz · Making Learning Fun
      </footer>

    </div>
  );
}

export default App;
