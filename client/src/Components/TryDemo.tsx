import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { api, message } from "../data";
import { useAuth } from "./Context/AuthContext";

export default function TryDemo() {
  const { login, user } = useAuth();
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  if (user) return null;
  return (
    <>
      <button
        type="button"
        className="outline"
        disabled={busy}
        onClick={async () => {
          setBusy(true);
          try {
            login((await api.post("/auth/demo")).data);
            navigate("/dashboard");
          } catch (err) {
            setError(message(err));
          } finally {
            setBusy(false);
          }
        }}
      >
        {busy ? "Opening demo…" : "Try Demo"}
      </button>
      {error && <small role="alert">{error}</small>}
    </>
  );
}
