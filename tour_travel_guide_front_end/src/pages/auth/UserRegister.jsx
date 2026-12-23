import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { useTranslation } from "react-i18next";

import {
  createUser,
  clearUserError,
  clearUserSuccess,
} from "../../reducers/UserSlice";

import {
  selectUserLoading,
  selectUserError,
  selectUserSuccess,
} from "../../selectors/UserSelector";

import totLogo from "/img/tot_logo.png";
import "../../assets/css/Login.css";

const UserRegister = () => {
  const { t } = useTranslation();

  const dispatch = useDispatch();
  const navigate = useNavigate();

  const loading = useSelector(selectUserLoading);
  const error = useSelector(selectUserError);
  const success = useSelector(selectUserSuccess);

  const [formData, setFormData] = useState({
    username: "",
    email: "",
    password: "",
    first_name: "",
    last_name: "",
    phonenumber: "",
    gender: "",
    role: "USER",
  });

  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [localError, setLocalError] = useState("");

  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const validatePassword = (pwd) => {
    if (pwd.length < 8) {
      return t("auth.passwordMinLength");
    }
    if (!/[A-Za-z]/.test(pwd)) {
      return t("auth.passwordRequiresLetter");
    }
    if (!/\d/.test(pwd)) {
      return t("auth.passwordRequiresNumber");
    }
    return null;
  };

  const handleRegister = (e) => {
    e.preventDefault();

    setLocalError("");
    dispatch(clearUserError());
    dispatch(clearUserSuccess());

    // Required fields
    if (
      !formData.username.trim() ||
      !formData.email.trim() ||
      !formData.password ||
      !formData.first_name.trim() ||
      !formData.last_name.trim()
    ) {
      setLocalError(t("auth.fillRequiredFields"));
      return;
    }

    // Password strength validation
    const passwordValidationError = validatePassword(formData.password);
    if (passwordValidationError) {
      setLocalError(t("auth.passwordMismatch"));
      return;
    }

    // Confirm password match
    if (formData.password !== confirmPassword) {
      setLocalError("Passwords do not match.");
      return;
    }

    dispatch(
      createUser({
        username: formData.username.trim(),
        email: formData.email.trim(),
        password: formData.password,
        first_name: formData.first_name.trim(),
        last_name: formData.last_name.trim(),
        phonenumber: formData.phonenumber.trim(),
        gender: formData.gender || null,
        role: formData.role,
        bio: "",
        profile_url: null,
      }),
    );
  };

  useEffect(() => {
    if (success) {
      const timer = setTimeout(() => {
        navigate("/login");
      }, 1500);

      return () => clearTimeout(timer);
    }
  }, [success, navigate]);

  const getErrorMessage = () => {
    if (!error) {
      return null;
    }

    if (typeof error === "string") {
      return error;
    }

    if (error.detail) {
      return error.detail;
    }

    const messages = [];

    Object.entries(error).forEach(([field, value]) => {
      if (Array.isArray(value)) {
        messages.push(`${field}: ${value.join(", ")}`);
      } else {
        messages.push(`${field}: ${value}`);
      }
    });

    return messages.length > 0 ? messages.join(" ") : "Registration failed.";
  };

  return (
    <div className="login-page d-flex align-items-center justify-content-center min-vh-100 py-5">
      <div className="container">
        <div className="row justify-content-center">
          <div className="col-12 col-md-10 col-lg-8 col-xl-7">
            {/* Back to Home */}
            <div className="mb-3">
              <button
                type="button"
                className="btn btn-link text-decoration-none p-0 back-home-btn d-inline-flex align-items-center"
                onClick={() => navigate("/")}
              >
                <i className="bi bi-arrow-left me-2"></i>
                <span>{t("ui.backToHome", "Back to Home")}</span>
              </button>
            </div>

            <div className="card login-card border-0 rounded-4">
              <div className="card-body p-4 p-md-5">
                {/* Header with TOTrip Logo */}
                <div className="text-center mb-4">
                  <Link to="/" className="d-inline-block mb-3">
                    <img
                      src={totLogo}
                      alt="TOTrip Logo"
                      className="login-brand-logo"
                    />
                  </Link>

                  <h3 className="fw-bold text-dark mb-1">
                    {t("auth.register")}
                  </h3>

                  {/* <p className="text-muted small mb-0">
                                        Create your account and start exploring Japan.
                                    </p> */}
                </div>

                {/* Local validation error */}
                {localError && (
                  <div
                    className="alert alert-danger border-0 rounded-3 d-flex align-items-center py-2 px-3 small mb-4"
                    role="alert"
                  >
                    <i className="bi bi-exclamation-circle-fill me-2 fs-6"></i>
                    <span>{localError}</span>
                  </div>
                )}

                {/* Backend error */}
                {error && !localError && (
                  <div
                    className="alert alert-danger border-0 rounded-3 d-flex align-items-center py-2 px-3 small mb-4"
                    role="alert"
                  >
                    <i className="bi bi-exclamation-circle-fill me-2 fs-6"></i>
                    <span>{getErrorMessage()}</span>
                  </div>
                )}

                {/* Success */}
                {success && (
                  <div
                    className="alert alert-success border-0 rounded-3 d-flex align-items-center py-2 px-3 small mb-4"
                    role="alert"
                  >
                    <i className="bi bi-check-circle-fill me-2 fs-6"></i>
                    <span>{t("auth.registrationSuccess")}</span>
                  </div>
                )}

                <form onSubmit={handleRegister} noValidate>
                  {/* Username & Email */}
                  <div className="row">
                    <div className="col-md-6 mb-3">
                      <label className="form-label small fw-semibold text-secondary">
                        {t("auth.username")}{" "}
                        <span className="text-danger">*</span>
                      </label>
                      <div className="modern-input-group">
                        <span className="input-icon">
                          <i className="bi bi-person"></i>
                        </span>
                        <input
                          type="text"
                          name="username"
                          className="form-control modern-input"
                          placeholder={t("auth.enterUsername")}
                          value={formData.username}
                          onChange={handleChange}
                          autoComplete="username"
                          disabled={loading}
                        />
                      </div>
                    </div>

                    <div className="col-md-6 mb-3">
                      <label className="form-label small fw-semibold text-secondary">
                        {t("auth.email")} <span className="text-danger">*</span>
                      </label>
                      <div className="modern-input-group">
                        <span className="input-icon">
                          <i className="bi bi-envelope"></i>
                        </span>
                        <input
                          type="email"
                          name="email"
                          className="form-control modern-input"
                          placeholder={t("auth.enterEmail")}
                          value={formData.email}
                          onChange={handleChange}
                          autoComplete="email"
                          disabled={loading}
                        />
                      </div>
                    </div>
                  </div>

                  {/* First name / Last name */}
                  <div className="row">
                    <div className="col-md-6 mb-3">
                      <label className="form-label small fw-semibold text-secondary">
                        {t("auth.firstName")}{" "}
                        <span className="text-danger">*</span>
                      </label>
                      <div className="modern-input-group">
                        <span className="input-icon">
                          <i className="bi bi-person-badge"></i>
                        </span>
                        <input
                          type="text"
                          name="first_name"
                          className="form-control modern-input"
                          placeholder={t("auth.enterFirstName")}
                          value={formData.first_name}
                          onChange={handleChange}
                          disabled={loading}
                        />
                      </div>
                    </div>

                    <div className="col-md-6 mb-3">
                      <label className="form-label small fw-semibold text-secondary">
                        {t("auth.lastName")}{" "}
                        <span className="text-danger">*</span>
                      </label>
                      <div className="modern-input-group">
                        <span className="input-icon">
                          <i className="bi bi-person-badge"></i>
                        </span>
                        <input
                          type="text"
                          name="last_name"
                          className="form-control modern-input"
                          placeholder={t("auth.enterLastName")}
                          value={formData.last_name}
                          onChange={handleChange}
                          disabled={loading}
                        />
                      </div>
                    </div>
                  </div>

                  {/* Phone / Gender */}
                  <div className="row">
                    <div className="col-md-6 mb-3">
                      <label className="form-label small fw-semibold text-secondary">
                        {t("auth.phoneNumber")}
                      </label>
                      <div className="modern-input-group">
                        <span className="input-icon">
                          <i className="bi bi-telephone"></i>
                        </span>
                        <input
                          type="tel"
                          name="phonenumber"
                          className="form-control modern-input"
                          placeholder={t("auth.enterPhoneNumber")}
                          value={formData.phonenumber}
                          onChange={handleChange}
                          disabled={loading}
                        />
                      </div>
                    </div>

                    <div className="col-md-6 mb-3">
                      <label className="form-label small fw-semibold text-secondary">
                        {t("auth.gender")}
                      </label>
                      <div className="modern-input-group">
                        <span className="input-icon">
                          <i className="bi bi-gender-ambiguous"></i>
                        </span>
                        <select
                          name="gender"
                          className="form-select modern-input"
                          value={formData.gender}
                          onChange={handleChange}
                          disabled={loading}
                        >
                          <option value="">{t("auth.selectGender")}</option>
                          <option value="MALE">{t("auth.male")}</option>
                          <option value="FEMALE">{t("auth.female")}</option>
                          <option value="OTHER">{t("auth.other")}</option>
                        </select>
                      </div>
                    </div>
                  </div>

                  {/* Password / Confirm Password */}
                  <div className="row">
                    <div className="col-md-6 mb-3">
                      <label className="form-label small fw-semibold text-secondary">
                        {t("auth.password")}{" "}
                        <span className="text-danger">*</span>
                      </label>
                      <div className="modern-input-group">
                        <span className="input-icon">
                          <i className="bi bi-lock"></i>
                        </span>
                        <input
                          type={showPassword ? "text" : "password"}
                          name="password"
                          className="form-control modern-input pe-5"
                          placeholder={t("auth.enterPassword")}
                          value={formData.password}
                          onChange={handleChange}
                          autoComplete="new-password"
                          disabled={loading}
                        />
                        <button
                          type="button"
                          className="password-toggle-btn"
                          onClick={() => setShowPassword(!showPassword)}
                          tabIndex="-1"
                          aria-label={
                            showPassword
                              ? t("auth.hidePassword")
                              : t("auth.showPassword")
                          }
                        >
                          <i
                            className={`bi ${showPassword ? "bi-eye-slash" : "bi-eye"}`}
                          ></i>
                        </button>
                      </div>
                    </div>

                    <div className="col-md-6 mb-4">
                      <label className="form-label small fw-semibold text-secondary">
                        {t("auth.confirmPassword")} <span className="text-danger">*</span>
                      </label>
                      <div className="modern-input-group">
                        <span className="input-icon">
                          <i className="bi bi-shield-lock"></i>
                        </span>
                        <input
                          type={showConfirmPassword ? "text" : "password"}
                          className="form-control modern-input pe-5"
                          placeholder={t("auth.confirmPasswordPlaceholder")}
                          value={confirmPassword}
                          onChange={(e) => setConfirmPassword(e.target.value)}
                          autoComplete="new-password"
                          disabled={loading}
                        />
                        <button
                          type="button"
                          className="password-toggle-btn"
                          onClick={() =>
                            setShowConfirmPassword(!showConfirmPassword)
                          }
                          tabIndex="-1"
                          aria-label={
                            showConfirmPassword
                              ? t("auth.hidePassword")
                              : t("auth.showPassword")
                          }
                        >
                          <i
                            className={`bi ${showConfirmPassword ? "bi-eye-slash" : "bi-eye"}`}
                          ></i>
                        </button>
                      </div>
                    </div>
                  </div>

                  <p className="text-muted small mb-4">
                    <i className="bi bi-info-circle me-1 text-danger"></i>
                    {t("auth.passwordRequirements")}
                  </p>

                  {/* Register button */}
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
                        ></span>
                        {t("auth.creatingAccount")}
                      </>
                    ) : (
                      <>
                        <span>{t("auth.register")}</span>
                        <i className="bi bi-arrow-right ms-2"></i>
                      </>
                    )}
                  </button>
                </form>

                {/* Login link */}
                <div className="text-center mt-4 pt-3 border-top">
                  <span className="text-muted small">
                    {t("auth.alreadyHaveAccount")}{" "}
                  </span>
                  <Link
                    to="/login"
                    className="totrip-link fw-semibold small text-decoration-none"
                  >
                    {t("auth.login")}
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default UserRegister;
