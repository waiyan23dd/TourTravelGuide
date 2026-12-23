import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";

import {
  sendPasswordChangeOTP,
  confirmPasswordChange,
} from "../../api/passwordAPI";

import "../auth/PasswordPages.css";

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

const ChangePassword = () => {
  const navigate = useNavigate();
  const { t } = useTranslation();

  const [otpSent, setOtpSent] = useState(false);
  const [otp, setOtp] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmNewPassword, setConfirmNewPassword] = useState("");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const token = localStorage.getItem("accessToken");

  const handleSendOTP = async () => {
    setError("");
    setSuccess("");

    if (!token) {
      navigate("/login");
      return;
    }

    try {
      setLoading(true);

      const response = await sendPasswordChangeOTP();

      setOtpSent(true);

      setSuccess(response.detail || t("auth.otpSentChange"));
    } catch (err) {
      if (err.response?.status === 401) {
        setError(t("auth.sessionExpired"));
      } else {
        setError(getErrorMessage(err, t));
      }
    } finally {
      setLoading(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (!/^\d{6}$/.test(otp)) {
      setError(t("auth.validOTPRequired"));
      return;
    }

    if (newPassword !== confirmNewPassword) {
      setError(t("auth.newPasswordsDoNotMatch"));
      return;
    }

    if (currentPassword === newPassword) {
      setError(t("auth.passwordMustBeDifferent"));
      return;
    }

    try {
      setLoading(true);

      const response = await confirmPasswordChange({
        otp,
        current_password: currentPassword,
        new_password: newPassword,
        confirm_new_password: confirmNewPassword,
      });

      setSuccess(response.detail || t("auth.passwordChangedSuccess"));

      // Clear local credentials after successful password change.
      localStorage.removeItem("accessToken");
      localStorage.removeItem("refreshToken");

      setTimeout(() => navigate("/login"), 1800);
    } catch (err) {
      if (err.response?.status === 401) {
        setError(t("auth.sessionExpired"));
      } else {
        setError(getErrorMessage(err, t));
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="password-page">
      <div className="password-card">
        <div className="password-icon">
          <i className="fa-solid fa-shield-halved"></i>
        </div>

        <div className="password-heading">
          <h2>{t("auth.changePasswordTitle")}</h2>

          <p>{t("auth.changePasswordDescription")}</p>
        </div>

        <div className="password-steps">
          <div className={`password-step ${otpSent ? "active" : ""}`}>
            <span>1</span>
            <small>{t("auth.verification")}</small>
          </div>

          <div className="password-step-line"></div>

          <div className={`password-step ${otpSent ? "active" : ""}`}>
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

        {!otpSent ? (
          <div className="password-otp-intro">
            <div className="password-otp-info">
              <i className="fa-regular fa-envelope"></i>

              <div>
                <strong>{t("auth.emailVerificationRequired")}</strong>

                <p>{t("auth.emailVerificationDescription")}</p>
              </div>
            </div>

            <button
              type="button"
              className="password-submit"
              onClick={handleSendOTP}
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
          </div>
        ) : (
          <form onSubmit={handleChangePassword}>
            <div className="password-form-group">
              <label htmlFor="change-otp">{t("auth.verificationCode")}</label>

              <div className="password-input-wrapper">
                <i className="fa-solid fa-shield-halved"></i>

                <input
                  id="change-otp"
                  type="text"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  placeholder={t("auth.enterOTP")}
                  maxLength={6}
                  value={otp}
                  onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))}
                  required
                />
              </div>
            </div>

            <div className="password-form-group">
              <label htmlFor="current-password">
                {t("auth.currentPassword")}
              </label>

              <div className="password-input-wrapper">
                <i className="fa-solid fa-lock"></i>

                <input
                  id="current-password"
                  type="password"
                  autoComplete="current-password"
                  placeholder={t("auth.enterCurrentPassword")}
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  required
                />
              </div>
            </div>

            <div className="password-form-group">
              <label htmlFor="change-new-password">
                {t("auth.newPassword")}
              </label>

              <div className="password-input-wrapper">
                <i className="fa-solid fa-lock"></i>

                <input
                  id="change-new-password"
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
              <label htmlFor="confirm-new-password">
                {t("auth.confirmNewPassword")}
              </label>

              <div className="password-input-wrapper">
                <i className="fa-solid fa-lock"></i>

                <input
                  id="confirm-new-password"
                  type="password"
                  autoComplete="new-password"
                  placeholder={t("auth.confirmNewPasswordPlaceholder")}
                  value={confirmNewPassword}
                  onChange={(e) => setConfirmNewPassword(e.target.value)}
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
                  {t("auth.updatingPassword")}
                </>
              ) : (
                <>
                  {t("auth.changePasswordButton")}
                  <i className="fa-solid fa-check"></i>
                </>
              )}
            </button>

            <button
              type="button"
              className="password-resend"
              onClick={handleSendOTP}
              disabled={loading}
            >
              {t("auth.resendOTP")}
            </button>
          </form>
        )}

        <div className="password-footer">
          <Link to="/profile">
            <i className="fa-solid fa-arrow-left"></i>
            {t("auth.backToProfile")}
          </Link>
        </div>
      </div>
    </div>
  );
};

export default ChangePassword;
