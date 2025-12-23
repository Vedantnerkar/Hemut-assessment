import { useState } from "react";
import API from "../api";
import { setUser, getSessionId } from "../auth";

export default function Login({ onSuccess }) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  const submit = async () => {
    try {
      const res = await API.post("/login", { username, password });
      setUser(res.data);
      setError("");
      onSuccess();
    } catch (err) {
      setError("Invalid username or password");
    }
  };

  const continueAsGuest = () => {
    // Ensure session_id is generated and stored
    getSessionId();
    setError("");
    onSuccess();
  };

  return (
    <>
      <h2>Login</h2>

      {error && <p style={{ color: "red" }}>{error}</p>}

      <input
        placeholder="Username"
        value={username}
        onChange={e => setUsername(e.target.value)}
      />

      <input
        type="password"
        placeholder="Password"
        value={password}
        onChange={e => setPassword(e.target.value)}
      />

      <button onClick={submit}>Login</button>

      <hr />

      <button onClick={continueAsGuest}>
        Continue as Guest
      </button>
    </>
  );
}
