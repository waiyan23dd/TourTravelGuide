import React, { useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";

import { fetchPackages } from "../../reducers/PackageSlice";

import {
    selectPackages,
    selectPackageLoading,
    selectPackageError,
} from "../../selectors/PackageSelector";

import "./Package.css";

const Package = () => {
    const dispatch = useDispatch();
    const navigate = useNavigate();
    const { t } = useTranslation();

    const packages = useSelector(selectPackages) || [];
    const loading = useSelector(selectPackageLoading);
    const error = useSelector(selectPackageError);

    const [searchTerm, setSearchTerm] = useState("");
    const [selectedType, setSelectedType] = useState("ALL");
    const [currentPage, setCurrentPage] = useState(1);

    const packagesPerPage = 6;

    useEffect(() => {
        dispatch(fetchPackages());
    }, [dispatch]);

    // Filter packages
    const filteredPackages = useMemo(() => {
        return packages.filter((pkg) => {
            const search = searchTerm.toLowerCase().trim();

            const matchesSearch =
                pkg.name?.toLowerCase().includes(search) ||
                pkg.description?.toLowerCase().includes(search) ||
                pkg.location?.town?.toLowerCase().includes(search);

            const matchesType =
                selectedType === "ALL" ||
                pkg.package_type === selectedType;

            return matchesSearch && matchesType && pkg.is_active;
        });
    }, [packages, searchTerm, selectedType]);

    // Reset page when search or filter changes
    useEffect(() => {
        setCurrentPage(1);
    }, [searchTerm, selectedType]);

    // Pagination
    const totalPages = Math.ceil(
        filteredPackages.length / packagesPerPage
    );

    const startIndex = (currentPage - 1) * packagesPerPage;

    const currentPackages = filteredPackages.slice(
        startIndex,
        startIndex + packagesPerPage
    );

    const handlePageChange = (page) => {
        if (page >= 1 && page <= totalPages) {
            setCurrentPage(page);

            window.scrollTo({
                top:
                    document.querySelector(
                        ".package-results-heading"
                    )?.offsetTop - 30 || 0,
                behavior: "smooth",
            });
        }
    };

    // Navigate to package detail
    const handleViewDetails = (packageId) => {
        navigate(`/packages/${packageId}`);
    };

    // Format package type
    const formatPackageType = (type) => {
        if (!type) return t("ui.tourPackage");

        if (type === "SELF_GUIDED") {
            return t("ui.selfGuided");
        }

        return type
            .replaceAll("_", " ")
            .toLowerCase()
            .replace(/\b\w/g, (char) => char.toUpperCase());
    };

    // Get transportation information
    const getTransportation = (transportation) => {
        if (!transportation) return t("ui.noTransportation");

        if (typeof transportation === "object") {
            return (
                transportation.type_display ||
                transportation.type ||
                t("ui.transportationIncluded")
            );
        }

        return t("ui.transportationIncluded");
    };

    // Get hotel information
    const getHotel = (hotel) => {
        if (!hotel) return t("ui.noHotel");

        if (typeof hotel === "object") {
            return (
                hotel.name ||
                hotel.hotel_name ||
                t("ui.hotelIncluded")
            );
        }

        return t("ui.hotelIncluded");
    };

    // Get destinations
    const getDestinations = (itinerary) => {
        if (!Array.isArray(itinerary) || itinerary.length === 0) {
            return [];
        }

        return itinerary
            .map((item) => {
                if (item.destination_name) {
                    return item.destination_name;
                }

                if (typeof item.destination === "object") {
                    return (
                        item.destination?.name ||
                        item.destination?.destination_name
                    );
                }

                return null;
            })
            .filter(Boolean);
    };

    // Loading state
    if (loading && packages.length === 0) {
        return (
            <div className="package-message">
                <div className="package-loading-spinner"></div>
                <h2>{t("ui.loadingPackages")}</h2>
                <p>{t("ui.waitPackages")}</p>
            </div>
        );
    }

    // Error state
    if (error && packages.length === 0) {
        return (
            <div className="package-message">
                <i className="fas fa-exclamation-circle"></i>

                <h2>{t("ui.unableLoadPackages")}</h2>

                <p>
                    {typeof error === "string"
                        ? error
                        : t("ui.somethingWentWrong")}
                </p>

                <button
                    onClick={() => dispatch(fetchPackages())}
                    className="package-retry-button"
                >
                    <i className="fas fa-redo"></i>
                    {t("ui.tryAgain")}
                </button>
            </div>
        );
    }

    return (
        <div className="package-background">
            <div className="container">
                <div className="package-page">
                    <div className="package-container">

                        {/* Page Header */}
                        <section className="package-page-header">
                            <div className="package-header-content">
                                <span className="package-subtitle">
                                    <i className="fas fa-torii-gate"></i>
                                    {t("ui.tokyoOkayamaExperience")}
                                </span>

                                <h1>{t("ui.discoverBeautyJapan")}</h1>

                                <p>
                                    {t("ui.packageHeroDescription")}
                                </p>

                                <div className="package-header-location">
                                    <span>
                                        <i className="fas fa-map-marker-alt"></i>
                                        {t("ui.tokyo")}
                                    </span>

                                    <span className="header-divider"></span>

                                    <span>
                                        <i className="fas fa-map-marker-alt"></i>
                                        {t("ui.okayama")}
                                    </span>
                                </div>
                            </div>

                            <div className="package-header-decoration">
                                <div className="package-header-circle">
                                    <i className="fas fa-torii-gate"></i>
                                </div>

                                <span className="package-header-decoration-text">
                                    {t("ui.japanTravelCollection")}
                                </span>
                            </div>
                        </section>

                        {/* Search and Filter */}
                        <section className="package-filter-section">
                            <div className="package-search-box">
                                <i className="fas fa-search"></i>

                                <input
                                    type="text"
                                    placeholder={t(
                                        "ui.searchPackagesPlaceholder"
                                    )}
                                    value={searchTerm}
                                    onChange={(e) =>
                                        setSearchTerm(e.target.value)
                                    }
                                />

                                {searchTerm && (
                                    <button
                                        type="button"
                                        onClick={() =>
                                            setSearchTerm("")
                                        }
                                        className="package-search-clear"
                                        aria-label={t("ui.clearSearch")}
                                    >
                                        <i className="fas fa-times"></i>
                                    </button>
                                )}
                            </div>

                            <div className="package-filter-buttons">
                                <button
                                    className={
                                        selectedType === "ALL"
                                            ? "active"
                                            : ""
                                    }
                                    onClick={() =>
                                        setSelectedType("ALL")
                                    }
                                >
                                    <i className="fas fa-th-large"></i>
                                    {t("ui.allPackages")}
                                </button>

                                <button
                                    className={
                                        selectedType === "SELF_GUIDED"
                                            ? "active"
                                            : ""
                                    }
                                    onClick={() =>
                                        setSelectedType(
                                            "SELF_GUIDED"
                                        )
                                    }
                                >
                                    <i className="fas fa-walking"></i>
                                    {t("ui.selfGuided")}
                                </button>
                            </div>
                        </section>

                        {/* Results Heading */}
                        <section className="package-results-heading">
                            <div>
                                <span className="package-section-label">
                                    {t("ui.planYourNextJourney")}
                                </span>

                                <h2>
                                    {t("ui.availableTourPackages")}
                                </h2>

                                <p>
                                    {t("ui.packageResultsDescription")}
                                </p>
                            </div>

                            <span className="package-results-count">
                                <i className="fas fa-suitcase"></i>

                                {t(
                                    filteredPackages.length === 1
                                        ? "ui.packageFound"
                                        : "ui.packagesFound",
                                    {
                                        count: filteredPackages.length,
                                    }
                                )}
                            </span>
                        </section>

                        {/* Bootstrap Package Grid */}
                        {currentPackages.length > 0 ? (
                            <div className="row package-grid g-4">
                                {currentPackages.map((pkg) => {
                                    const destinations =
                                        getDestinations(pkg.itinerary);

                                    return (
                                        <div
                                            className="col-12 col-md-6 col-xl-4 package-column"
                                            key={pkg.id}
                                        >
                                            <article className="package-card">

                                                {/* Card Image */}
                                                <div className="package-card-image">
                                                    <div className="package-image-placeholder">
                                                        <i className="fas fa-mountain"></i>

                                                        <span>
                                                            {pkg.name}
                                                        </span>
                                                    </div>

                                                    <span className="package-type-badge">
                                                        {formatPackageType(
                                                            pkg.package_type
                                                        )}
                                                    </span>

                                                    <div className="package-image-overlay">
                                                        <span>
                                                            <i className="fas fa-map-marker-alt"></i>

                                                            {pkg.location?.town ||
                                                                t(
                                                                    "ui.locationNotSpecified"
                                                                )}
                                                        </span>
                                                    </div>
                                                </div>

                                                {/* Card Content */}
                                                <div className="package-card-content">
                                                    <div className="package-card-title">
                                                        <h3>
                                                            {pkg.name}
                                                        </h3>

                                                        <span className="package-duration">
                                                            <i className="far fa-clock"></i>

                                                            {t(
                                                                "ui.durationDays",
                                                                {
                                                                    count:
                                                                        pkg.duration_days ||
                                                                        0,
                                                                }
                                                            )}
                                                        </span>
                                                    </div>

                                                    <p className="package-description">
                                                        {pkg.description ||
                                                            t(
                                                                "ui.defaultPackageDescription"
                                                            )}
                                                    </p>

                                                    {/* Package Information */}
                                                    <div className="package-card-info">

                                                        {/* Location */}
                                                        <div className="package-info-item">
                                                            <span className="package-info-icon">
                                                                <i className="fas fa-map-marker-alt"></i>
                                                            </span>

                                                            <div>
                                                                <small>
                                                                    {t(
                                                                        "ui.location"
                                                                    )}
                                                                </small>

                                                                <span>
                                                                    {pkg.location?.town ||
                                                                        t(
                                                                            "ui.notSpecified"
                                                                        )}
                                                                </span>
                                                            </div>
                                                        </div>

                                                        {/* Accommodation */}
                                                        <div className="package-info-item">
                                                            <span className="package-info-icon">
                                                                <i className="fas fa-hotel"></i>
                                                            </span>

                                                            <div>
                                                                <small>
                                                                    {t(
                                                                        "ui.accommodation"
                                                                    )}
                                                                </small>

                                                                <span>
                                                                    {getHotel(
                                                                        pkg.hotel
                                                                    )}
                                                                </span>
                                                            </div>
                                                        </div>

                                                        {/* Transportation */}
                                                        <div className="package-info-item">
                                                            <span className="package-info-icon">
                                                                <i className="fas fa-bus"></i>
                                                            </span>

                                                            <div>
                                                                <small>
                                                                    {t(
                                                                        "ui.transportation"
                                                                    )}
                                                                </small>

                                                                <span>
                                                                    {getTransportation(
                                                                        pkg.transportation
                                                                    )}
                                                                </span>
                                                            </div>
                                                        </div>

                                                        {/* Destinations */}
                                                        <div className="package-info-item">
                                                            <span className="package-info-icon">
                                                                <i className="fas fa-map-marked-alt"></i>
                                                            </span>

                                                            <div>
                                                                <small>
                                                                    {t(
                                                                        "ui.destinations"
                                                                    )}
                                                                </small>

                                                                <span>
                                                                    {destinations.length > 0
                                                                        ? destinations.join(
                                                                              ", "
                                                                          )
                                                                        : t(
                                                                              "ui.noDestinationsAdded"
                                                                          )}
                                                                </span>
                                                            </div>
                                                        </div>
                                                    </div>

                                                    {/* Card Footer */}
                                                    <div className="package-card-footer">
                                                        <button
                                                            onClick={() =>
                                                                handleViewDetails(
                                                                    pkg.id
                                                                )
                                                            }
                                                        >
                                                            {t(
                                                                "ui.viewPackageDetails"
                                                            )}

                                                            <span>
                                                                <i className="fas fa-arrow-right"></i>
                                                            </span>
                                                        </button>
                                                    </div>
                                                </div>
                                            </article>
                                        </div>
                                    );
                                })}
                            </div>
                        ) : (
                            /* Empty State */
                            <div className="package-empty-state">
                                <div className="package-empty-icon">
                                    <i className="fas fa-search"></i>
                                </div>

                                <h3>
                                    {t("ui.noPackagesFound")}
                                </h3>

                                <p>
                                    {t("ui.noPackagesMatchSearch")}
                                </p>

                                <button
                                    onClick={() => {
                                        setSearchTerm("");
                                        setSelectedType("ALL");
                                        setCurrentPage(1);
                                    }}
                                >
                                    <i className="fas fa-redo"></i>
                                    {t("ui.clearFilters")}
                                </button>
                            </div>
                        )}

                        {/* Pagination */}
                        {totalPages > 1 && (
                            <div className="package-pagination">
                                <button
                                    className="pagination-arrow"
                                    onClick={() =>
                                        handlePageChange(
                                            currentPage - 1
                                        )
                                    }
                                    disabled={currentPage === 1}
                                >
                                    <i className="fas fa-chevron-left"></i>
                                    {t("ui.previousPage")}
                                </button>

                                <div className="pagination-numbers">
                                    {Array.from(
                                        { length: totalPages },
                                        (_, index) => index + 1
                                    ).map((page) => (
                                        <button
                                            key={page}
                                            className={
                                                currentPage === page
                                                    ? "active"
                                                    : ""
                                            }
                                            onClick={() =>
                                                handlePageChange(page)
                                            }
                                        >
                                            {page}
                                        </button>
                                    ))}
                                </div>

                                <button
                                    className="pagination-arrow"
                                    onClick={() =>
                                        handlePageChange(
                                            currentPage + 1
                                        )
                                    }
                                    disabled={
                                        currentPage === totalPages
                                    }
                                >
                                    {t("ui.nextPage")}
                                    <i className="fas fa-chevron-right"></i>
                                </button>
                            </div>
                        )}

                        {/* Pagination Information */}
                        {filteredPackages.length > 0 && (
                            <div className="package-pagination-info">
                                {t("ui.showingPackages", {
                                    start: startIndex + 1,
                                    end: Math.min(
                                        startIndex +
                                            packagesPerPage,
                                        filteredPackages.length
                                    ),
                                    total: filteredPackages.length,
                                })}
                            </div>
                        )}

                    </div>
                </div>
            </div>
        </div>
    );
};

export default Package;