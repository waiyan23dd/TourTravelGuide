
import { useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";

import { fetchMyProfile, saveMyProfile } from "../../reducers/UserSlice";
import {
  selectProfile,
  selectProfileLoading,
  selectProfileSaving,
  selectProfileError,
} from "../../selectors/UserSelector";

import "./Profile.css";

const DEFAULT_AVATAR = "/img/default-user.jpg";

const getDaysOnSite = (joined) => {
  if (!joined) return 0;

  const start = new Date(joined);
  if (Number.isNaN(start.getTime())) return 0;

  return Math.max(
    0,
    Math.floor((Date.now() - start.getTime()) / 86400000)
  );
};

const formatDate = (value, locale) => {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "—";

  return date.toLocaleDateString(locale, {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
};

const maskValue = (value, fallback) => {
  if (!value) return fallback;
  return "•".repeat(Math.min(String(value).length, 16));
};

export default function Profile() {
  const { t, i18n } = useTranslation();

  const dispatch = useDispatch();

  const profile = useSelector(selectProfile);
  const loading = useSelector(selectProfileLoading);
  const saving = useSelector(selectProfileSaving);
  const apiError = useSelector(selectProfileError);

  const [editing, setEditing] = useState(false);
  const [showEmail, setShowEmail] = useState(false);
  const [showPhone, setShowPhone] = useState(false);

  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [phone, setPhone] = useState("");
  const [bio, setBio] = useState("");

  const [imageFile, setImageFile] = useState(null);
  const [preview, setPreview] = useState("");

  const [message, setMessage] = useState("");
  const [localError, setLocalError] = useState("");

  const localeMap = {
    en: "en-US",
    my: "my-MM",
    ja: "ja-JP",
    bn: "bn-BD",
  };

  const locale =
    localeMap[i18n.language?.split("-")[0]] || "en-US";

  useEffect(() => {
    dispatch(fetchMyProfile());
  }, [dispatch]);

  useEffect(() => {
    if (!profile) return;

    localStorage.setItem("user", JSON.stringify(profile));
    window.dispatchEvent(new Event("profile-updated"));
  }, [profile]);

  const imageUrl = useMemo(
    () =>
      preview ||
      profile?.profile_image ||
      profile?.profile_url ||
      DEFAULT_AVATAR,
    [preview, profile]
  );

  const joinedDays =
    profile?.days_on_site ?? getDaysOnSite(profile?.date_joined);

  const chooseImage = (event) => {
    const file = event.target.files?.[0];

    if (!file) return;

    setLocalError("");

    if (!file.type.startsWith("image/")) {
      setLocalError(t("profile.imageOnly"));
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setLocalError(t("profile.imageSizeError"));
      return;
    }

    setImageFile(file);
    setPreview(URL.createObjectURL(file));
  };

  const handleSave = async (event) => {
    event.preventDefault();

    setMessage("");
    setLocalError("");

    try {
      const payload = {
        first_name: firstName.trim(),
        last_name: lastName.trim(),
        phonenumber: phone.trim(),
        bio: bio.trim(),
      };

      if (imageFile) {
        payload.profile_image = imageFile;
      }

      await dispatch(saveMyProfile(payload)).unwrap();

      setMessage(t("profile.updateSuccess"));
      setEditing(false);
      setPreview("");
      setImageFile(null);
    } catch (error) {
      const details =
        typeof error === "string"
          ? error
          : Object.entries(error || {})
              .map(
                ([key, value]) =>
                  `${key}: ${
                    Array.isArray(value) ? value.join(" ") : value
                  }`
              )
              .join(" ");

      setLocalError(
        details || t("profile.updateFailed")
      );
    }
  };

  const cancelEdit = () => {
    setEditing(false);
    setLocalError("");
    setPreview("");
    setImageFile(null);
  };

  const genderLabel = (gender) => {
    if (!gender) return t("profile.notSpecified");

    const value = String(gender).toLowerCase();

    const genderKeys = {
      male: "male",
      female: "female",
      other: "other",
    };

    return genderKeys[value]
      ? t(`profile.${genderKeys[value]}`)
      : gender;
  };

  if (loading && !profile) {
    return (
      <div className="profile-page">
        <div className="profile-state">
          <span className="spinner-border text-danger" />
          <p>{t("profile.loading")}</p>
        </div>
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="profile-page">
        <div className="profile-state">
          <i className="fa-solid fa-circle-exclamation" />

          <p>
            {String(apiError || t("profile.loadFailed"))}
          </p>

          <button
            className="profile-primary-btn"
            onClick={() => dispatch(fetchMyProfile())}
          >
            {t("profile.tryAgain")}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="profile-page">
      <div className="profile-page-inner">

        {/* Breadcrumb */}
        <div className="profile-breadcrumb">
          <Link to="/">{t("profile.home")}</Link>

          <i className="fa-solid fa-chevron-right" />

          <span>{t("profile.title")}</span>
        </div>

        {/* Hero */}
        <section className="profile-hero">
          <div className="profile-hero-copy">
            <span className="profile-eyebrow">
              <i className="fa-solid fa-user-check" />
              {" "}{t("profile.account")}
            </span>

            <h1>{t("profile.title")}</h1>

            <p>{t("profile.description")}</p>
          </div>

          <div className="profile-hero-icon">
            <i className="fa-regular fa-id-card" />
          </div>
        </section>

        {/* Alerts */}
        {(message || localError || apiError) && (
          <div
            className={`profile-notice ${
              localError || apiError ? "is-error" : "is-success"
            }`}
            role="status"
          >
            <i
              className={`fa-solid ${
                localError || apiError
                  ? "fa-circle-exclamation"
                  : "fa-circle-check"
              }`}
            />

            <span>
              {localError || (apiError ? String(apiError) : message)}
            </span>
          </div>
        )}

        <div className="profile-layout">

          {/* Sidebar */}
          <aside className="profile-side-card">

            <div className="profile-avatar-wrap">
              <img
                src={imageUrl}
                alt={t("profile.avatarAlt")}
                className="profile-avatar"
                onError={(e) => {
                  e.currentTarget.src = DEFAULT_AVATAR;
                }}
              />

              {editing && (
                <label
                  className="profile-avatar-edit"
                  htmlFor="profile-image-input"
                  title={t("profile.changeImage")}
                >
                  <i className="fa-solid fa-camera" />
                </label>
              )}
            </div>

            {editing && (
              <input
                id="profile-image-input"
                className="profile-file-input"
                type="file"
                accept="image/*"
                onChange={chooseImage}
              />
            )}

            <h2>
              {[profile.first_name, profile.last_name]
                .filter(Boolean)
                .join(" ") || profile.username}
            </h2>

            <p className="profile-username">
              @{profile.username}
            </p>

            <span className="profile-role">
              <i className="fa-solid fa-circle-check" />
              {" "}{profile.role || "USER"}
            </span>

            <div className="profile-side-divider" />

            <div className="profile-member-stat">
              <span>
                <i className="fa-regular fa-calendar-check" />
                {" "}{t("profile.memberSince")}
              </span>

              <strong>
                {formatDate(profile.date_joined, locale)}
              </strong>
            </div>

            <div className="profile-days-stat">
              <strong>
                {joinedDays.toLocaleString(locale)}
              </strong>

              <span>{t("profile.daysWithTOTrip")}</span>
            </div>

            <p className="profile-side-note">
              {t("profile.sideNote")}
            </p>
          </aside>

          {/* Profile details */}
          <section className="profile-details-card">

            <div className="profile-card-heading">
              <div>
                <span className="profile-section-kicker">
                  {t("profile.personalInformation")}
                </span>

                <h2>{t("profile.accountDetails")}</h2>

                <p>{t("profile.accountDescription")}</p>
              </div>

              {!editing && (
                <button
                  className="profile-primary-btn"
                  onClick={() => {
                    setMessage("");
                    setLocalError("");

                    setFirstName(profile.first_name || "");
                    setLastName(profile.last_name || "");
                    setPhone(profile.phonenumber || "");
                    setBio(profile.bio || "");

                    setEditing(true);
                  }}
                >
                  <i className="fa-solid fa-pen" />
                  {" "}{t("profile.editProfile")}
                </button>
              )}
            </div>

            <form onSubmit={handleSave}>
              <div className="profile-fields-grid">

                {/* Username */}
                <div className="profile-field">
                  <label>{t("profile.username")}</label>

                  <div className="profile-readonly">
                    <i className="fa-regular fa-user" />

                    <span>{profile.username || "—"}</span>

                    <small>{t("profile.accountId")}</small>
                  </div>
                </div>

                {/* Email */}
                <div className="profile-field">
                  <label>{t("profile.email")}</label>

                  <div className="profile-readonly">
                    <i className="fa-regular fa-envelope" />

                    <span>
                      {showEmail
                        ? profile.email
                        : maskValue(
                            profile.email,
                            t("profile.notProvided")
                          )}
                    </span>

                    <button
                      type="button"
                      className="profile-reveal-btn"
                      onClick={() => setShowEmail((v) => !v)}
                      aria-label={
                        showEmail
                          ? t("profile.hideEmail")
                          : t("profile.showEmail")
                      }
                    >
                      <i
                        className={`fa-regular ${
                          showEmail ? "fa-eye-slash" : "fa-eye"
                        }`}
                      />
                    </button>
                  </div>
                </div>

                {/* First name */}
                <div className="profile-field">
                  <label>{t("profile.firstName")}</label>

                  {editing ? (
                    <input
                      className="profile-input"
                      value={firstName}
                      onChange={(e) => setFirstName(e.target.value)}
                      maxLength={150}
                      placeholder={t("profile.enterFirstName")}
                    />
                  ) : (
                    <div className="profile-readonly">
                      <i className="fa-regular fa-id-badge" />

                      <span>
                        {profile.first_name || t("profile.notProvided")}
                      </span>
                    </div>
                  )}
                </div>

                {/* Last name */}
                <div className="profile-field">
                  <label>{t("profile.lastName")}</label>

                  {editing ? (
                    <input
                      className="profile-input"
                      value={lastName}
                      onChange={(e) => setLastName(e.target.value)}
                      maxLength={150}
                      placeholder={t("profile.enterLastName")}
                    />
                  ) : (
                    <div className="profile-readonly">
                      <i className="fa-regular fa-id-badge" />

                      <span>
                        {profile.last_name || t("profile.notProvided")}
                      </span>
                    </div>
                  )}
                </div>

                {/* Phone */}
                <div className="profile-field">
                  <label>{t("profile.phoneNumber")}</label>

                  {editing ? (
                    <input
                      className="profile-input"
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      maxLength={20}
                      placeholder={t("profile.enterPhone")}
                    />
                  ) : (
                    <div className="profile-readonly">
                      <i className="fa-solid fa-phone" />

                      <span>
                        {showPhone
                          ? profile.phonenumber || t("profile.notProvided")
                          : maskValue(
                              profile.phonenumber,
                              t("profile.notProvided")
                            )}
                      </span>

                      <button
                        type="button"
                        className="profile-reveal-btn"
                        onClick={() => setShowPhone((v) => !v)}
                        aria-label={
                          showPhone
                            ? t("profile.hidePhone")
                            : t("profile.showPhone")
                        }
                      >
                        <i
                          className={`fa-regular ${
                            showPhone ? "fa-eye-slash" : "fa-eye"
                          }`}
                        />
                      </button>
                    </div>
                  )}
                </div>

                {/* Gender */}
                <div className="profile-field">
                  <label>{t("profile.gender")}</label>

                  <div className="profile-readonly">
                    <i className="fa-solid fa-venus-mars" />

                    <span>{genderLabel(profile.gender)}</span>

                    <small>{t("profile.readOnly")}</small>
                  </div>
                </div>

                {/* Bio */}
                <div className="profile-field profile-field-wide">
                  <label>{t("profile.bio")}</label>

                  {editing ? (
                    <textarea
                      className="profile-input profile-textarea"
                      rows="4"
                      value={bio}
                      onChange={(e) => setBio(e.target.value)}
                      placeholder={t("profile.bioPlaceholder")}
                    />
                  ) : (
                    <div className="profile-bio-value">
                      {profile.bio || t("profile.noBio")}
                    </div>
                  )}
                </div>

                {/* Profile image */}
                {editing && (
                  <div className="profile-field profile-field-wide">
                    <label>{t("profile.profileImage")}</label>

                    <div className="profile-upload-control">
                      <i className="fa-regular fa-image" />

                      <div>
                        <strong>
                          {t("profile.chooseImage")}
                        </strong>

                        <span>
                          {t("profile.imageRequirements")}
                        </span>
                      </div>

                      <label
                        htmlFor="profile-image-input"
                        className="profile-upload-btn"
                      >
                        {t("profile.browse")}
                      </label>
                    </div>
                  </div>
                )}
              </div>

              {/* Form actions */}
              {editing && (
                <div className="profile-form-actions">
                  <button
                    type="button"
                    className="profile-cancel-btn"
                    onClick={cancelEdit}
                    disabled={saving}
                  >
                    {t("profile.cancel")}
                  </button>

                  <button
                    type="submit"
                    className="profile-primary-btn"
                    disabled={saving}
                  >
                    {saving ? (
                      <>
                        <span className="spinner-border spinner-border-sm" />
                        {" "}{t("profile.saving")}
                      </>
                    ) : (
                      <>
                        <i className="fa-solid fa-check" />
                        {" "}{t("profile.saveChanges")}
                      </>
                    )}
                  </button>
                </div>
              )}
            </form>
          </section>
        </div>
      </div>
    </div>
  );
}
