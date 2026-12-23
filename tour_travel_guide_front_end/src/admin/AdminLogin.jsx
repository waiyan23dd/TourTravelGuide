import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { loginAdmin } from "../api/adminAPI";
import "./admin.css";

export default function AdminLogin() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");

    if (!email.trim() || !password) {
      setError("Enter your administrator email and password.");
      return;
    }

    setLoading(true);
    try {
      // The dedicated backend endpoint rejects non-admin accounts before
      // issuing JWTs. AdminGuard independently verifies the session on entry.
      await loginAdmin({ email: email.trim(), password });
      navigate("/admin/", { replace: true });
    } catch (err) {
      if (err.response?.status === 403) {
        localStorage.removeItem("accessToken");
        localStorage.removeItem("refreshToken");
        localStorage.removeItem("user");
        navigate("/", { replace: true, state: { adminDenied: true } });
        return;
      }
      const data = err.response?.data;
      setError(
        data?.detail ||
          data?.non_field_errors?.[0] ||
          "Unable to sign in. Check your email and password.",
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="admin-login-page">
      <section className="admin-login-card">
        <Link to="/" className="admin-login-brand">
          <div className="admin-login-icon">
            <i className="fa-solid fa-shield-halved" />
          </div>
          <span>
            TOTrip <small>ADMINISTRATION</small>
          </span>
        </Link>

        <header className="admin-login-header">
          <p className="admin-login-eyebrow">SECURE ACCESS</p>
          <h1>Administrator sign in</h1>
          <p className="admin-login-subtitle">
            Sign in with an account that has administrator privileges.
          </p>
        </header>

        {error && (
          <div className="alert alert-danger py-2 small" role="alert">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="admin-login-form">
          <div className="admin-form-group mb-3">
            <label className="form-label" htmlFor="admin-email">
              Email address
            </label>
            <div className="admin-login-input">
              <i className="fa-regular fa-envelope" />
              <input
                id="admin-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter Email"
                autoComplete="username"
                required
                disabled={loading}
              />
            </div>
          </div>

          <div className="admin-form-group mb-4">
            <label className="form-label" htmlFor="admin-password">
              Password
            </label>
            <div className="admin-login-input">
              <i className="fa-solid fa-lock" />
              <input
                id="admin-password"
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter Password"
                autoComplete="current-password"
                required
                disabled={loading}
              />
              <button
                type="button"
                className="admin-password-toggle"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                disabled={loading}
              >
                <i
                  className={`fa-regular ${
                    showPassword ? "fa-eye-slash" : "fa-eye"
                  }`}
                />
              </button>
            </div>
          </div>

          <button
            className="admin-login-submit w-100"
            type="submit"
            disabled={loading}
          >
            {loading ? (
              <>
                <span className="spinner-border spinner-border-sm me-2" />
                Authenticating administrator…
              </>
            ) : (
              <>
                Sign in to admin <i className="fa-solid fa-arrow-right ms-2" />
              </>
            )}
          </button>
        </form>

        <Link to="/" className="admin-login-back">
          <i className="fa-solid fa-arrow-left me-2" />
          Back to TOTrip
        </Link>
      </section>
    </main>
  );
}
