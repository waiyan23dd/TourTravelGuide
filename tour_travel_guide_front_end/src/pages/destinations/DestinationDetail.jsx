import { useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import axios from "axios";

import { fetchHotels } from "../../reducers/HotelSlice";

import {
  selectHotels,
  selectHotelLoading,
  selectHotelError,
} from "../../selectors/HotelSelector";

import { fetchDestinationById } from "../../reducers/DestinationSlice";

import {
  selectSelectedDestination,
  selectDestinationDetailLoading,
  selectDestinationDetailError,
} from "../../selectors/DestinationSelector";

import "./DestinationDetail.css";

const API_URL =import.meta.env.VITE_API_URL || "";

function DestinationDetail() {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const { id } = useParams();
  const dispatch = useDispatch();

  const hotels = useSelector(selectHotels);
  const hotelsLoading = useSelector(selectHotelLoading);
  const hotelsError = useSelector(selectHotelError);

  const [reviews, setReviews] = useState([]);
  const [reviewsLoading, setReviewsLoading] = useState(false);
  const [showReviewForm, setShowReviewForm] = useState(false);
  const [showDescription, setShowDescription] = useState(false);
  const [selectedImage, setSelectedImage] = useState(null);

  const [reviewDraft, setReviewDraft] = useState({
    stars: 5,
    comment: "",
  });

  const [reviewSubmitting, setReviewSubmitting] = useState(false);
  const [reviewError, setReviewError] = useState("");

  const destination = useSelector(selectSelectedDestination);
  const loading = useSelector(selectDestinationDetailLoading);
  const error = useSelector(selectDestinationDetailError);

  useEffect(() => {
    dispatch(fetchDestinationById(id));
  }, [dispatch, id]);

useEffect(() => {
  dispatch(fetchHotels());
}, [dispatch]);

  const getImageUrl = (url) => {
    if (!url) return "/img/default_destination.png";

    if (url.startsWith("http")) return url;

    return `${API_URL}${url}`;
  };
  const openImageModal = (src, alt) => {
  setSelectedImage({ src, alt });
};

const closeImageModal = () => {
  setSelectedImage(null);
};

useEffect(() => {
  if (!selectedImage) return;

  const handleKeyDown = (e) => {
    if (e.key === "Escape") {
      closeImageModal();
    }
  };

  document.body.style.overflow = "hidden";
  window.addEventListener("keydown", handleKeyDown);

  return () => {
    document.body.style.overflow = "";
    window.removeEventListener("keydown", handleKeyDown);
  };
}, [selectedImage]);

  const normalizeExternalUrl = (value) => {
    if (!value || typeof value !== "string") return "";

    const markdownMatch = value.match(/\]\((https?:\/\/[^)]+)\)/);
    const plainMatch = value.match(/https?:\/\/[^\s)]+/);

    const url = markdownMatch?.[1] || plainMatch?.[0] || "";

    return /^https?:\/\//i.test(url) ? url : "";
  };

  useEffect(() => {
    if (!id) return;

    const fetchReviews = async () => {
      setReviewsLoading(true);

      try {
        const response = await axios.get(`${API_URL}/api/reviews/`, {
          params: {
            destination: id,
          },
        });

        const data = Array.isArray(response.data)
          ? response.data
          : response.data.results || [];

        setReviews(data);
      } catch (err) {
        console.error("Error fetching destination reviews:", err);
        setReviews([]);
      } finally {
        setReviewsLoading(false);
      }
    };

    fetchReviews();
  }, [id]);

  const {
    images,
    categories,
    seasons,
    events,
    location,
    region,
    openingHours,
    categoryNames,
    seasonNames,
    locationUrl,
    workingDays,
    visitDuration,
    admissionFee,
  } = useMemo(() => {
    const images = destination?.images || [];
    const categories = destination?.categories || [];
    const seasons = destination?.seasons || [];
    const events = destination?.events || [];

    const { street, city } = destination?.location ?? {};

    const location =
      [street, city].filter(Boolean).join(", ") ||
      t("ui.notAvailable");

    const region =
      destination?.location?.region?.name ||
      t("ui.notAvailable");

    const openingHours = destination?.opening_time
      ? `${destination.opening_time.slice(0, 5)} - ${
          destination.closing_time
            ? destination.closing_time.slice(0, 5)
            : "N/A"
        }`
      : t("ui.notAvailable");

    const categoryNames = categories
      .map((item) => item.name)
      .join(", ");

    const seasonNames = seasons
      .map((item) => item.name)
      .join(", ");

    const locationUrl = normalizeExternalUrl(destination?.url);

    const workingDays =
      destination?.working_days || t("ui.notAvailable");

    const visitDuration =
      destination?.visit_duration != null
        ? `${destination.visit_duration} hours`
        : t("ui.notAvailable");

    const admissionFee =
      destination?.admission_fee?.price_per_person != null
        ? `${destination.admission_fee.price_per_person}`
        : t("ui.notAvailable");

    return {
      images,
      categories,
      seasons,
      events,
      location,
      region,
      openingHours,
      categoryNames,
      seasonNames,
      locationUrl,
      workingDays,
      visitDuration,
      admissionFee,
    };
  }, [destination, t]);

