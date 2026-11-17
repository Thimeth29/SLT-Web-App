import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { api } from "../api.js";
import { useAuth } from "../auth.jsx";

function useForm(initial) {
  const [v, setV] = useState(initial);
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const bind = (k) => ({
    value: v[k],
    onChange: (e) => setV({ ...v, [k]: e.target.value }),
  });
  return { v, bind, error, setError, info, setInfo };
}

export function Login() {
  const f = useForm({ email: "", password: "" });
  const { login } = useAuth();
  const nav = useNavigate();
  const [loading, setLoading] = useState(false);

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
      f.setError("Please enter your email above first.");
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
    <div className="auth-card">
      <h2>Welcome Back</h2>
      <span className="subtitle">Sign in to your SLTMobitel Data Center portal account</span>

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

      <form className="auth-form" onSubmit={submit}>
        <div className="form-field">
          <label>Email Address</label>
          <input type="email" required placeholder="name@slt.com.lk" {...f.bind("email")} />
        </div>

        <div className="form-field">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <label>Password</label>
            <Link to="/forgot" style={{ fontSize: "12px", color: "var(--primary-700)", textDecoration: "none" }}>
              Forgot password?
            </Link>
          </div>
          <input type="password" required placeholder="••••••••" {...f.bind("password")} />
        </div>

        <button type="submit" disabled={loading} style={{ width: "100%", marginTop: "8px" }}>
          {loading ? "Signing in..." : "Sign In to Portal"}
        </button>
      </form>

      <div className="auth-links">
        <p style={{ margin: "14px 0 6px" }}>
          Don't have an account? <Link to="/register">Create an account</Link>
        </p>
        <p style={{ margin: 0, fontSize: "12px" }}>
          Didn't receive verification?{" "}
          <a
            href="#"
            onClick={(e) => {
              e.preventDefault();
              resend();
            }}
          >
            Resend email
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
          We have sent a confirmation link to <strong>{f.v.email}</strong>. It remains valid for 24 hours.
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
      <span className="subtitle">Register to manage customer records and services</span>

      {f.error && (
        <div className="error-banner" style={{ marginBottom: "16px" }}>
          <span>{f.error}</span>
        </div>
      )}

      <form className="auth-form" onSubmit={submit}>
        <div className="form-field">
          <label>Full Name</label>
          <input required placeholder="Amila Silva" {...f.bind("fullName")} />
        </div>

        <div className="form-field">
          <label>Company Email</label>
          <input type="email" required placeholder="name@slt.com.lk" {...f.bind("email")} />
        </div>

        <div className="form-field">
          <label>Password (min 8 characters)</label>
          <input type="password" minLength={8} required placeholder="••••••••" {...f.bind("password")} />
        </div>

        <button type="submit" disabled={loading} style={{ width: "100%", marginTop: "8px" }}>
          {loading ? "Creating Account..." : "Create Account"}
        </button>
      </form>

      <div className="auth-links">
        <p style={{ margin: "14px 0 0" }}>
          Already have an account? <Link to="/login">Sign in</Link>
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
      <span className="subtitle">Enter your email address to receive password reset instructions</span>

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

      <form className="auth-form" onSubmit={submit}>
        <div className="form-field">
          <label>Company Email</label>
          <input type="email" required placeholder="name@slt.com.lk" {...f.bind("email")} />
        </div>

        <button type="submit" disabled={loading} style={{ width: "100%", marginTop: "8px" }}>
          {loading ? "Sending Link..." : "Send Reset Link"}
        </button>
      </form>

      <div className="auth-links">
        <p style={{ margin: "14px 0 0" }}>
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
      <span className="subtitle">Choose a secure password with at least 8 characters</span>

      {f.error && (
        <div className="error-banner" style={{ marginBottom: "16px" }}>
          <span>{f.error}</span>
        </div>
      )}

      <form className="auth-form" onSubmit={submit}>
        <div className="form-field">
          <label>New Password (min 8 characters)</label>
          <input type="password" minLength={8} required placeholder="••••••••" {...f.bind("password")} />
        </div>

        <button type="submit" disabled={loading} style={{ width: "100%", marginTop: "8px" }}>
          {loading ? "Updating..." : "Update Password"}
        </button>
      </form>
    </div>
  );
}
