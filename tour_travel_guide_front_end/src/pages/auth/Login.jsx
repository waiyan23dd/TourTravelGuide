import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { loginUser } from "../../api/authAPI";
import totLogo from "/img/tot_logo.png"; // Adjust path if needed
import "../../assets/css/Login.css";

const UserLogin = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e) => {
    e.preventDefault();
    setError("");

    if (!email.trim() || !password.trim()) {
      setError(t("auth.requiredFields"));
      return;
    }

    try {
      setLoading(true);

      const data = await loginUser({
        email: email.trim(),
        password,
      });

      // Save authentication tokens
      localStorage.setItem("accessToken", data.access);
      localStorage.setItem("refreshToken", data.refresh);

      // Save user information
      localStorage.setItem("user", JSON.stringify(data.user));

      navigate("/");
    } catch (err) {
      console.error("Login error:", err.response?.data || err.message);
      const backendError = err.response?.data;

      if (backendError?.detail) {
        setError(backendError.detail);
      } else if (backendError?.non_field_errors) {
        setError(backendError.non_field_errors[0]);
      } else {
        setError(t("auth.invalidCredentials"));
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-page d-flex align-items-center justify-content-center min-vh-100 py-5">
      <div className="container">
        <div className="row justify-content-center">
          <div className="col-12 col-sm-10 col-md-7 col-lg-5 col-xl-4">
            {/* Back to Home pill above card */}
            <div className="mb-3">
              <button
                type="button"
                className="btn btn-link text-decoration-none p-0 back-home-btn d-inline-flex align-items-center"
                onClick={() => navigate("/")}
              >
                <i className="bi bi-arrow-left me-2"></i>
                <span>{t("common.backToHome", "Back to Home")}</span>
              </button>
            </div>

            <div className="card login-card border-0 rounded-4">
              <div className="card-body p-4 p-sm-5">
                {/* TOTrip Brand Logo & Header */}
                <div className="text-center mb-4">
                  <Link to="/" className="d-inline-block mb-3">
                    <img
                      src={totLogo}
                      alt="TOTrip Logo"
                      className="login-brand-logo"
                    />
                  </Link>

                  {/* <h3 className="fw-bold text-dark mb-1">
                                        {t("auth.login")}
                                    </h3> */}
                  <p className="text-muted small mb-0">
                    {t("auth.loginMessage")}
                  </p>
                </div>

                {/* Error Alert */}
                {error && (
                  <div
                    className="alert alert-danger border-0 rounded-3 d-flex align-items-center py-2 px-3 small mb-4"
                    role="alert"
                  >
                    <i className="bi bi-exclamation-circle-fill me-2 fs-6"></i>
                    <span>{error}</span>
                  </div>
                )}

                <form onSubmit={handleLogin} noValidate>
                  {/* Email Field */}
                  <div className="mb-3">
                    <label
                      htmlFor="email"
                      className="form-label small fw-semibold text-secondary"
                    >
                      {t("auth.email")}
                    </label>
                    <div className="modern-input-group">
                      <span className="input-icon">
                        <i className="bi bi-envelope"></i>
                      </span>
                      <input
                        id="email"
                        type="email"
                        className="form-control modern-input"
                        placeholder={t("auth.enterEmail")}
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        autoComplete="email"
                        disabled={loading}
                      />
                    </div>
                  </div>

                  {/* Password Field */}
                  <div className="mb-4">
                    <div className="d-flex justify-content-between align-items-center mb-1">
                      <label
                        htmlFor="password"
                        className="form-label small fw-semibold text-secondary mb-0"
                      >
                        {t("auth.password")}
                      </label>
                    </div>
                    <div className="modern-input-group">
                      <span className="input-icon">
                        <i className="bi bi-lock"></i>
                      </span>
                      <input
                        id="password"
                        type={showPassword ? "text" : "password"}
                        className="form-control modern-input pe-5"
                        placeholder={t("auth.enterPassword")}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        autoComplete="current-password"
                        disabled={loading}
                      />
                      <button
                        type="button"
                        className="password-toggle-btn"
                        onClick={() => setShowPassword(!showPassword)}
                        tabIndex="-1"
                        aria-label={
                          showPassword
                            ? t("ui.hidePassword")
                            : t("ui.showPassword")
                        }
                      >
                        <i
                          className={`bi ${showPassword ? "bi-eye-slash" : "bi-eye"}`}
                        ></i>
                      </button>
                    </div>
                  </div>

                  {/* Submit Button */}
                  <button
                    type="submit"
                    className="btn btn-totrip w-100 rounded-3 py-2.5 fw-semibold shadow-sm"
                    disabled={loading}
                  >
                    {loading ? (
                      <>
                        <span
                          className="spinner-border spinner-border-sm me-2"
                          role="status"
                          aria-hidden="true"
                        ></span>
                        {t("auth.loggingIn")}
                      </>
                    ) : (
                      <>
                        <span>{t("auth.login")}</span>
                        <i className="bi bi-arrow-right ms-2"></i>
                      </>
                    )}
                  </button>
                </form>

                {/* Divider & Register Link */}
                <div className="text-center mt-4 pt-3 border-top">
                  <span className="text-muted small">
                    {t("auth.noAccount")}{" "}
                  </span>
                  <Link
                    to="/register"
                    className="totrip-link fw-semibold small text-decoration-none"
                  >
                    {t("auth.register")}
                  </Link>
                 
                </div>
                <div className="text-center pt-3 ">
                     <Link to="/forgot-password"
                  className="totrip-link fw-semibold small text-decoration-none"> {t("ui.forgotPassword")}</Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default UserLogin;
