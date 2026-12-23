
import React from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import "../../assets/css/Footer.css";

const Footer = () => {
    const { t } = useTranslation();

    return (
        <footer className="footer-section">
            <div className="container py-5">
                <div className="row g-4">

                    {/* Brand */}
                    <div className="col-lg-4 col-md-6">
                        <h4 className="footer-brand">
                            <img
                                src="/img/tot_logo.png"
                                alt="TOT Logo"
                                className="navbar-logo bg-white rounded-pill"
                            />
                        </h4>

                        <p className="footer-description">
                            {t("footer.description")}
                        </p>

                        <div className="footer-socials">
                            <a href="#" aria-label={t("footer.facebook")}>
                                <i className="bi bi-facebook"></i>
                            </a>

                            <a href="#" aria-label={t("footer.instagram")}>
                                <i className="bi bi-instagram"></i>
                            </a>

                            <a href="#" aria-label={t("footer.twitter")}>
                                <i className="bi bi-twitter"></i>
                            </a>

                            <a href="#" aria-label={t("footer.youtube")}>
                                <i className="bi bi-youtube"></i>
                            </a>
                        </div>
                    </div>

                    {/* Quick Links */}
                    <div className="col-lg-2 col-md-6">
                        <h5>{t("footer.quickLinks")}</h5>

                        <ul className="footer-links">
                            <li><Link to="/">{t("footer.home")}</Link></li>
                            <li><Link to="/destinations">{t("footer.destinations")}</Link></li>
                            <li><Link to="/hotels">{t("footer.hotels")}</Link></li>
                            <li><Link to="/planner">{t("footer.planner")}</Link></li>
                            <li><Link to="/favorites">{t("footer.favorites")}</Link></li>
                        </ul>
                    </div>

                    {/* Popular Destinations */}
                    <div className="col-lg-3 col-md-6">
                        <h5>{t("footer.popularDestinations")}</h5>

                        <ul className="footer-links">
                            <li><Link to="/destinations">Tokyo</Link></li>
                            <li><Link to="/destinations">Okayama</Link></li>
                        </ul>
                    </div>

                    {/* Contact */}
                    <div className="col-lg-3 col-md-6">
                        <h5>{t("footer.contactUs")}</h5>

                        <ul className="footer-contact">
                            <li>
                                <i className="bi bi-geo-alt"></i>
                                <span>Tokyo, Japan</span>
                            </li>

                            <li>
                                <i className="bi bi-envelope"></i>
                                <span>info@totrip.com</span>
                            </li>

                            <li>
                                <i className="bi bi-telephone"></i>
                                <span>+81 6887 678</span>
                            </li>

                            <li>
                                <i className="bi bi-clock"></i>
                                <span>Mon - Fri: 9:00 - 18:00</span>
                            </li>
                        </ul>
                    </div>

                </div>
            </div>

            {/* Footer Bottom */}
            <div className="footer-bottom">
                <div className="container">
                    <div className="row align-items-center">

                        <div className="col-md-6">
                            <p className="mb-0">
                                {t("footer.copyright")}
                            </p>
                        </div>

                        <div className="col-md-6 text-md-end">
                            <Link to="/privacy">
                                {t("footer.privacyPolicy")}
                            </Link>

                            <Link to="/terms">
                                {t("footer.termsConditions")}
                            </Link>
                        </div>

                    </div>
                </div>
            </div>
        </footer>
    );
};

export default Footer;
