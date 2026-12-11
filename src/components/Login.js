import React, { useState } from "react";
import users from "../users.json";
import { claimSession } from "../session";

export default function Login({ onAuth }) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const match = users.users.find(
      (u) => u.username === username && u.password === password
    );
    if (!match) {
      setError("Invalid username or password");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const sid = await claimSession(match.username);
      localStorage.setItem("auth_user", match.username);
      localStorage.setItem("auth_sid", sid);
      onAuth({ user: match.username, sid });
    } catch (err) {
      setError("Could not reach session server. Try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-100 flex items-center justify-center px-4">
      <form
        onSubmit={handleSubmit}
        className="bg-white rounded-xl shadow-md border border-gray-200 p-8 w-full max-w-sm"
      >
        <h1 className="text-xl font-bold text-gray-900 mb-1">Sign In</h1>
        <p className="text-sm text-gray-600 mb-6">Bank Statement Generator</p>

        <label className="block text-xs font-semibold text-gray-700 mb-1">Username</label>
        <input
          type="text"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          autoFocus
          className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm mb-4 focus:outline-none focus:ring-2 focus:ring-blue-500"
        />

        <label className="block text-xs font-semibold text-gray-700 mb-1">Password</label>
        <input
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm mb-4 focus:outline-none focus:ring-2 focus:ring-blue-500"
        />

        {error && <div className="text-sm text-red-600 mb-3">{error}</div>}

        <button
          type="submit"
          disabled={busy}
          className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white font-semibold py-2.5 rounded-lg shadow"
        >
          {busy ? "Signing In..." : "Sign In"}
        </button>
      </form>
    </div>
  );
}