const nearbyHotels = useMemo(() => {
  const destinationCity = destination?.location?.city
    ?.trim()
    .toLowerCase();

  if (!destinationCity || !Array.isArray(hotels)) {
    return [];
  }

  return hotels.filter((hotel) => {
    const hotelCity = hotel.location?.city
      ?.trim()
      .toLowerCase();

    return hotelCity === destinationCity;
  });
}, [destination, hotels]);

  const handleOpenReviewForm = () => {
    const token = localStorage.getItem("accessToken");

    if (!token) {
      navigate("/login");
      return;
    }

    setShowReviewForm(true);
    setReviewError("");
  };

  const handleCloseReviewForm = () => {
    setShowReviewForm(false);
    setReviewError("");
  };

  const handleReviewDraftChange = (field, value) => {
    setReviewDraft((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  const handleSubmitReview = async () => {
    const token = localStorage.getItem("accessToken");

    if (!token) {
      navigate("/login");
      return;
    }

    if (!reviewDraft.stars || reviewDraft.stars < 1) {
      setReviewError(t("ui.selectStarRating"));
      return;
    }

    if (!reviewDraft.comment.trim()) {
      setReviewError(t("ui.enterReview"));
      return;
    }

    setReviewSubmitting(true);
    setReviewError("");

    try {
      const response = await axios.post(
        `${API_URL}/api/reviews/`,
        {
          destination: destination.id,
          stars: Number(reviewDraft.stars),
          comment: reviewDraft.comment.trim(),
        },
        {
          headers: {
            "Content-Type": "application/json",
            Accept: "application/json",
            Authorization: `Bearer ${token}`,
          },
        }
      );

      setReviews((prev) => [response.data, ...prev]);

      setReviewDraft({
        stars: 5,
        comment: "",
      });

      setShowReviewForm(false);
    } catch (err) {
      console.error("Error submitting destination review:", err);

      const data = err.response?.data;

      const errorMessage =
        typeof data === "string"
          ? data
          : data
            ? Object.entries(data)
                .map(([key, value]) => {
                  const message = Array.isArray(value)
                    ? value.join(", ")
                    : String(value);

                  return `${key}: ${message}`;
                })
                .join(" | ")
            : t("ui.submitReviewFailed");

      setReviewError(errorMessage);
    } finally {
      setReviewSubmitting(false);
    }
  };

  const averageRating =
    reviews.length > 0
      ? (
          reviews.reduce(
            (total, review) =>
              total + Number(review.stars || 0),
            0
          ) / reviews.length
        ).toFixed(1)
      : "0.0";

  if (loading) {
    return (
      <div className="destination-detail-message">
        <i className="fa-solid fa-spinner fa-spin"></i>
        <p>{t("ui.loadingDestination")}</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="destination-detail-message">
        <h2>{t("ui.failedLoadDestination")}</h2>
        <Link to="/destinations">
          {t("ui.backToDestinations")}
        </Link>
      </div>
    );
  }

  if (!destination) {
    return (
      <div className="destination-detail-message">
        <h2>{t("ui.destinationNotFound")}</h2>
        <Link to="/destinations">
          {t("ui.backToDestinations")}
        </Link>
      </div>
    );
  }

  return (
    <div className="container">
      <div className="destination-detail-page">
        <div className="destination-detail-container">

          {/* BREADCRUMB */}
          <nav className="destination-breadcrumb">
            <Link to="/">{t("ui.home")}</Link>

            <i className="fa-solid fa-chevron-right"></i>

            <Link to="/destinations">
              {t("navbar.destinations")}
            </Link>

            <i className="fa-solid fa-chevron-right"></i>

            <span className="breadcrumb-current">
              {destination.name}
            </span>
          </nav>

          {/* BACK BUTTON */}
          <Link
            to="/destinations"
            className="destination-back-link"
          >
            <i className="fa-solid fa-arrow-left"></i>
            {t("ui.backToDestinations")}
          </Link>

          {/* HERO */}
          <section className="destination-detail-hero">

            <div className="destination-detail-image">
              {images.length > 0 ? (
                <img
                src={getImageUrl(images[0].image)}
                alt={destination.name}
                className="destination-clickable-image"
                onClick={() =>
                  openImageModal(
                    getImageUrl(images[0].image),
                    destination.name
                  )
                }
                onError={(e) => {
                  e.currentTarget.onerror = null;
                  e.currentTarget.src = "/img/default_destination.png";
                }}
              />
              ) : (
                <div className="detail-image-placeholder">
                  <i className="fa-solid fa-image"></i>
                  <span>{t("ui.noImageAvailable")}</span>
                </div>
              )}
            </div>

            <div className="destination-detail-summary">

              <span className="destination-detail-location">
                <i className="fa-solid fa-location-dot"></i>
                {location}, {region}
              </span>

              <h1>{destination.name}</h1>

              <div className="destination-detail-categories">
                {categories.map((category) => (
                  <span
                    key={category.id}
                    className="destination-detail-category"
                  >
                    {category.name}
                  </span>
                ))}
              </div>

            </div>
          </section>

          {/* FULL-WIDTH PHOTO GALLERY */}
          {images.length > 0 && (
            <section className="detail-section destination-gallery-section">

              <div className="detail-section-heading">
                <h2>
                  <i className="fa-regular fa-images"></i>
                  {t("ui.photoGallery")}
                </h2>

                <span>
                  {t("ui.photoCount", {
                    count: images.length,
                  })}
                </span>
              </div>

              <div className="destination-gallery">
                {images.map((image, index) => (
                  <div
                    className="gallery-image"
                    key={image.id || index}
                  >
                   <img
                      src={getImageUrl(image.image)}
                      alt={`${destination.name} ${index + 1}`}
                      loading="lazy"
                      className="destination-clickable-image"
                      onClick={() =>
                        openImageModal(
                          getImageUrl(image.image),
                          `${destination.name} ${index + 1}`
                        )
                      }
                      onError={(e) => {
                        e.currentTarget.onerror = null;
                        e.currentTarget.src = "/img/default_destination.png";
                      }}
                    />
                  </div>
                ))}
              </div>

            </section>
          )}

          {/* =====================================
              DESTINATION INFORMATION + QUICK INFO
          ====================================== */}

          <div className="destination-detail-content">

            {/* LEFT COLUMN - DESTINATION INFORMATION */}
            <main className="destination-detail-main">

              <section className="detail-section destination-information-section">

                <div className="detail-section-heading">
                  <h2>
                    <i className="fa-solid fa-circle-info"></i>
                    {t("ui.destinationInformation")}
                  </h2>
                </div>

                <div className="destination-information-grid">

                  <div className="destination-info-box">
                    <div className="destination-info-icon">
                      <i className="fa-solid fa-location-dot"></i>
                    </div>
                    <div>
                      <span>{t("ui.location")}</span>
                      <strong>{location}</strong>
                    </div>
                  </div>

                  <div className="destination-info-box">
                    <div className="destination-info-icon">
                      <i className="fa-solid fa-map"></i>
                    </div>
                    <div>
                      <span>{t("ui.region")}</span>
                      <strong>{region}</strong>
                    </div>
                  </div>

                  <div className="destination-info-box">
                    <div className="destination-info-icon">
                      <i className="fa-regular fa-clock"></i>
                    </div>
                    <div>
                      <span>{t("ui.openingHours")}</span>
                      <strong>{openingHours}</strong>
                    </div>
                  </div>

                  <div className="destination-info-box">
                    <div className="destination-info-icon">
                      <i className="fa-regular fa-calendar"></i>
                    </div>
                    <div>
                      <span>{t("ui.bestSeasons")}</span>
                      <strong>
                        {seasonNames || t("ui.notAvailable")}
                      </strong>
                    </div>
                  </div>

                  <div className="destination-info-box">
                    <div className="destination-info-icon">
                      <i className="fa-solid fa-tags"></i>
                    </div>
                    <div>
                      <span>{t("ui.categories")}</span>
                      <strong>
                        {categoryNames || t("ui.notAvailable")}
                      </strong>
                    </div>
                  </div>

                  <div className="destination-info-box">
                    <div className="destination-info-icon">
                      <i className="fa-solid fa-calendar-week"></i>
                    </div>
                    <div>
                      <span>{t("ui.workingDays")}</span>
                      <strong>{workingDays}</strong>
                    </div>
                  </div>

                  <div className="destination-info-box">
                    <div className="destination-info-icon">
                      <i className="fa-solid fa-hourglass-half"></i>
                    </div>
                    <div>
                      <span>{t("ui.visitDuration")}</span>
                      <strong>{visitDuration}</strong>
                    </div>
                  </div>

                  <div className="destination-info-box">
                    <div className="destination-info-icon">
                      <i className="fa-solid fa-ticket"></i>
                    </div>
                    <div>
                      <span>{t("ui.admissionFee")}</span>
                      <strong>{admissionFee}</strong>
                    </div>
                  </div>

                </div>
              </section>

            </main>

            {/* RIGHT COLUMN - QUICK INFORMATION */}
            <aside className="destination-detail-sidebar">

              <div className="detail-info-card">

                <h2>
                  <i className="fa-solid fa-star"></i>
                  {t("ui.quickInfo")}
                </h2>

               
<div className="detail-info-item destination-map-item mb-3">
  

  <div className="destination-map-content">
    
    <span><i className="fa-solid fa-location-dot"></i> {t("ui.location")}</span>
    <strong>{location}</strong>

    {/* Embedded Google Map */}
    <div className="destination-google-map">
      <iframe
        title={`Map of ${location}`}
        src={`https://www.google.com/maps?q=${encodeURIComponent(location)}&output=embed`}
        width="100%"
        height="220"
        style={{ border: 0 }}
        loading="lazy"
        referrerPolicy="no-referrer-when-downgrade"
        allowFullScreen
      />
    </div>
  </div>
</div>
                

                <Link
                  to="/planner"
                  className="detail-plan-button"
                >
                  <i className="fa-solid fa-location-dot"></i>
                  {t("ui.planYourTrip")}
                </Link>

              </div>
            </aside>

          </div>

          {/* EVENTS - BELOW INFORMATION AND QUICK INFO */}
          {events.length > 0 && (
            <section className="detail-section destination-events-section">

              <h2>
                <i className="fa-regular fa-calendar-days"></i>
                {t("ui.events")}
              </h2>

              <div className="detail-events">
                {events.map((event) => (
                  <div
                    className="detail-event"
                    key={event.id}
                  >
                    <i className="fa-solid fa-calendar-check"></i>
                    <span>{event.name}</span>
                  </div>
                ))}
              </div>

            </section>
          )}

          {/* FULL-WIDTH ABOUT DESTINATION */}
          <section className="destination-about-section">

            <div className="about-section-heading">

              <div className="about-heading-icon">
                <i className="fa-solid fa-book-open"></i>
              </div>

              <div>
                <h2>{t("ui.aboutThisDestination")}</h2>
                <span>
                  {t("ui.destinationStory")}
                </span>
              </div>

            </div>

            <div
              className={`destination-description ${
                showDescription ? "expanded" : "collapsed"
              }`}
            >
              {destination.description ||
                t("ui.noDescriptionAvailable")}
            </div>

            {destination.description && (
              <button
                type="button"
                className="destination-read-more-btn"
                onClick={() =>
                  setShowDescription((prev) => !prev)
                }
              >
                {showDescription ? t("ui.readLess")
                  : t("ui.readMore")}
                <i
                  className={`fa-solid ${
                    showDescription
                      ? "fa-chevron-up"
                      : "fa-chevron-down"
                  }`}
                ></i>
              </button>
            )}

          </section>

{/* =====================================
    NEARBY HOTELS
====================================== */}
<section className="detail-section destination-nearby-hotels">

  <div className="detail-section-heading nearby-hotels-heading">
    <div>
      <h2>
        <i className="fa-solid fa-hotel"></i>
        {t("ui.nearbyHotels")}
      </h2>

      <p>{t("ui.nearbyHotelsDescription")}</p>
    </div>

    {nearbyHotels.length > 0 && (
      <span className="nearby-hotels-count">
        {nearbyHotels.length} {t("ui.hotelsFound")}
      </span>
    )}
  </div>

  {hotelsLoading ? (
    <div className="nearby-hotels-message">
      <i className="fa-solid fa-spinner fa-spin"></i>
      <span>{t("ui.loadingNearbyHotels")}</span>
    </div>
  ) : hotelsError ? (
    <div className="nearby-hotels-message">
      <i className="fa-solid fa-circle-exclamation"></i>
      <span>{t("ui.failedLoadNearbyHotels")}</span>
    </div>
  ) : nearbyHotels.length === 0 ? (
    <div className="nearby-hotels-empty">
      <i className="fa-solid fa-hotel"></i>
      <h3>{t("ui.noNearbyHotels")}</h3>
      <p>
        {t("ui.noNearbyHotelsDescription", {
          city: destination.location?.city || "",
        })}
      </p>
    </div>
  ) : (
    <div className="nearby-hotels-grid">

      {nearbyHotels.map((hotel) => {
        const hotelImage = hotel.images?.[0]?.image;

        const hotelImageUrl = hotelImage
          ? hotelImage.startsWith("http")
            ? hotelImage
            : `${API_URL}${hotelImage.startsWith("/") ? "" : "/"}${hotelImage}`
          : "/img/default_hotel.jpg";

        const hotelLocation = [
          hotel.location?.street,
          hotel.location?.city,
          hotel.location?.region?.name,
        ]
          .filter(Boolean)
          .join(", ");

        return (
          <article
            className="nearby-hotel-card"
            key={hotel.id}
          >
            <div className="nearby-hotel-image">
              <img
                src={hotelImageUrl}
                alt={hotel.name}
                loading="lazy"
                onError={(e) => {
                  e.currentTarget.onerror = null;
                  e.currentTarget.src = "/img/default_hotel.jpg";
                }}
              />

              <span className="nearby-hotel-location-badge">
                <i className="fa-solid fa-location-dot"></i>
                {hotel.location?.city}
              </span>
            </div>

            <div className="nearby-hotel-info">
              <h3>{hotel.name}</h3>

              <p className="nearby-hotel-address">
                <i className="fa-solid fa-map-marker-alt"></i>
                {hotelLocation || t("ui.locationUnavailable")}
              </p>

              {hotel.description && (
                <p className="nearby-hotel-description">
                  {hotel.description}
                </p>
              )}

              <button
                type="button"
                className="nearby-hotel-view-btn"
                onClick={() => navigate(`/hotels/${hotel.id}`)}
              >
                {t("ui.viewHotelDetails")}
                <i className="fa-solid fa-arrow-right"></i>
              </button>
            </div>
          </article>
        );
      })}

    </div>
  )}

</section>

{/* CUSTOMER REVIEWS - TWO COLUMNS */}

          {/* CUSTOMER REVIEWS - TWO COLUMNS */}
          <section className="destination-reviews-section">

            <div className="destination-reviews-heading">

              <div>
                <h2>{t("ui.guestReviews")}</h2>
                <p>{t("ui.userReviewsDescription")}</p>
              </div>

              <span className="destination-review-count">
                {reviews.length} {t("ui.reviews")}
              </span>

            </div>

            <div className="destination-reviews-grid">

              {/* LEFT COLUMN - WRITE REVIEW */}
              <div className="destination-review-write-column">

                <div className="destination-review-column-heading">
                  <i className="fa-solid fa-pen-to-square"></i>
                  <h3>{t("ui.writeReview")}</h3>
                </div>

                {!showReviewForm ? (
                  <div className="destination-review-invitation">

                    <div className="destination-review-invitation-icon">
                      <i className="fa-regular fa-comment-dots"></i>
                    </div>

                    <h4>{t("ui.rateExperience")}</h4>

                    <p>{t("ui.shareDestinationExperience")}</p>

                    <button
                      type="button"
                      className="destination-write-review-btn"
                      onClick={handleOpenReviewForm}
                    >
                      <i className="fa-solid fa-pen-to-square"></i>
                      {t("ui.writeReview")}
                    </button>

                  </div>
                ) : (
                  <div className="destination-review-form">

                    <div className="destination-review-form-heading">

                      <div>
                        <h5>{t("ui.rateExperience")}</h5>
                        <p>{destination.name}</p>
                      </div>

                      <button
                        type="button"
                        className="destination-review-close"
                        onClick={handleCloseReviewForm}
                        disabled={reviewSubmitting}
                      >
                        <i className="fa-solid fa-xmark"></i>
                      </button>

                    </div>

                    <label>{t("ui.guestRating")}</label>

                    <div className="destination-review-stars">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <button
                          key={star}
                          type="button"
                          className={`destination-rating-star ${
                            star <= reviewDraft.stars
                              ? "active"
                              : ""
                          }`}
                          onClick={() =>
                            handleReviewDraftChange("stars", star)
                          }
                          disabled={reviewSubmitting}
                          aria-label={t("ui.rateStars", {
                            count: star,
                          })}
                        >
                          <i className="fa-solid fa-star"></i>
                        </button>
                      ))}
                    </div>

                    <p className="destination-selected-rating">
                      {t("ui.starsOutOfFive", {
                        count: reviewDraft.stars,
                      })}
                    </p>

                    <label htmlFor="destination-review-comment">
                      {t("ui.yourReview")}
                    </label>

                    <textarea
                      id="destination-review-comment"
                      rows="5"
                      placeholder={t("ui.shareDestinationExperience")}
                      value={reviewDraft.comment}
                      onChange={(e) =>
                        handleReviewDraftChange(
                          "comment",
                          e.target.value
                        )
                      }
                      disabled={reviewSubmitting}
                    />

                    {reviewError && (
                      <p className="destination-review-error">
                        <i className="fa-solid fa-circle-exclamation"></i>
                        {reviewError}
                      </p>
                    )}

                    <div className="destination-review-form-actions">

                      <button
                        type="button"
                        className="destination-review-cancel"
                        onClick={handleCloseReviewForm}
                        disabled={reviewSubmitting}
                      >
                        {t("ui.cancel")}
                      </button>

                      <button
                        type="button"
                        className="destination-review-submit"
                        onClick={handleSubmitReview}
                        disabled={reviewSubmitting}
                      >
                        {reviewSubmitting ? (
                          <>
                            <span className="spinner-border spinner-border-sm me-2"></span>
                            {t("ui.submitting")}
                          </>
                        ) : (
                          <>
                            <i className="fa-solid fa-paper-plane"></i>
                            {t("ui.submitReview")}
                          </>
                        )}
                      </button>

                    </div>
                  </div>
                )}

              </div>

              {/* RIGHT COLUMN - EXISTING REVIEWS */}
              <div className="destination-review-list-column">

                <div className="destination-review-column-heading">
                  <i className="fa-regular fa-comments"></i>
                  <h3>{t("ui.reviews")}</h3>
                </div>

                {reviewsLoading ? (
                  <div className="destination-reviews-loading">
                    <i className="fa-solid fa-spinner fa-spin"></i>
                    <span>{t("ui.loadingReviews")}</span>
                  </div>
                ) : reviews.length === 0 ? (
                  <div className="destination-no-reviews">
                    <i className="fa-regular fa-comments"></i>
                    <h5>{t("ui.noReviewsYet")}</h5>
                    <p>{t("ui.beFirstToReview")}</p>
                  </div>
                ) : (
                  <>

                    {/* AVERAGE RATING */}
                    <div className="destination-reviews-average">

                      <h3>
                        {averageRating}
                        <small>/ 5</small>
                      </h3>

                      <div className="destination-average-stars">
                        {[1, 2, 3, 4, 5].map((star) => (
                          <i
                            key={star}
                            className={`fa-solid fa-star ${
                              star <= Math.round(Number(averageRating))
                                ? "active"
                                : ""
                            }`}
                          ></i>
                        ))}
                      </div>

                      <span>
                        {t("ui.basedOnReviews", {
                          count: reviews.length,
                        })}
                      </span>

                    </div>

                    {/* REVIEW LIST */}
                    <div className="destination-review-list">

                      {reviews.map((review) => {

                        const reviewerName =
                          review.user?.nickname ||
                          review.user?.username ||
                          review.user?.first_name ||
                          t("ui.guest");

                        return (
                          <div
                            className="destination-review-card"
                            key={review.id}
                          >

                            <div className="destination-review-user">

                              <div className="destination-review-avatar">
                                {reviewerName.charAt(0).toUpperCase()}
                              </div>

                              <div>
                                <h5>{reviewerName}</h5>

                                <span>
                                  {review.date || review.created_at
                                    ? new Date(
                                        review.date || review.created_at
                                      ).toLocaleDateString()
                                    : ""}
                                </span>
                              </div>

                            </div>

                            <div className="destination-review-card-stars">
                              {[1, 2, 3, 4, 5].map((star) => (
                                <i
                                  key={star}
                                  className={`fa-solid fa-star ${
                                    star <= Number(review.stars)
                                      ? "active"
                                      : ""
                                  }`}
                                ></i>
                              ))}
                            </div>

                            <p className="destination-review-comment">
                              {review.comment}
                            </p>

                          </div>
                        );
                      })}

                    </div>
                  </>
                )}

              </div>

            </div>

          </section>
          {/* IMAGE PREVIEW MODAL */}
          {selectedImage && (
            <div
              className="destination-image-modal"
              onClick={closeImageModal}
            >
              <button
                type="button"
                className="destination-image-modal-close"
                onClick={closeImageModal}
                aria-label="Close image preview"
              >
                <i className="fa-solid fa-xmark"></i>
              </button>

              <div
                className="destination-image-modal-content"
                onClick={(e) => e.stopPropagation()}
              >
                <img
                  src={selectedImage.src}
                  alt={selectedImage.alt}
                />

                <span className="destination-image-modal-caption">
                  {selectedImage.alt}
                </span>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default DestinationDetail;