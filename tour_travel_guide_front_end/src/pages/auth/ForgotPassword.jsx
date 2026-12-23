
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";

import {
  sendPasswordResetOTP,
  confirmPasswordReset,
} from "../../api/passwordAPI";

import "./PasswordPages.css";

const getErrorMessage = (error, t) => {
  const data = error.response?.data;

  if (!data) {
    return t("auth.serverConnectionError");
  }

  if (typeof data.detail === "string") return data.detail;
  if (typeof data === "string") return data;

  return Object.entries(data)
    .map(([field, messages]) => {
      const message = Array.isArray(messages)
        ? messages.join(" ")
        : typeof messages === "string"
          ? messages
          : JSON.stringify(messages);

      return `${field.replaceAll("_", " ")}: ${message}`;
    })
    .join("\n");
};

const ForgotPassword = () => {
  const navigate = useNavigate();
  const { t } = useTranslation();

  const [step, setStep] = useState(1);
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const handleSendOTP = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (!email.trim()) {
      setError(t("auth.enterEmailRequired"));
      return;
    }

    try {
      setLoading(true);

      const response = await sendPasswordResetOTP(email.trim());

      setSuccess(
        response.detail || t("auth.otpSent")
      );

      setStep(2);
    } catch (err) {
      setError(getErrorMessage(err, t));
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (!/^\d{6}$/.test(otp)) {
      setError(t("auth.validOTPRequired"));
      return;
    }

    if (newPassword !== confirmPassword) {
      setError(t("auth.passwordsDoNotMatch"));
      return;
    }

    try {
      setLoading(true);

      const response = await confirmPasswordReset({
        email: email.trim(),
        otp,
        new_password: newPassword,
        confirm_password: confirmPassword,
      });

      setSuccess(
        response.detail || t("auth.passwordResetSuccess")
      );

      setTimeout(() => navigate("/login"), 1500);
    } catch (err) {
      setError(getErrorMessage(err, t));
    } finally {
      setLoading(false);
    }
  };

  const handleResendOTP = async () => {
    setError("");
    setSuccess("");

    try {
      setLoading(true);

      const response = await sendPasswordResetOTP(email.trim());

      setSuccess(
        response.detail || t("auth.otpResent")
      );

      setOtp("");
    } catch (err) {
      setError(getErrorMessage(err, t));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="password-page">
      <div className="password-card">

        <div className="password-icon">
          <i className="fa-solid fa-lock"></i>
        </div>

        <div className="password-heading">
          <h2>{t("auth.forgotPassword")}</h2>

          <p>
            {step === 1
              ? t("auth.forgotPasswordDescription")
              : t("auth.resetPasswordDescription")}
          </p>
        </div>

        <div className="password-steps">
          <div className={`password-step ${step >= 1 ? "active" : ""}`}>
            <span>1</span>
            <small>{t("auth.emailStep")}</small>
          </div>

          <div className="password-step-line"></div>

          <div className={`password-step ${step >= 2 ? "active" : ""}`}>
            <span>2</span>
            <small>{t("auth.newPasswordStep")}</small>
          </div>
        </div>

        {error && (
          <div className="password-alert error">
            <i className="fa-solid fa-circle-exclamation"></i>
            <span>{error}</span>
          </div>
        )}

        {success && (
          <div className="password-alert success">
            <i className="fa-solid fa-circle-check"></i>
            <span>{success}</span>
          </div>
        )}

        {step === 1 ? (
          <form onSubmit={handleSendOTP}>
            <div className="password-form-group">
              <label htmlFor="reset-email">
                {t("auth.emailAddress")}
              </label>

              <div className="password-input-wrapper">
                <i className="fa-regular fa-envelope"></i>

                <input
                  id="reset-email"
                  type="email"
                  placeholder={t("auth.enterRegisteredEmail")}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>
            </div>

            <button
              type="submit"
              className="password-submit"
              disabled={loading}
            >
              {loading ? (
                <>
                  <span className="password-spinner"></span>
                  {t("auth.sendingOTP")}
                </>
              ) : (
                <>
                  {t("auth.sendVerificationCode")}
                  <i className="fa-solid fa-arrow-right"></i>
                </>
              )}
            </button>
          </form>
        ) : (
          <form onSubmit={handleResetPassword}>
            <div className="password-email-info">
              <i className="fa-regular fa-envelope"></i>
              <span>{email}</span>

              <button
                type="button"
                onClick={() => {
                  setStep(1);
                  setError("");
                  setSuccess("");
                }}
              >
                {t("auth.changeEmail")}
              </button>
            </div>

            <div className="password-form-group">
              <label htmlFor="reset-otp">
                {t("auth.verificationCode")}
              </label>

              <div className="password-input-wrapper">
                <i className="fa-solid fa-shield-halved"></i>

                <input
                  id="reset-otp"
                  type="text"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  placeholder={t("auth.enterOTP")}
                  maxLength={6}
                  value={otp}
                  onChange={(e) =>
                    setOtp(e.target.value.replace(/\D/g, ""))
                  }
                  required
                />
              </div>
            </div>

            <div className="password-form-group">
              <label htmlFor="reset-new-password">
                {t("auth.newPassword")}
              </label>

              <div className="password-input-wrapper">
                <i className="fa-solid fa-lock"></i>

                <input
                  id="reset-new-password"
                  type="password"
                  autoComplete="new-password"
                  placeholder={t("auth.enterNewPassword")}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  required
                />
              </div>
            </div>

            <div className="password-form-group">
              <label htmlFor="reset-confirm-password">
                {t("auth.confirmNewPassword")}
              </label>

              <div className="password-input-wrapper">
                <i className="fa-solid fa-lock"></i>

                <input
                  id="reset-confirm-password"
                  type="password"
                  autoComplete="new-password"
                  placeholder={t("auth.confirmNewPasswordPlaceholder")}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required
                />
              </div>
            </div>

            <button
              type="submit"
              className="password-submit"
              disabled={loading}
            >
              {loading ? (
                <>
                  <span className="password-spinner"></span>
                  {t("auth.resettingPassword")}
                </>
              ) : (
                <>
                  {t("auth.resetPassword")}
                  <i className="fa-solid fa-check"></i>
                </>
              )}
            </button>

            <button
              type="button"
              className="password-resend"
              onClick={handleResendOTP}
              disabled={loading}
            >
              {t("auth.resendOTP")}
            </button>
          </form>
        )}

        <div className="password-footer">
          <Link to="/login">
            <i className="fa-solid fa-arrow-left"></i>
            {t("auth.backToLogin")}
          </Link>
        </div>

      </div>
    </div>
  );
};

export default ForgotPassword;
