import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { api } from "../api.js";
import { useAuth } from "../auth.jsx";

function EyeIcon({ open }) {
  if (open) {
    return (
      <svg fill="none" viewBox="0 0 24 24" strokeWidth="2" stroke="currentColor" style={{ width: 17, height: 17 }}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M2.036 12.322a1.012 1.012 0 010-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178z" />
        <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
      </svg>
    );
  }
  return (
    <svg fill="none" viewBox="0 0 24 24" strokeWidth="2" stroke="currentColor" style={{ width: 17, height: 17 }}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M3.98 8.223A10.477 10.477 0 001.934 12C3.226 16.338 7.244 19.5 12 19.5c.993 0 1.953-.138 2.863-.395M6.228 6.228A10.45 10.45 0 0112 4.5c4.756 0 8.773 3.162 10.065 7.498a10.523 10.523 0 01-4.293 5.774M6.228 6.228L3 3m3.228 3.228l3.65 3.65m7.894 7.894L21 21m-3.228-3.228l-3.65-3.65m0 0a3 3 0 10-4.243-4.243m4.242 4.242L9.88 9.88" />
    </svg>
  );
}

function useForm(initial) {
  const [v, setV] = useState(initial);
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const bind = (k) => ({
    value: v[k],
    onChange: (e) => setV({ ...v, [k]: e.target.value }),
  });
  return { v, setV, bind, error, setError, info, setInfo };
}

export function Login() {
  const f = useForm({ email: "", password: "" });
  const { login } = useAuth();
  const nav = useNavigate();
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    f.setError("");
    setLoading(true);
    try {
      login(await api("/auth/login", { method: "POST", body: f.v }));
      nav("/");
    } catch (err) {
      f.setError(err.message || "Failed to sign in");
      setLoading(false);
    }
  };

  const resend = async () => {
    if (!f.v.email) {
      f.setError("Please enter your official email address first.");
      return;
    }
    try {
      await api("/auth/resend", { method: "POST", body: { email: f.v.email } });
      f.setInfo("If an unverified account exists for this email, a new verification link has been sent.");
    } catch (err) {
      f.setError(err.message);
    }
  };

  return (
    <div className="auth-card login-card">
      <h2 id="login-heading">Welcome back</h2>
      <span className="subtitle">Sign in to your SLTMobitel Data Center portal account</span>

      {f.error && (
        <div className="error-banner" role="alert" style={{ marginBottom: "16px" }}>
          <span>{f.error}</span>
        </div>
      )}
      {f.info && (
        <div className="success-banner" role="status" style={{ marginBottom: "16px" }}>
          <span>{f.info}</span>
        </div>
      )}

      <form className="auth-form" onSubmit={submit} autoComplete="on" aria-labelledby="login-heading">
        <div className="form-field">
          <label htmlFor="login-email">Company email address</label>
          <input
            id="login-email"
            type="email"
            required
            autoFocus
            autoComplete="email"
            placeholder="name@slt.com.lk"
            {...f.bind("email")}
          />
        </div>

        <div className="form-field">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <label htmlFor="login-password">Password</label>
            <Link
              to="/forgot"
              style={{
                fontSize: "12px",
                color: "var(--slt-blue-700)",
                textDecoration: "none",
                fontWeight: 600,
              }}
            >
              Forgot password?
            </Link>
          </div>
          <div className="password-input-group">
            <input
              id="login-password"
              type={showPassword ? "text" : "password"}
              required
              autoComplete="current-password"
              placeholder="••••••••"
              {...f.bind("password")}
            />
            <button
              type="button"
              className="password-toggle-btn"
              onClick={() => setShowPassword(!showPassword)}
              aria-label={showPassword ? "Hide password" : "Show password"}
              aria-pressed={showPassword}
            >
              <EyeIcon open={showPassword} />
            </button>
          </div>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="auth-submit-btn"
          aria-busy={loading}
          style={{ width: "100%", marginTop: "8px" }}
        >
          {loading ? "Signing in..." : "Sign In to Portal"}
        </button>
      </form>

      <div className="auth-links">
        <p style={{ margin: "16px 0 6px" }}>
          Don't have an account? <Link to="/register">Create an account</Link>
        </p>
        <p style={{ margin: 0, fontSize: "12px" }}>
          Didn't receive verification email?{" "}
          <a
            href="#"
            onClick={(e) => {
              e.preventDefault();
              resend();
            }}
          >
            Resend link
          </a>
        </p>
      </div>
    </div>
  );
}

