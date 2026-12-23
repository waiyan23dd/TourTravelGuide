import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { NavLink, Link, useNavigate, useLocation } from "react-router-dom";

import "../../assets/css/Navbar.css";
import { logoutUser } from "../../api/authAPI";

const Navbar = () => {
    const { t, i18n } = useTranslation();
    const navigate = useNavigate();
    const location = useLocation();

    const token = localStorage.getItem("accessToken");
    const [profileOpenAt, setProfileOpenAt] = useState(null);
    const showProfile = profileOpenAt === location.pathname;
    const [user, setUser] = useState(() => JSON.parse(localStorage.getItem("user") || "{}"));

    useEffect(() => {
        const syncProfile = () => setUser(JSON.parse(localStorage.getItem("user") || "{}"));
        window.addEventListener("profile-updated", syncProfile);
        return () => window.removeEventListener("profile-updated", syncProfile);
    }, []);

    const changeLanguage = (language) => {
        i18n.changeLanguage(language);
        localStorage.setItem("language", language);
    };

    const handleLogout = () => {
        logoutUser();
        setProfileOpenAt(null);
        navigate("/login");
    };

    // Reusable active class for main navigation links
    const navLinkClass = ({ isActive }) =>
        `nav-link${isActive ? " active" : ""}`;

    // Reusable active class for profile dropdown links
    const profileLinkClass = ({ isActive }) =>
        `profile-menu-item${isActive ? " active" : ""}`;

    const closeMobileMenu = () => {
        const menu = document.getElementById("navbarMenu");

        if (menu?.classList.contains("show")) {
            window.bootstrap?.Collapse
                ?.getOrCreateInstance(menu)
                ?.hide();
        }
    };

    const handleNavigation = () => {
        setProfileOpenAt(null);
        closeMobileMenu();
    };

    const currentLanguage = i18n.resolvedLanguage || i18n.language;

    const languageLabels = {
        en: "English",
        ja: "日本語",
        mm: "မြန်မာ",
        bn: "বাংলা",
    };

    const languageFlags = {
        en: "fi-gb",
        ja: "fi-jp",
        mm: "fi-mm",
        bn: "fi-bd",
    };

    return (
        <header className="site-header">
            {/* Top Navbar */}
            <div className="top-navbar">
                <div className="container top-navbar-inner">
                    <div className="top-social">
                        <a href="#" aria-label="Facebook">
                            <i className="fab fa-facebook-f"></i>
                        </a>

                        <a href="#" aria-label="Instagram">
                            <i className="fab fa-instagram"></i>
                        </a>
                    </div>

                    {/* Language Selector */}
                    <div className="dropdown language-dropdown">
                        <button
                            className="language-btn dropdown-toggle"
                            type="button"
                            data-bs-toggle="dropdown"
                            aria-expanded="false"
                        >
                            <span
                                className={`fi ${languageFlags[currentLanguage] || languageFlags.en}`}
                            ></span>

                            <span className="ms-2">
                                {languageLabels[currentLanguage] || languageLabels.en}
                            </span>
                        </button>

                        <ul className="dropdown-menu dropdown-menu-end">
                            <li>
                                <button
                                    className="dropdown-item"
                                    onClick={() => changeLanguage("en")}
                                >
                                    <span className="fi fi-gb me-2"></span>
                                    English
                                </button>
                            </li>

                            <li>
                                <button
                                    className="dropdown-item"
                                    onClick={() => changeLanguage("ja")}
                                >
                                    <span className="fi fi-jp me-2"></span>
                                    日本語
                                </button>
                            </li>

                            <li>
                                <button
                                    className="dropdown-item"
                                    onClick={() => changeLanguage("mm")}
                                >
                                    <span className="fi fi-mm me-2"></span>
                                    မြန်မာ
                                </button>
                            </li>

                            <li>
                                <button
                                    className="dropdown-item"
                                    onClick={() => changeLanguage("bn")}
                                >
                                    <span className="fi fi-bd me-2"></span>
                                    বাংলা
                                </button>
                            </li>
                        </ul>
                    </div>
                </div>
            </div>

            {/* Main Navbar */}
            <nav className="navbar navbar-expand-lg navbar-light bg-white main-navbar">
                <div className="container">
                    <Link
                        className="navbar-brand fw-bold logo"
                        to="/"
                        onClick={handleNavigation}
                    >
                        <img
                            src="/img/tot_logo.png"
                            alt="TOT Logo"
                            className="navbar-logo"
                        />
                    </Link>

                    <button
                        className="navbar-toggler"
                        type="button"
                        data-bs-toggle="collapse"
                        data-bs-target="#navbarMenu"
                        aria-controls="navbarMenu"
                        aria-expanded="false"
                        aria-label={t("ui.toggleNavigation")}
                    >
                        <span className="navbar-toggler-icon"></span>
                    </button>

                    <div
                        className="collapse navbar-collapse"
                        id="navbarMenu"
                    >
                        <ul className="navbar-nav mx-auto">
                            <li className="nav-item">
                                <NavLink
                                    className={navLinkClass}
                                    to="/"
                                    end
                                    onClick={handleNavigation}
                                >
                                    {t("navbar.home")}
                                </NavLink>
                            </li>

                            <li className="nav-item">
                                <NavLink
                                    className={navLinkClass}
                                    to="/destinations"
                                    onClick={handleNavigation}
                                >
                                    {t("navbar.destinations")}
                                </NavLink>
                            </li>

                            <li className="nav-item">
                                <NavLink
                                    className={navLinkClass}
                                    to="/hotels"
                                    onClick={handleNavigation}
                                >
                                    {t("navbar.hotels")}
                                </NavLink>
                            </li>

                            {/* <li className="nav-item">
                                <NavLink
                                    className={navLinkClass}
                                    to="/packages"
                                    onClick={handleNavigation}
                                >
                                    {t("navbar.packages")}
                                </NavLink>
                            </li> */}

                            <li className="nav-item">
                                <NavLink
                                    className={navLinkClass}
                                    to="/planner"
                                    onClick={handleNavigation}
                                >
                                    {t("navbar.planner")}
                                </NavLink>
                            </li>
                        </ul>

                        {/* Authentication */}
                        <div className="navbar-auth">
                            {!token ? (
                                <>
                                    <Link
                                        to="/login"
                                        className="btn login-btn"
                                        onClick={handleNavigation}
                                    >
                                        {t("navbar.login")}
                                    </Link>

                                    <Link
                                        to="/register"
                                        className="btn register-btn"
                                        onClick={handleNavigation}
                                    >
                                        {t("navbar.register")}
                                    </Link>
                                </>
                            ) : (
                                <div className="profile-container">
                                    <button
                                        className="profile-toggle"
                                        type="button"
                                        onClick={() =>
                                            setProfileOpenAt(showProfile ? null : location.pathname)
                                        }
                                        aria-expanded={showProfile}
                                        aria-label={t("ui.username")}
                                    >
                                        <img
                                            src={
                                                user.profile_image || user.profile_url ||
                                                "/img/default-user.jpg"
                                            }
                                            alt="Profile"
                                            className="navbar-profile-img"
                                        />
                                    </button>

                                    {showProfile && (
                                        <div className="profile-dropdown">
                                            <div className="profile-header">
                                                <img
                                                    src={
                                                        user.profile_image || user.profile_url ||
                                                        "/img/default-user.jpg"
                                                    }
                                                    alt="Profile"
                                                    className="dropdown-profile-img"
                                                />

                                                <h5>
                                                    {user.nickname ||
                                                        user.username ||
                                                        t("ui.username")}
                                                </h5>

                                                <p>{user.email}</p>
                                            </div>

                                            <div className="profile-menu">
                                                <NavLink
                                                    to="/profile"
                                                    className={profileLinkClass}
                                                    onClick={handleNavigation}
                                                >
                                                    <i className="bi bi-person-circle"></i>
                                                    <span>{t("profile.title")}</span>
                                                    <i className="bi bi-chevron-right ms-auto"></i>
                                                </NavLink>

                                                <NavLink
                                                    to="/change-password"
                                                    className={profileLinkClass}
                                                    onClick={handleNavigation}
                                                >
                                                    <i className="bi bi-key"></i>
                                                    <span>
                                                        {t("ui.changePassword")}
                                                    </span>
                                                    <i className="bi bi-chevron-right ms-auto"></i>
                                                </NavLink>

                                                <NavLink
                                                    to="/my-bookings"
                                                    className={profileLinkClass}
                                                    onClick={handleNavigation}
                                                >
                                                    <i className="bi bi-calendar-check"></i>
                                                    <span>
                                                        {t("ui.myBookings")}
                                                    </span>
                                                    <i className="bi bi-chevron-right ms-auto"></i>
                                                </NavLink>

                                                <NavLink
                                                    to="/favorites"
                                                    className={profileLinkClass}
                                                    onClick={handleNavigation}
                                                >
                                                    <i className="bi bi-heart"></i>
                                                    <span>
                                                        {t("ui.myFavorites")}
                                                    </span>
                                                    <i className="bi bi-chevron-right ms-auto"></i>
                                                </NavLink>

                                                <button
                                                    type="button"
                                                    className="profile-menu-item logout-item"
                                                    onClick={handleLogout}
                                                >
                                                    <i className="bi bi-box-arrow-right"></i>
                                                    <span>
                                                        {t("navbar.logout")}
                                                    </span>
                                                </button>
                                            </div>
                                        </div>
                                    )}
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </nav>
        </header>
    );
};

export default Navbar;