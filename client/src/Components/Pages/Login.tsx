import TryDemo from "../TryDemo";
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../Context/AuthContext";
import { api, message } from "../../data";
import { Button } from "@chakra-ui/react";
export default function Login({ register = false }) {
  const { login } = useAuth(),
    go = useNavigate();
  const [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  return (
    <main className="auth">
      <form
        className="panel"
        onSubmit={async (e) => {
          e.preventDefault();
          setBusy(true);
          try {
            login(
              (
                await api.post(
                  "/auth/" + (register ? "register" : "login"),
                  Object.fromEntries(new FormData(e.currentTarget)),
                )
              ).data,
            );
            go("/dashboard");
          } catch (err) {
            setError(message(err));
          } finally {
            setBusy(false);
          }
        }}
      >
        <h1>{register ? "Create your account" : "Welcome back"}</h1>
        <p>
          {register
            ? "Start organising your job search."
            : "Sign in to your ApplyIQ workspace."}
        </p>
        {register && (
          <label>
            Full name
            <input name="name" autoComplete="name" required maxLength={100} />
          </label>
        )}
        <label>
          Email address
          <input name="email" autoComplete="email" type="email" required />
        </label>
        <label>
          Password
          <input
            name="password"
            type="password"
            required
            minLength={register ? 8 : 1}
            autoComplete={register ? "new-password" : "current-password"}
          />
        </label>
        {register && <small>At least 8 characters, up to 72 bytes.</small>}
        {error && <p role="alert">{error}</p>}
        <Button colorPalette="blue" type="submit" loading={busy}>
          {register ? "Create account" : "Sign in"}
        </Button>
        {!register && <TryDemo />}
        <Link to={register ? "/login" : "/register"}>
          {register ? "Already registered? Sign in" : "Create an account"}
        </Link>
      </form>
    </main>
  );
}