export function Register() {
  const f = useForm({ fullName: "", email: "", password: "" });
  const [done, setDone] = useState(false);
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    f.setError("");
    setLoading(true);
    try {
      await api("/auth/register", { method: "POST", body: f.v });
      setDone(true);
    } catch (err) {
      f.setError(err.message || "Failed to create account");
      setLoading(false);
    }
  };

  if (done) {
    return (
      <div className="auth-card" style={{ textAlign: "center" }}>
        <h2>Check Your Inbox</h2>
        <span className="subtitle">Verification email dispatched</span>
        <div className="success-banner" style={{ margin: "20px 0", textAlign: "left" }}>
          A secure confirmation link has been sent to <strong>{f.v.email}</strong>. It remains valid for 24 hours.
        </div>
        <Link to="/login" className="secondary-btn" style={{ textDecoration: "none", display: "inline-flex" }}>
          Back to Login
        </Link>
      </div>
    );
  }

  return (
    <div className="auth-card">
      <h2>Create Portal Account</h2>
      <span className="subtitle">Register to manage customer records and cloud services</span>

      {f.error && (
        <div className="error-banner" style={{ marginBottom: "16px" }}>
          <span>{f.error}</span>
        </div>
      )}

      <form className="auth-form" onSubmit={submit} autoComplete="off">
        <div className="form-field">
          <label>Full Name</label>
          <input required autoComplete="off" placeholder="Samantha Perera" {...f.bind("fullName")} />
        </div>

        <div className="form-field">
          <label>SLTMobitel Email Address (@slt.com.lk)</label>
          <input type="email" required autoComplete="off" placeholder="name@slt.com.lk" {...f.bind("email")} />
        </div>

        <div className="form-field">
          <label>Password (min 10 characters, uppercase, lowercase, number)</label>
          <div className="password-input-group">
            <input
              type={showPassword ? "text" : "password"}
              minLength={10}
              required
              autoComplete="new-password"
              placeholder="••••••••"
              {...f.bind("password")}
            />
            <button
              type="button"
              className="password-toggle-btn"
              onClick={() => setShowPassword(!showPassword)}
              title={showPassword ? "Hide password" : "Show password"}
            >
              <EyeIcon open={showPassword} />
            </button>
          </div>
        </div>

        <button type="submit" disabled={loading} className="auth-submit-btn" style={{ width: "100%", marginTop: "8px" }}>
          {loading ? "Creating Account..." : "Create Account"}
        </button>
      </form>

      <div className="auth-links">
        <p style={{ margin: "16px 0 0" }}>
          Already have an account? <Link to="/login">Sign in here</Link>
        </p>
      </div>
    </div>
  );
}

export function Verify() {
  const [params] = useSearchParams();
  const [state, setState] = useState({ loading: true, error: "" });

  useEffect(() => {
    api("/auth/verify", { method: "POST", body: { token: params.get("token") || "" } })
      .then(() => setState({ loading: false, error: "" }))
      .catch((e) => setState({ loading: false, error: e.message }));
  }, [params]);

  if (state.loading) {
    return (
      <div className="auth-card" style={{ textAlign: "center" }}>
        <h2>Verifying Account</h2>
        <span className="subtitle">Validating verification token...</span>
      </div>
    );
  }

  return (
    <div className="auth-card" style={{ textAlign: "center" }}>
      <h2>Account Verification</h2>
      {state.error ? (
        <div className="error-banner" style={{ margin: "20px 0", textAlign: "left" }}>
          {state.error}
        </div>
      ) : (
        <div className="success-banner" style={{ margin: "20px 0", textAlign: "left" }}>
          Your email has been verified successfully. You can now log in to the portal.
        </div>
      )}
      <Link to="/login" className="secondary-btn" style={{ textDecoration: "none", display: "inline-flex" }}>
        Go to Login
      </Link>
    </div>
  );
}

