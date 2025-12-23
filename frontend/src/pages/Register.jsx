import { useState } from "react";
import API from "../api";

export default function Register() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState("guest");
  const [error, setError] = useState("");

  const submit = async () => {
    if (!username || !password || !role) {
      setError("All fields are required");
      return;
    }

    try {
      await API.post("/register", {
        username,
        password,
        role
      });
      alert("User registered successfully");
      setUsername("");
      setPassword("");
      setRole("guest");
      setError("");
    } catch (err) {
      setError("Registration failed (user may already exist)");
    }
  };

  return (
    <>
      <h2>Register</h2>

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

      <select value={role} onChange={e => setRole(e.target.value)}>
        <option value="guest">Guest</option>
        <option value="admin">Admin</option>
      </select>

      <button onClick={submit}>Register</button>
    </>
  );
}
