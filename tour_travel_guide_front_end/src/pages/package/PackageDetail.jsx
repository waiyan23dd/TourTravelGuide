import React, { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Link, useParams } from "react-router-dom";
import { useTranslation } from "react-i18next";

import { fetchPackageById } from "../../reducers/PackageSlice";

import "./PackageDetail.css";

const PackageDetail = () => {
  const dispatch = useDispatch();
  const { id } = useParams();
  const { t } = useTranslation();

  const selectedPackage = useSelector(
    (state) => state.package.selectedPackage
  );

  const loading = useSelector(
    (state) => state.package.detailLoading
  );

  const error = useSelector(
    (state) => state.package.detailError
  );

  useEffect(() => {
    dispatch(fetchPackageById(id));
  }, [dispatch, id]);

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

  // Format price
  const formatPrice = (price) => {
    if (price === null || price === undefined || price === "") {
      return t("ui.notAvailable");
    }

    return Number(price).toLocaleString();
  };

  // Get related object name when available
  const getRelationName = (value) => {
    if (!value || typeof value !== "object") {
      return t("ui.detailsNotAvailable");
    }

    return (
      value.name ||
      value.title ||
      value.location_name ||
      t("ui.detailsNotAvailable")
    );
  };

  // Group itinerary by day
  const groupedItinerary = selectedPackage?.itinerary
    ? [...selectedPackage.itinerary]
      .sort((a, b) => {
        if (a.day_number !== b.day_number) {
          return a.day_number - b.day_number;
        }

        return a.visit_order - b.visit_order;
      })
      .reduce((groups, item) => {
        const day = item.day_number;

        if (!groups[day]) {
          groups[day] = [];
        }

        groups[day].push(item);

        return groups;
      }, {})
    : {};

  const totalActivities = selectedPackage?.itinerary?.length || 0;

  // Loading state
  if (loading) {
    return (
      <div className="package-detail-state">
        <i className="fas fa-spinner fa-spin"></i>
        <h2>{t("ui.loadingPackageDetails")}</h2>
        <p>{t("ui.waitTourInfo")}</p>
      </div>
    );
  }

  // Error state
  if (error || !selectedPackage) {
    return (
      <div className="package-detail-state">
        <i className="fas fa-exclamation-circle"></i>

        <h2>{t("ui.packageNotFound")}</h2>

        <p>
          {typeof error === "string"
            ? error
            : t("ui.findPackageFailed")}
        </p>

        <Link to="/packages" className="package-detail-back-button">
          <i className="fas fa-arrow-left"></i>
          {t("ui.backToPackages")}
        </Link>
      </div>
    );
  }

  return (
    <>
      <div>
        <div className="container">
          <div className="package-detail-page">
            <div className="container-fluid package-detail-container">

              {/* Breadcrumb */}
              <div className="package-breadcrumb d-flex align-items-center flex-wrap gap-2 gap-md-3">
                <Link to="/">{t("ui.home")}</Link>
                <i className="fas fa-chevron-right"></i>
                <Link to="/packages">{t("ui.packages")}</Link>
                <i className="fas fa-chevron-right"></i>
                <span>{selectedPackage.name}</span>
              </div>

              {/* Hero Section */}
              <section className="package-hero">
                <div className="package-hero-visual d-flex align-items-end">

                  <div className="package-hero-overlay"></div>

                  <div className="package-hero-decoration">
                    <i className="fas fa-plane"></i>
                  </div>

                  <div className="package-hero-label d-inline-flex align-items-center gap-2">
                    <i className="fas fa-map-marker-alt"></i>
                    {t("ui.tokyoOkayamaTourGuide")}
                  </div>

                  <div className="package-hero-content position-relative">
                    <span className="package-hero-type d-inline-flex align-items-center gap-2">
                      <i className="fas fa-suitcase-rolling"></i>
                      {formatPackageType(selectedPackage.package_type)}
                    </span>

                    <h1>{selectedPackage.name}</h1>

                    <p>
                      {selectedPackage.description ||
                        t("ui.defaultPackageDetailDescription")}
                    </p>

                    <div className="package-hero-meta d-flex flex-wrap gap-3 gap-md-4">
                      <div className="d-flex align-items-center gap-2">
                        <i className="fas fa-calendar-alt"></i>
                        {t("ui.durationDays", {
                          count: selectedPackage.duration_days || 0,
                        })}
                      </div>

                      <div className="d-flex align-items-center gap-2">
                        <i className="fas fa-map-marked-alt"></i>
                        {t("ui.activitiesCount", {
                          count: totalActivities,
                        })}
                      </div>
                    </div>
                  </div>
                </div>
              </section>

              {/* Overview Cards */}
              <section className="package-overview-section">

                <div className="package-section-heading">
                  <span>{t("ui.packageOverview")}</span>
                  <h2>{t("ui.everythingYouNeedToKnow")}</h2>
                  <p>{t("ui.packageOverviewDescription")}</p>
                </div>

                <div className="row g-3 package-overview-grid">

                  <div className="col-12 col-sm-6 col-xl-3">
                    <div className="card package-overview-card h-100">
                      <div className="card-body d-flex align-items-center gap-3">
                        <div className="package-overview-icon flex-shrink-0">
                          <i className="fas fa-calendar-alt"></i>
                        </div>

                        <div>
                          <span>{t("ui.duration")}</span>
                          <h3>
                            {t("ui.durationDays", {
                              count: selectedPackage.duration_days || 0,
                            })}
                          </h3>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="col-12 col-sm-6 col-xl-3">
                    <div className="card package-overview-card h-100">
                      <div className="card-body d-flex align-items-center gap-3">
                        <div className="package-overview-icon flex-shrink-0">
                          <i className="fas fa-suitcase"></i>
                        </div>

                        <div>
                          <span>{t("ui.packageType")}</span>
                          <h3>
                            {formatPackageType(selectedPackage.package_type)}
                          </h3>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="col-12 col-sm-6 col-xl-3">
                    <div className="card package-overview-card h-100">
                      <div className="card-body d-flex align-items-center gap-3">
                        <div className="package-overview-icon flex-shrink-0">
                          <i className="fas fa-map-marker-alt"></i>
                        </div>

                        <div>
                          <span>{t("ui.destinations")}</span>
                          <h3>
                            {t("ui.placesCount", {
                              count: totalActivities,
                            })}
                          </h3>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="col-12 col-sm-6 col-xl-3">
                    <div className="card package-overview-card h-100">
                      <div className="card-body d-flex align-items-center gap-3">
                        <div className="package-overview-icon flex-shrink-0">
                          <i className="fas fa-ticket-alt"></i>
                        </div>

                        <div>
                          <span>{t("ui.activities")}</span>
                          <h3>
                            {t("ui.activitiesCount", {
                              count: totalActivities,
                            })}
                          </h3>
                        </div>
                      </div>
                    </div>
                  </div>

                </div>
              </section>

              {/* Main Content */}
              <div className="row g-4 package-detail-layout">

                {/* Left Content */}
                <main className="col-12 col-lg-8 package-detail-main">

                  {/* About Package */}
                  <section className="package-content-section">

                    <div className="package-content-heading d-flex align-items-center gap-3">
                      <div className="package-heading-icon flex-shrink-0">
                        <i className="fas fa-info-circle"></i>
                      </div>

                      <div>
                        <h2>{t("ui.aboutThisPackage")}</h2>
                        <p>{t("ui.packageAboutDescription")}</p>
                      </div>
                    </div>

                    <div className="card package-about-content">
                      <div className="card-body">
                        <p>
                          {selectedPackage.description ||
                            t("ui.packageDescriptionUnavailable")}
                        </p>
                      </div>
                    </div>
                  </section>

                  {/* Itinerary */}
                  <section className="package-content-section">

                    <div className="package-content-heading d-flex align-items-center gap-3">
                      <div className="package-heading-icon flex-shrink-0">
                        <i className="fas fa-route"></i>
                      </div>

                      <div>
                        <h2>{t("ui.tourItinerary")}</h2>
                        <p>{t("ui.itineraryDescription")}</p>
                      </div>
                    </div>

                    {Object.keys(groupedItinerary).length > 0 ? (
                      <div className="package-timeline">

                        {Object.entries(groupedItinerary).map(
                          ([day, activities]) => (
                            <div
                              className="card package-timeline-day"
                              key={day}
                            >

                              <div className="card-body">

                                <div className="package-timeline-day-header d-flex align-items-center gap-3">

                                  <div className="package-day-badge flex-shrink-0">
                                    {day}
                                  </div>

                                  <div>
                                    <span>{t("ui.yourJourneyLabel")}</span>
                                    <h3>
                                      {t("ui.dayNumber", { day })}
                                    </h3>
                                  </div>

                                  <div className="package-day-count ms-auto">
                                    {t("ui.activitiesCount", {
                                      count: activities.length,
                                    })}
                                  </div>

                                </div>

                                <div className="package-timeline-activities">

                                  {activities.map((item) => (
                                    <div
                                      className="package-timeline-item d-flex gap-3"
                                      key={item.id}
                                    >

                                      <div className="package-timeline-marker flex-shrink-0">
                                        <i className="fas fa-map-pin"></i>
                                      </div>

                                      {/* Bootstrap Destination Card */}
                                      <div className="card package-activity-card flex-grow-1">

                                        <div className="card-body">

                                          <div className="package-activity-top d-flex align-items-center justify-content-between gap-3">

                                            <div>
                                              <span>
                                                {t("ui.stopNumber", {
                                                  number: item.visit_order,
                                                })}
                                              </span>

                                              <h4>
                                                {getRelationName(item.destination) ===
                                                  t("ui.detailsNotAvailable")
                                                  ? t("ui.destinationNumber", {
                                                    number: item.visit_order,
                                                  })
                                                  : getRelationName(
                                                    item.destination
                                                  )}
                                              </h4>
                                            </div>

                                            <i className="fas fa-location-dot"></i>

                                          </div>

                                          {item.notes && (
                                            <p className="package-activity-notes">
                                              {item.notes}
                                            </p>
                                          )}

                                          <div className="package-activity-price d-flex align-items-center flex-wrap gap-2">

                                            <i className="fas fa-ticket-alt"></i>

                                            <span>
                                              {t("ui.admissionPrice")}
                                            </span>

                                            <strong className="ms-auto">
                                              {formatPrice(item.admission_price)}
                                            </strong>

                                          </div>

                                        </div>
                                      </div>

                                    </div>
                                  ))}

                                </div>

                              </div>
                            </div>
                          )
                        )}

                      </div>
                    ) : (
                      <div className="package-empty-itinerary">
                        <i className="fas fa-calendar-times"></i>

                        <h3>{t("ui.itineraryComingSoon")}</h3>

                        <p>{t("ui.itineraryNotAdded")}</p>
                      </div>
                    )}
                  </section>

                  {/* Included Services */}
                  <section className="package-content-section">

                    <div className="package-content-heading d-flex align-items-center gap-3">
                      <div className="package-heading-icon flex-shrink-0">
                        <i className="fas fa-concierge-bell"></i>
                      </div>

                      <div>
                        <h2>{t("ui.packageServices")}</h2>
                        <p>{t("ui.packageServicesDescription")}</p>
                      </div>
                    </div>

                    <div className="row g-3 package-services-grid">

                      <div className="col-12 col-md-4">
                        <div className="card package-service-card h-100">
                          <div className="card-body d-flex align-items-start gap-3">
                            <div className="package-service-icon flex-shrink-0">
                              <i className="fas fa-hotel"></i>
                            </div>

                            <div>
                              <h3>{t("ui.accommodation")}</h3>
                              <p>
                                {getRelationName(selectedPackage.hotel)}
                              </p>
                            </div>
                          </div>
                        </div>
                      </div>

                      <div className="col-12 col-md-4">
                        <div className="card package-service-card h-100">
                          <div className="card-body d-flex align-items-start gap-3">
                            <div className="package-service-icon flex-shrink-0">
                              <i className="fas fa-bus"></i>
                            </div>

                            <div>
                              <h3>{t("ui.transportation")}</h3>
                              <p>
                                {getRelationName(
                                  selectedPackage.transportation
                                )}
                              </p>
                            </div>
                          </div>
                        </div>
                      </div>

                      <div className="col-12 col-md-4">
                        <div className="card package-service-card h-100">
                          <div className="card-body d-flex align-items-start gap-3">
                            <div className="package-service-icon flex-shrink-0">
                              <i className="fas fa-user-tie"></i>
                            </div>

                            <div>
                              <h3>{t("ui.tourGuide")}</h3>
                              <p>
                                {getRelationName(selectedPackage.tour_guide)}
                              </p>
                            </div>
                          </div>
                        </div>
                      </div>

                    </div>
                  </section>

                </main>

                {/* Right Sidebar */}
                <aside className="col-12 col-lg-4 package-detail-sidebar">

                  <div className="card package-summary-card">

                    <div className="card-body">

                      <div className="package-summary-header">
                        <span>{t("ui.yourTourPackage")}</span>
                        <h2>{t("ui.packageSummary")}</h2>
                      </div>

                      <div className="package-summary-duration d-flex align-items-center gap-3">

                        <div className="package-summary-icon flex-shrink-0">
                          <i className="fas fa-calendar-check"></i>
                        </div>

                        <div>
                          <span>{t("ui.tourDuration")}</span>
                          <strong>
                            {t("ui.durationDays", {
                              count: selectedPackage.duration_days || 0,
                            })}
                          </strong>
                        </div>

                      </div>

                      <div className="package-summary-duration d-flex align-items-center gap-3">

                        <div className="package-summary-icon flex-shrink-0">
                          <i className="fas fa-ticket-alt"></i>
                        </div>

                        <div>
                          <span>{t("ui.totalActivities")}</span>
                          <strong>
                            {t("ui.activitiesCount", {
                              count: totalActivities,
                            })}
                          </strong>
                        </div>

                      </div>

                      <div className="package-summary-price">
                        <span>{t("ui.serviceFee")}</span>
                        <h3>{formatPrice(selectedPackage.service_fee)}</h3>
                      </div>

                      <div className="package-summary-status d-flex align-items-center justify-content-between gap-2">

                        <span>{t("ui.packageAvailability")}</span>

                        <strong
                          className={
                            selectedPackage.is_active
                              ? "package-active"
                              : "package-inactive"
                          }
                        >
                          <i className="fas fa-circle"></i>

                          {selectedPackage.is_active
                            ? t("ui.available")
                            : t("ui.unavailable")}
                        </strong>

                      </div>

                      <div className="package-summary-note d-flex align-items-start gap-2">
                        <i className="fas fa-info-circle"></i>
                        <p>{t("ui.packageContactNote")}</p>
                      </div>

                      <Link
                        to="/packages"
                        className="package-back-packages-button d-flex align-items-center justify-content-center gap-2"
                      >
                        <i className="fas fa-arrow-left"></i>
                        {t("ui.browseMorePackages")}
                      </Link>

                    </div>
                  </div>

                  {/* Help Card */}
                  <div className="card package-help-card">

                    <div className="card-body">

                      <div className="package-help-icon">
                        <i className="fas fa-headset"></i>
                      </div>

                      <h3>{t("ui.needMoreInformation")}</h3>

                      <p>{t("ui.packageHelpDescription")}</p>

                      <Link to="/packages">
                        {t("ui.viewAllPackages")}
                        <i className="fas fa-arrow-right"></i>
                      </Link>

                    </div>
                  </div>

                </aside>

              </div>

              {/* Bottom Navigation */}
              <div className="package-detail-bottom">
                <Link to="/packages">
                  <i className="fas fa-arrow-left"></i>
                  {t("ui.backToAllPackages")}
                </Link>
              </div>

            </div>
          </div>
        </div>
      </div>
    </>
  );
};

export default PackageDetail;