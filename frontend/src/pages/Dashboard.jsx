import { useEffect, useState } from "react";
import API from "../api";
import { logout, getUser, getSessionId } from "../auth";
import AnswerBox from "./AnswerBox";


export default function Dashboard({ onLogout }) {
  const [questions, setQuestions] = useState([]);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const user = getUser(); // null for guest
  const role = user?.role || "guest";

  // Fetch questions initially and on WebSocket updates
  useEffect(() => {
    fetchQuestions();

    const ws = new WebSocket("ws://127.0.0.1:8000/ws");

    ws.onopen = () => console.log("WebSocket connected");
    ws.onmessage = () => fetchQuestions();
    ws.onerror = (err) => console.error("WebSocket error:", err);

    return () => ws.close();
  }, []);

  const fetchQuestions = async () => {
    try {
      const res = await API.get("/questions");
      setQuestions(res.data);
    } catch (err) {
      setError("Failed to fetch questions");
    }
  };

  const submit = async () => {
    if (!message.trim()) {
      setError("Question cannot be empty");
      return;
    }

    try {
      await API.post("/questions", {
        message,
        user_id: user?.user_id || null,
        session_id: getSessionId(),
      });
      setMessage("");
      setError("");
    } catch (err) {
      setError("Failed to submit question");
    }
  };

  const markAnswered = async (id) => {
    try {
      await API.post(`/questions/${id}/answer?role=${role}`);
    } catch (err) {
      setError("Only admins can mark questions as answered");
    }
  };

const submitAnswer = async (id, answer) => {
  if (!answer.trim()) {
    setError("Answer cannot be empty");
    return;
  }

  try {
    await API.post(`/questions/${id}/add-answer`, {
      answer
    });
    setError("");
  } catch (err) {
    setError(
      err.response?.data?.detail || "Failed to add answer"
    );
  }
};

  const handleLogout = () => {
    logout();
    if (onLogout) onLogout();
  };

  return (
    <div style={{ padding: "20px" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <h2>Q&A Dashboard</h2>
        <div>
          <span style={{ marginRight: "10px" }}>
            Role: <b>{role}</b>
          </span>
          <button onClick={handleLogout}>Logout</button>
        </div>
      </div>

      {role === "guest" && (
        <p style={{ color: "gray" }}>You are viewing as a guest</p>
      )}

      {error && <p style={{ color: "red" }}>{error}</p>}

      <div style={{ marginBottom: "10px" }}>
        <input
          placeholder="Ask a question"
          value={message}
          onChange={e => setMessage(e.target.value)}
          style={{ width: "60%", padding: "5px", marginRight: "5px" }}
        />
        <button onClick={submit}>Submit</button>
      </div>

      <ul style={{ listStyleType: "none", padding: 0 }}>
        {questions.map(q => (
          <li key={q.id} style={{ marginBottom: "12px", borderBottom: "1px solid #ccc", paddingBottom: "6px" }}>
  <b>{q.message}</b>
  <br />

  <small>
    Status:{" "}
    <b style={{
      color:
        q.status === "Pending" ? "orange" :
        q.status === "Escalated" ? "red" :
        "green"
    }}>
      {q.status}
    </b>{" "}
    | {new Date(q.timestamp).toLocaleTimeString()}
  </small>

  {/* SHOW ANSWER IF EXISTS */}
  {q.answer && (
    <div style={{ marginTop: "6px", color: "green" }}>
      <b>Answer:</b> {q.answer}
    </div>
  )}

  {q.status !== "Answered" && (
  <AnswerBox
    existingAnswer={q.answer}
    onSubmit={(text) => submitAnswer(q.id, text)}
  />
)}

  {/* ADMIN: MARK ANSWERED (UNCHANGED) */}
  {role === "admin" && q.status !== "Answered" && (
    <div style={{ marginTop: "4px" }}>
      <button onClick={() => markAnswered(q.id)}>
        Mark Answered
      </button>
    </div>
  )}
</li>
        ))}
      </ul>
    </div>
  );
}
