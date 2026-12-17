import { useState } from "react";
import {
  Link,
  useNavigate,
  useLocation,
  useSearchParams,
} from "react-router-dom";
import { PawPrint, Eye, EyeOff, CheckCircle2 } from "lucide-react";
import { useAuth, demoAccounts, rolePaths } from "../context/AuthContext.jsx";
const roles = [
  "Pet Owner",
  "Veterinarian",
  "Shelter Staff",
  "Pet Shop Owner",
  "Service Provider",
  "Administrator",
];
function AuthFrame({ children }) {
  return (
    <main className="auth-wrap">
      <section className="auth-art">
        <div>
          <span className="eyebrow">PetCare Hub COMMUNITY</span>
          <h2>Good things happen when pets are cared for.</h2>
          <p>One friendly hub for every paw, whisker and wag.</p>
          <div className="auth-paw">🐾</div>
        </div>
      </section>
      <section className="auth-box">
        <Link to="/" className="brand">
          <PawPrint size={25} /> PetCare Hub<span>.</span>
        </Link>
        {children}
      </section>
    </main>
  );
}
export function LoginPage() {
  const [params] = useSearchParams();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState(
    roles.includes(params.get("role")) ? params.get("role") : "Pet Owner",
  );
  const [show, setShow] = useState(false);
  const [error, setError] = useState("");
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  function submit(e) {
    e.preventDefault();
    const result = login(email, password, role);
    if (!result.ok) {
      setError(result.message);
      return;
    }
    navigate(location.state?.from || rolePaths[result.user.role] || "/");
  }
  function demo(a) {
    setEmail(a.email);
    setPassword(a.password);
    setRole(a.role);
    setError("");
  }
  return (
    <AuthFrame>
      <span className="eyebrow">WELCOME BACK</span>
      <h1>Log in to PetCare Hub</h1>
      <p className="muted">Choose your account type and enter your details.</p>
      <form className="form-stack" onSubmit={submit}>
        <label className="form-label">I am signing in as</label>
        <select
          className="field"
          value={role}
          onChange={(e) => setRole(e.target.value)}
        >
          {roles.map((r) => (
            <option key={r}>{r}</option>
          ))}
        </select>
        <label className="form-label">Email address</label>
        <input
          className="field"
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="you@example.com"
        />
        <label className="form-label">Password</label>
        <div className="password-wrap">
          <input
            className="field"
            type={show ? "text" : "password"}
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Enter your password"
          />
          <button
            type="button"
            className="password-toggle"
            onClick={() => setShow((v) => !v)}
          >
            {show ? <EyeOff size={18} /> : <Eye size={18} />}
          </button>
        </div>
        {error && <p className="auth-error">{error}</p>}
        <button className="btn btn-dark">Log in to my workspace</button>
      </form>
      <div className="demo-box">
        <h3>Try a demo account</h3>
        <p className="muted">
          No backend needed — choose a role to fill the demo credentials.
        </p>
        <div className="demo-grid">
          {demoAccounts.map((a) => (
            <button
              type="button"
              className={
                "demo-account " + (role === a.role ? "demo-active" : "")
              }
              key={a.role}
              onClick={() => demo(a)}
            >
              <b>{a.role}</b>
              <small>{a.email}</small>
            </button>
          ))}
        </div>
        <p className="demo-password">
          Demo password for all accounts: <b>PetCare123</b>
        </p>
      </div>
      <p className="muted auth-bottom">
        New to PetCare Hub?{" "}
        <Link to="/auth/register">
          <b>Create an account</b>
        </Link>
      </p>
    </AuthFrame>
  );
}
export function RegisterPage() {
  const [params] = useSearchParams();
  const [role, setRole] = useState(
    roles.includes(params.get("role")) ? params.get("role") : "Pet Owner",
  );
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const { register } = useAuth();
  const navigate = useNavigate();
  function submit(e) {
    e.preventDefault();
    if (password !== confirm) return;
    const result = register({ name, email, role, password });
    if (!result.ok) {
      setError(result.message);
      return;
    }
    navigate(rolePaths[role]);
  }
  return (
    <AuthFrame>
      <span className="eyebrow">JOIN OUR COMMUNITY</span>
      <h1>Create your account</h1>
      <p className="muted">Choose the workspace that matches your role.</p>
      <form className="form-stack" onSubmit={submit}>
        <label className="form-label">Account type</label>
        <select
          className="field"
          value={role}
          onChange={(e) => setRole(e.target.value)}
        >
          {roles.map((r) => (
            <option key={r}>{r}</option>
          ))}
        </select>
        <label className="form-label">Full name</label>
        <input
          className="field"
          required
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Your full name"
        />
        <label className="form-label">Email address</label>
        <input
          className="field"
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="you@example.com"
        />
        <label className="form-label">Password</label>
        <input
          className="field"
          type="password"
          minLength={8}
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="At least 8 characters"
        />
        <label className="form-label">Confirm password</label>
        <input
          className="field"
          type="password"
          required
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}
          placeholder="Repeat your password"
        />
        {password && confirm && password !== confirm && (
          <p className="auth-error">Passwords do not match.</p>
        )}
        {error && <p className="auth-error">{error}</p>}
        <button
          className="btn btn-dark"
          disabled={!password || password !== confirm}
        >
          Create my account
        </button>
      </form>
      <p className="muted auth-bottom">
        Already have an account?{" "}
        <Link to="/auth/login">
          <b>Log in</b>
        </Link>
      </p>
      <p className="demo-password">
        <CheckCircle2 size={15} /> Frontend demo only. Account details stay in
        this browser.
      </p>
    </AuthFrame>
  );
}