export function Forgot() {
  const f = useForm({ email: "" });
  const [loading, setLoading] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    f.setError("");
    setLoading(true);
    try {
      await api("/auth/forgot", { method: "POST", body: f.v });
      f.setInfo("If an account exists for that email, a password reset link has been dispatched.");
    } catch (err) {
      f.setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-card">
      <h2>Reset Password</h2>
      <span className="subtitle">Enter your SLTMobitel email to receive reset instructions</span>

      {f.error && (
        <div className="error-banner" style={{ marginBottom: "16px" }}>
          <span>{f.error}</span>
        </div>
      )}
      {f.info && (
        <div className="success-banner" style={{ marginBottom: "16px" }}>
          <span>{f.info}</span>
        </div>
      )}

      <form className="auth-form" onSubmit={submit} autoComplete="off">
        <div className="form-field">
          <label>Company Email Address</label>
          <input type="email" required autoComplete="off" placeholder="name@slt.com.lk" {...f.bind("email")} />
        </div>

        <button type="submit" disabled={loading} className="auth-submit-btn" style={{ width: "100%", marginTop: "8px" }}>
          {loading ? "Sending Link..." : "Send Password Reset Link"}
        </button>
      </form>

      <div className="auth-links">
        <p style={{ margin: "16px 0 0" }}>
          <Link to="/login">← Back to Login</Link>
        </p>
      </div>
    </div>
  );
}

export function Reset() {
  const [params] = useSearchParams();
  const f = useForm({ password: "" });
  const [done, setDone] = useState(false);
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    f.setError("");
    setLoading(true);
    try {
      await api("/auth/reset", {
        method: "POST",
        body: { token: params.get("token") || "", password: f.v.password },
      });
      setDone(true);
    } catch (err) {
      f.setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  if (done) {
    return (
      <div className="auth-card" style={{ textAlign: "center" }}>
        <h2>Password Updated</h2>
        <div className="success-banner" style={{ margin: "20px 0", textAlign: "left" }}>
          Your password has been changed successfully. You can now log in with your new credentials.
        </div>
        <Link to="/login" className="secondary-btn" style={{ textDecoration: "none", display: "inline-flex" }}>
          Go to Login
        </Link>
      </div>
    );
  }

  return (
    <div className="auth-card">
      <h2>Set New Password</h2>
      <span className="subtitle">Choose a secure password with at least 10 characters</span>

      {f.error && (
        <div className="error-banner" style={{ marginBottom: "16px" }}>
          <span>{f.error}</span>
        </div>
      )}

      <form className="auth-form" onSubmit={submit} autoComplete="off">
        <div className="form-field">
          <label>New Password (min 10 characters, uppercase, lowercase, number)</label>
          <div className="password-input-group">
            <input
              type={showPassword ? "text" : "password"}
              minLength={10}
              required
              autoComplete="new-password"
              placeholder="••••••••"
              {...f.bind("password")}
            />
            <button
              type="button"
              className="password-toggle-btn"
              onClick={() => setShowPassword(!showPassword)}
              title={showPassword ? "Hide password" : "Show password"}
            >
              <EyeIcon open={showPassword} />
            </button>
          </div>
        </div>

        <button type="submit" disabled={loading} className="auth-submit-btn" style={{ width: "100%", marginTop: "8px" }}>
          {loading ? "Updating Password..." : "Update Password"}
        </button>
      </form>
    </div>
  );
}
