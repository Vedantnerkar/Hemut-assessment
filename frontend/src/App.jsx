import { useState } from "react";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Dashboard from "./pages/Dashboard";
import { getUser, getSessionId } from "./auth";

export default function App() {
  const [accessGranted, setAccessGranted] = useState(
    !!getUser() || !!localStorage.getItem("session_id")
  );

  if (!accessGranted) {
    return (
      <div style={{ padding: "20px" }}>
        <Login onSuccess={() => setAccessGranted(true)} />
        <hr />
        <Register />
      </div>
    );
  }

  return (
    <Dashboard onLogout={() => setAccessGranted(false)} />
  );
}
