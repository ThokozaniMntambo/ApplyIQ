import { Link, useLocation } from "react-router-dom";
import { useAuth } from "./Context/AuthContext";
export function Logo() {
  return (
    <Link className="logo" to="/">
      <img src="/favicon.svg" alt="" />
      Apply<span>IQ</span>
    </Link>
  );
}
export default function Navbar() {
  const { user } = useAuth(),
    { pathname } = useLocation();
  if (pathname.startsWith("/dashboard")) return null;
  return (
    <nav>
      <Logo />
      {pathname === "/" && (
        <div className="links">
          <a href="#features">Features</a>
          <a href="#how">How it works</a>
        </div>
      )}
      {user ? (
        <Link className="primary" to="/dashboard">
          Dashboard
        </Link>
      ) : (
        <div>
          <Link to="/login">Sign in</Link>
          <Link className="primary" to="/register">
            Get started
          </Link>
        </div>
      )}
    </nav>
  );
}
