
import { useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate, useParams } from "react-router-dom";

import axios from "axios";
import { createBooking } from "../../api/bookingAPI";
import { getHotelByIdThunk } from "../../reducers/HotelSlice";
import "./HotelDetail.css";
import { useTranslation } from "react-i18next";

const API_URL = import.meta.env.VITE_API_URL || "";
const DEFAULT_IMAGE = "/img/default_hotel.jpg";

const getLocalDate = (date = new Date()) => {
  const offset = date.getTimezoneOffset();

  return new Date(date.getTime() - offset * 60000)
    .toISOString()
    .split("T")[0];
};

const getImageUrl = (image) => {
  if (!image) return DEFAULT_IMAGE;

  const imagePath =
    typeof image === "string"
      ? image
      : image.url || image.image || image.image_url;

  if (!imagePath) return DEFAULT_IMAGE;

  if (imagePath.startsWith("http")) {
    return imagePath;
  }

  return `${API_URL}${imagePath.startsWith("/") ? "" : "/"}${imagePath}`;
};

// Supports plain URLs and Markdown links returned by the backend.
const extractUrl = (value) => {
  if (!value || typeof value !== "string") return "";

  const markdownMatch = value.match(
    /\[[^\]]*\]\((https?:\/\/[^\s)]+)\)/i
  );

  const candidate = (markdownMatch?.[1] || value).trim();

  return /^https?:\/\//i.test(candidate) ? candidate : "";
};

// Detect Booking.com links using the actual hostname.
const isBookingWebsite = (url) => {
  if (!url) return false;

  try {
    const hostname = new URL(url).hostname.toLowerCase();

    return (
      hostname === "booking.com" ||
      hostname.endsWith(".booking.com")
    );
  } catch {
    return false;
  }
};

const getContactType = (contact) =>
  String(
    contact?.type ||
      contact?.contact_type ||
      contact?.info_type ||
      ""
  )
    .trim()
    .toUpperCase();

const getContactValue = (contact) =>
  contact?.value ||
  contact?.contact_value ||
  contact?.url ||
  contact?.phone ||
  "";

const humanizeFieldName = (field) =>
  String(field)
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .replace(/[_-]+/g, " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase());

const formatContactFieldValue = (value) => {
  if (value === null || value === undefined || value === "") {
    return "";
  }

  if (typeof value === "object") {
    if (Array.isArray(value)) {
      return value
        .map(formatContactFieldValue)
        .filter(Boolean)
        .join(", ");
    }

    return Object.entries(value)
      .filter(
        ([, nestedValue]) =>
          nestedValue !== null && nestedValue !== ""
      )
      .map(
        ([key, nestedValue]) =>
          `${humanizeFieldName(key)}: ${formatContactFieldValue(
            nestedValue
          )}`
      )
      .join(" · ");
  }

  return String(value);
};

const getContactIcon = (type) => {
  if (/PHONE|MOBILE|TEL|FAX/.test(type)) {
    return "bi-telephone-fill";
  }

  if (/EMAIL|MAIL/.test(type)) {
    return "bi-envelope-fill";
  }

  if (/WEB|URL|SITE/.test(type)) {
    return "bi-globe2";
  }

  if (/FACEBOOK/.test(type)) {
    return "bi-facebook";
  }

  if (/INSTAGRAM/.test(type)) {
    return "bi-instagram";
  }

  if (/WHATSAPP/.test(type)) {
    return "bi-whatsapp";
  }

  return "bi-info-circle-fill";
};

const HotelDetail = () => {
  const { t } = useTranslation();
  const { id } = useParams();
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const {
    hotelDetail: hotel,
    hotelDetailLoading,
    hotelDetailError,
  } = useSelector((state) => state.hotel);

  const [selectedImageIndex, setSelectedImageIndex] = useState(0);
  const [isImageModalOpen, setIsImageModalOpen] = useState(false);

  const [roomQuantities, setRoomQuantities] = useState({});

  const [checkIn, setCheckIn] = useState(getLocalDate());
  const [checkOut, setCheckOut] = useState("");

  const [availability, setAvailability] = useState({});
  const [checking, setChecking] = useState(false);
  const [booking, setBooking] = useState(false);

  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  // Customer reviews
  const [reviews, setReviews] = useState([]);
  const [reviewsLoading, setReviewsLoading] = useState(false);
  const [showReviewForm, setShowReviewForm] = useState(false);

  const [reviewDraft, setReviewDraft] = useState({
    stars: 5,
    comment: "",
  });

  const [reviewSubmitting, setReviewSubmitting] = useState(false);
  const [reviewError, setReviewError] = useState("");

  useEffect(() => {
    dispatch(getHotelByIdThunk(id));
  }, [dispatch, id]);

  useEffect(() => {
    setSelectedImageIndex(0);
    setIsImageModalOpen(false);
    setRoomQuantities({});
    setCheckIn(getLocalDate());
    setCheckOut("");
    setAvailability({});
    setMessage("");
    setError("");
  }, [id]);

  const galleryImages = useMemo(() => {
    if (!hotel?.images || !Array.isArray(hotel.images)) {
      return [DEFAULT_IMAGE];
    }

    const images = hotel.images
      .map((item) => getImageUrl(item))
      .filter(Boolean);

    return images.length > 0 ? images : [DEFAULT_IMAGE];
  }, [hotel]);

  // Image modal keyboard controls
  useEffect(() => {
    if (!isImageModalOpen) return undefined;

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        setIsImageModalOpen(false);
      }

      if (event.key === "ArrowRight") {
        setSelectedImageIndex(
          (current) => (current + 1) % galleryImages.length
        );
      }

      if (event.key === "ArrowLeft") {
        setSelectedImageIndex(
          (current) =>
            (current - 1 + galleryImages.length) %
            galleryImages.length
        );
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    document.body.style.overflow = "hidden";

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = "";
    };
  }, [isImageModalOpen, galleryImages.length]);

  // Fetch hotel reviews
  useEffect(() => {
    if (!hotel?.id) return;

    const fetchReviews = async () => {
      setReviewsLoading(true);

      try {
        const response = await axios.get(
          `${API_URL}/api/hotel-ratings/`,
          {
            params: {
              hotel: hotel.id,
            },
          }
        );

        const data = Array.isArray(response.data)
          ? response.data
          : response.data.results || [];

        setReviews(data);
      } catch (err) {
        console.error("Error fetching hotel reviews:", err);
        setReviews([]);
      } finally {
        setReviewsLoading(false);
      }
    };

    fetchReviews();
  }, [hotel?.id]);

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
        `${API_URL}/api/hotel-ratings/`,
        {
          hotel: hotel.id,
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

      setReviews((prev) => [...prev, response.data]);

      setReviewDraft({
        stars: 5,
        comment: "",
      });

      setShowReviewForm(false);
    } catch (err) {
      console.error("Error submitting hotel review:", err);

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

  const availableRooms = hotel?.available_rooms || [];

  const hotelAddress = [
    hotel?.location?.street,
    hotel?.location?.city,
    hotel?.location?.postal_code,
    hotel?.location?.region?.name,
  ]
    .filter(Boolean)
    .join(", ");

  const mapUrl =
    extractUrl(hotel?.gps_url) ||
    (hotelAddress
      ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
          hotelAddress
        )}`
      : "");

  const backendContactData =
    hotel?.contact_infos ??
    hotel?.contact_information ??
    hotel?.contacts ??
    [];

  const contactInfos = Array.isArray(backendContactData)
    ? backendContactData
    : Array.isArray(backendContactData?.results)
      ? backendContactData.results
      : backendContactData &&
          typeof backendContactData === "object"
        ? [backendContactData]
        : [];

  const duration =
    checkIn && checkOut
      ? Math.ceil(
          (new Date(checkOut) - new Date(checkIn)) /
            (1000 * 60 * 60 * 24)
        )
      : 0;

  const selectedRooms = availableRooms.filter(
    (room) => Number(roomQuantities[room.id] || 0) > 0
  );

  const totalRooms = selectedRooms.reduce(
    (total, room) =>
      total + Number(roomQuantities[room.id] || 0),
    0
  );

  const totalPrice = selectedRooms.reduce(
    (total, room) =>
      total +
      Number(room.price) *
        Number(roomQuantities[room.id]) *
        duration,
    0
  );

  const lowestPrice = availableRooms.length
    ? Math.min(
        ...availableRooms.map((room) => Number(room.price))
      )
    : 0;

  const formatPrice = (price) => {
    return Number(price).toLocaleString();
  };

  const getRoomName = (room) => {
    return (
      room.room_type?.name ||
      room.room_type?.room_type ||
      room.room_type_name ||
      t("ui.standardRoom")
    );
  };

  const getRoomQuantity = (room) => {
    return Number(roomQuantities[room.id] || 0);
  };

  const getMaximumRooms = (room) => {
    const total = Number(room.total || 0);

    return Math.max(0, total);
  };

  const handleNextImage = () => {
    setSelectedImageIndex(
      (prev) => (prev + 1) % galleryImages.length
    );
  };

  const handlePreviousImage = () => {
    setSelectedImageIndex(
      (prev) =>
        (prev - 1 + galleryImages.length) %
        galleryImages.length
    );
  };

  const handleImageError = (event) => {
    event.currentTarget.onerror = null;
    event.currentTarget.src = DEFAULT_IMAGE;
  };

  const clearReservationMessages = () => {
    setAvailability({});
    setMessage("");
    setError("");
  };

  const handleRoomQuantityChange = (room, value) => {
    const quantity =
      value === ""
        ? 0
        : Math.max(
            0,
            Math.min(Number(value), getMaximumRooms(room))
          );

    setRoomQuantities((prev) => ({
      ...prev,
      [room.id]: quantity,
    }));

    clearReservationMessages();
  };

  const handleCheckAvailability = async () => {
    setMessage("");
    setError("");
    setAvailability({});

    if (!checkIn || !checkOut) {
      setError(t("ui.selectCheckInOut"));
      return;
    }

    if (duration <= 0) {
      setError(t("ui.checkOutAfterCheckIn"));
      return;
    }

    if (new Date(checkIn) < new Date(getLocalDate())) {
      setError(t("ui.checkInNotPast"));
      return;
    }

    if (selectedRooms.length === 0) {
      setError(t("ui.selectAtLeastOneRoom"));
      return;
    }

    setChecking(true);

    try {
      const results = await Promise.all(
        selectedRooms.map(async (room) => {
          const response = await axios.get(
            `${API_URL}/api/hotel-rooms/${room.id}/availability/`,
            {
              params: {
                check_in: checkIn,
                check_out: checkOut,
              },
            }
          );

          return {
            roomId: room.id,
            quantity: getRoomQuantity(room),
            ...response.data,
          };
        })
      );

      const availabilityMap = {};

      results.forEach((result) => {
        availabilityMap[result.roomId] = result;
      });

      setAvailability(availabilityMap);

      const unavailableRooms = results.filter(
        (result) =>
          !result.available ||
          result.remaining_rooms < result.quantity
      );

      if (unavailableRooms.length === 0) {
        setMessage(t("ui.roomsAvailable"));
      } else {
        const unavailableNames = selectedRooms
          .filter((room) =>
            unavailableRooms.some(
              (item) => item.roomId === room.id
            )
          )
          .map(getRoomName);

        setError(
          t("ui.insufficientAvailability", {
            rooms: unavailableNames.join(", "),
          })
        );
      }
    } catch (err) {
      setError(
        err.response?.data?.error ||
          t("ui.checkAvailabilityFailed")
      );
    } finally {
      setChecking(false);
    }
  };

  const allSelectedRoomsAvailable = () => {
    if (selectedRooms.length === 0) return false;

    return selectedRooms.every((room) => {
      const result = availability[room.id];

      return (
        result &&
        result.available &&
        result.remaining_rooms >= getRoomQuantity(room) &&
        result.quantity === getRoomQuantity(room)
      );
    });
  };

  const handleBooking = async () => {
    const token = localStorage.getItem("accessToken");

    if (!token) {
      navigate("/login");
      return;
    }

    if (!hotel || selectedRooms.length === 0) {
      setError(t("ui.selectAtLeastOneRoom"));
      return;
    }

    if (!checkIn || !checkOut || duration <= 0) {
      setError(t("ui.selectValidDates"));
      return;
    }

    if (!allSelectedRoomsAvailable()) {
      setError(t("ui.checkAvailabilityAgain"));
      return;
    }

    const confirmed = window.confirm(
      t("ui.confirmBooking", {
        rooms: totalRooms,
        nights: duration,
        total: formatPrice(totalPrice),
      })
    );

    if (!confirmed) return;

    setBooking(true);
    setError("");
    setMessage("");

    try {
      const bookingResults = [];

      for (const room of selectedRooms) {
        const bookingData = {
          hotel: hotel.id,
          hotel_available_room: room.id,
          reservation_date: checkIn,
          duration: Number(duration),
          rooms: getRoomQuantity(room),
        };

        const response = await createBooking(bookingData);

        bookingResults.push(response);
      }

      console.log("Booking responses:", bookingResults);

      setMessage(t("ui.bookingSuccessful"));

      setRoomQuantities({});
      setAvailability({});
    } catch (err) {
      console.error("Booking error:", err);

      const errorData = err.response?.data;

      setError(
        errorData?.rooms?.[0] ||
          errorData?.hotel_available_room?.[0] ||
          errorData?.detail ||
          t("ui.bookingFailed")
      );
    } finally {
      setBooking(false);
    }
  };

  if (hotelDetailLoading) {
    return (
      <div className="hotel-detail-loading">
        <div
          className="spinner-border text-danger"
          role="status"
        >
          <span className="visually-hidden">
            {t("ui.loading")}
          </span>
        </div>

        <p>{t("ui.loadingHotelDetails")}</p>
      </div>
    );
  }

  if (
    hotelDetailError ||
    !hotel ||
    String(hotel.id) !== String(id)
  ) {
    return (
      <div className="hotel-detail-error">
        <i className="bi bi-exclamation-circle"></i>

        <h3>{t("ui.hotelNotFound")}</h3>

        <p>{t("ui.hotelNotFoundMessage")}</p>

        <button
          className="btn btn-danger"
          onClick={() => navigate("/hotels")}
        >
          {t("ui.backToHotels")}
        </button>
      </div>
    );
  }

  return (
    <div className="hotel-detail-page">
      <div className="container py-4">
        {/* Breadcrumb */}
        <div className="hotel-breadcrumb">
          <span onClick={() => navigate("/")}>
            {t("ui.home")}
          </span>

          <i className="bi bi-chevron-right"></i>

          <span onClick={() => navigate("/hotels")}>
            {t("ui.hotels")}
          </span>

          <i className="bi bi-chevron-right"></i>

          <span className="active">{hotel.name}</span>
        </div>

        {/* Hotel heading */}
        <div className="hotel-detail-heading">
          <div className="hotel-title-content">
            <span className="hotel-heading-eyebrow">
              {t("ui.hotelDetails", {
                defaultValue: "HOTEL DETAILS",
              })}
            </span>

            <h1>{hotel.name}</h1>

            <p className="hotel-heading-location">
              <i className="bi bi-geo-alt-fill"></i>{" "}

              <span>
                {hotelAddress ||
                  t("ui.locationNotAvailable", {
                    defaultValue: "Location not available",
                  })}
              </span>

              {mapUrl && (
                <a
                  href={mapUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {t("ui.viewOnMap", {
                    defaultValue: "View on map",
                  })}

                  <i className="bi bi-box-arrow-up-right"></i>
                </a>
              )}
            </p>
          </div>

          <div className="hotel-heading-photo-count">
            <i className="bi bi-images"></i>

            {galleryImages.length}{" "}
            {t("ui.photos", { defaultValue: "photos" })}
          </div>
        </div>

        {/* Photo gallery */}
        <div className="hotel-gallery">
          <div
            className="hotel-gallery-main"
            onClick={() => setIsImageModalOpen(true)}
            role="button"
            tabIndex={0}
            onKeyDown={(event) => {
              if (
                event.key === "Enter" ||
                event.key === " "
              ) {
                event.preventDefault();
                setIsImageModalOpen(true);
              }
            }}
            aria-label={t("ui.viewPhoto", {
              defaultValue: "View photo",
            })}
          >
            <img
              src={galleryImages[selectedImageIndex]}
              alt={hotel.name}
              className="hotel-gallery-main-image"
              onError={handleImageError}
            />

            <span className="gallery-view-hint">
              <i className="bi bi-arrows-fullscreen"></i>{" "}
              {t("ui.clickToView", {
                defaultValue: "Click to view",
              })}
            </span>

            {galleryImages.length > 1 && (
              <>
                <button
                  type="button"
                  className="gallery-arrow gallery-prev"
                  onClick={(event) => {
                    event.stopPropagation();
                    handlePreviousImage();
                  }}
                >
                  <i className="bi bi-chevron-left"></i>
                </button>

                <button
                  type="button"
                  className="gallery-arrow gallery-next"
                  onClick={(event) => {
                    event.stopPropagation();
                    handleNextImage();
                  }}
                >
                  <i className="bi bi-chevron-right"></i>
                </button>

                <span className="gallery-counter">
                  {selectedImageIndex + 1} /{" "}
                  {galleryImages.length}
                </span>
              </>
            )}
          </div>

          {galleryImages.length > 1 && (
            <div className="hotel-gallery-thumbnails">
              {galleryImages.map((image, index) => (
                <button
                  key={index}
                  type="button"
                  className={`gallery-thumbnail ${
                    selectedImageIndex === index
                      ? "active"
                      : ""
                  }`}
                  onClick={() => {
                    setSelectedImageIndex(index);
                    setIsImageModalOpen(true);
                  }}
                >
                  <img
                    src={image}
                    alt={`${hotel.name} ${index + 1}`}
                    onError={handleImageError}
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Full-screen image modal */}
        {isImageModalOpen && (
          <div
            className="hotel-image-modal"
            role="dialog"
            aria-modal="true"
            aria-label={t("ui.hotelPhotoGallery", {
              defaultValue: "Hotel photo gallery",
            })}
            onClick={() => setIsImageModalOpen(false)}
          >
            <button
              type="button"
              className="hotel-image-modal-close"
              onClick={() => setIsImageModalOpen(false)}
              aria-label={t("ui.close", {
                defaultValue: "Close",
              })}
            >
              <i className="bi bi-x-lg"></i>
            </button>

            {galleryImages.length > 1 && (
              <button
                type="button"
                className="hotel-image-modal-arrow modal-prev"
                onClick={(event) => {
                  event.stopPropagation();
                  handlePreviousImage();
                }}
                aria-label={t("ui.previousImage", {
                  defaultValue: "Previous image",
                })}
              >
                <i className="bi bi-chevron-left"></i>
              </button>
            )}

            <div
              className="hotel-image-modal-content"
              onClick={(event) => event.stopPropagation()}
            >
              <img
                src={galleryImages[selectedImageIndex]}
                alt={`${hotel.name} ${
                  selectedImageIndex + 1
                }`}
                onError={handleImageError}
              />

              <div className="hotel-image-modal-caption">
                {hotel.name}

                <span>
                  {selectedImageIndex + 1} /{" "}
                  {galleryImages.length}
                </span>
              </div>

              {galleryImages.length > 1 && (
                <div className="hotel-image-modal-thumbnails">
                  {galleryImages.map((image, index) => (
                    <button
                      type="button"
                      key={index}
                      className={
                        selectedImageIndex === index
                          ? "active"
                          : ""
                      }
                      onClick={() =>
                        setSelectedImageIndex(index)
                      }
                    >
                      <img
                        src={image}
                        alt={`${hotel.name} ${index + 1}`}
                        onError={handleImageError}
                      />
                    </button>
                  ))}
                </div>
              )}
            </div>

            {galleryImages.length > 1 && (
              <button
                type="button"
                className="hotel-image-modal-arrow modal-next"
                onClick={(event) => {
                  event.stopPropagation();
                  handleNextImage();
                }}
                aria-label={t("ui.nextImage", {
                  defaultValue: "Next image",
                })}
              >
                <i className="bi bi-chevron-right"></i>
              </button>
            )}
          </div>
        )}

        {/* Hotel description */}
        <div className="row g-4">
          <div className="col-12">
            <div className="hotel-info-card">
              <h4>{t("ui.aboutThisHotel")}</h4>

              <div className="hotel-description">
                {(
                  hotel.description ||
                  t("ui.defaultHotelDescription")
                )
                  .split(/\r?\n\s*\r?\n/)
                  .map((paragraph) => paragraph.trim())
                  .filter(Boolean)
                  .map((paragraph, index) => (
                    <p key={index}>{paragraph}</p>
                  ))}
              </div>
            </div>
          </div>
        </div>

        {/* Room selection and reservation */}
        <div className="row g-4 hotel-booking-layout">
          <div className="col-lg-8">
            <div className="hotel-rooms-section">
              <div className="section-heading">
                <h4>{t("ui.selectRooms")}</h4>

                <span>
                  {t("ui.roomTypes", {
                    count: availableRooms.length,
                  })}
                </span>
              </div>

              <p className="room-selection-description">
                {t("ui.roomSelectionDescription")}
              </p>

              {availableRooms.length === 0 ? (
                <div className="no-rooms">
                  <i className="bi bi-door-closed"></i>
                  <p>{t("ui.noRoomsAvailable")}</p>
                </div>
              ) : (
                availableRooms.map((room) => {
                  const quantity = getRoomQuantity(room);
                  const roomAvailability =
                    availability[room.id];

                  return (
                    <div
                      key={room.id}
                      className={`hotel-room-card ${
                        quantity > 0 ? "selected" : ""
                      }`}
                    >
                      <div className="room-icon">
                        <i className="bi bi-door-open"></i>
                      </div>

                      <div className="room-information">
                        <h5>{getRoomName(room)}</h5>

                        <p>
                          <i className="bi bi-check-circle"></i>{" "}
                          {t("ui.roomsInInventory", {
                            count: room.total,
                          })}
                        </p>

                        {roomAvailability && (
                          <small
                            className={
                              roomAvailability.remaining_rooms >=
                              quantity
                                ? "room-available-text"
                                : "room-unavailable-text"
                            }
                          >
                            {roomAvailability.remaining_rooms}{" "}
                            {t("ui.remainingForDates")}
                          </small>
                        )}
                      </div>

                      <div className="room-price">
                        <h5>{formatPrice(room.price)}</h5>
                        <span>{t("ui.perNight")}</span>
                      </div>

                      <div className="room-quantity">
                        <label htmlFor={`room-${room.id}`}>
                          {t("ui.rooms")}
                        </label>

                        <input
                          id={`room-${room.id}`}
                          type="number"
                          min="0"
                          max={getMaximumRooms(room)}
                          value={quantity}
                          onChange={(e) =>
                            handleRoomQuantityChange(
                              room,
                              e.target.value
                            )
                          }
                        />
                      </div>
                    </div>
                  );
                })
              )}

              <div className="selected-room-total">
                <span>{t("ui.selectedRooms")}</span>
                <strong>{totalRooms}</strong>
              </div>
            </div>
          </div>

          {/* Booking section */}
          <div className="col-lg-4">
            <div className="hotel-booking-card">
              <h4>{t("ui.reserveRooms")}</h4>

              <div className="booking-price">
                <span>{t("ui.startingFrom")}</span>

                <h3>¥{formatPrice(lowestPrice)}</h3>

                <small>{t("ui.perRoomNight")}</small>
              </div>

              <div className="booking-form">
                <div className="booking-input-group">
                  <label>{t("ui.checkInDate")}</label>

                  <input
                    type="date"
                    className="form-control"
                    min={getLocalDate()}
                    value={checkIn}
                    onChange={(e) => {
                      setCheckIn(e.target.value);
                      clearReservationMessages();
                    }}
                  />
                </div>

                <div className="booking-input-group">
                  <label>{t("ui.checkOutDate")}</label>

                  <input
                    type="date"
                    className="form-control"
                    min={checkIn || getLocalDate()}
                    value={checkOut}
                    onChange={(e) => {
                      setCheckOut(e.target.value);
                      clearReservationMessages();
                    }}
                  />
                </div>

                {/* Selected rooms summary */}
                <div className="booking-summary">
                  <h5>{t("ui.selectedRooms")}</h5>

                  {selectedRooms.length === 0 ? (
                    <p className="empty-selection">
                      {t("ui.noRoomsSelected")}
                    </p>
                  ) : (
                    <div className="summary-table-wrapper">
                      <table className="summary-table">
                        <thead>
                          <tr>
                            <th>{t("ui.room")}</th>
                            <th>{t("ui.quantity")}</th>
                            <th>{t("ui.price")}</th>
                          </tr>
                        </thead>

                        <tbody>
                          {selectedRooms.map((room) => (
                            <tr key={room.id}>
                              <td>{getRoomName(room)}</td>

                              <td>
                                {getRoomQuantity(room)}
                              </td>

                              <td>
                                {formatPrice(
                                  Number(room.price) *
                                    getRoomQuantity(room)
                                )}
                              </td>
                            </tr>
                          ))}
                        </tbody>

                        <tfoot>
                          <tr>
                            <td>{t("ui.numberOfNights")}</td>
                            <td colSpan="2">
                              {duration > 0 ? duration : 0}
                            </td>
                          </tr>

                          <tr>
                            <td>{t("ui.totalRooms")}</td>
                            <td colSpan="2">{totalRooms}</td>
                          </tr>

                          <tr className="summary-grand-total">
                            <td colSpan="2">
                              {t("ui.totalPrice")}
                            </td>

                            <td>{formatPrice(totalPrice)}</td>
                          </tr>
                        </tfoot>
                      </table>
                    </div>
                  )}
                </div>

                <button
                  type="button"
                  className="btn btn-check-availability"
                  onClick={handleCheckAvailability}
                  disabled={checking}
                >
                  {checking ? (
                    <>
                      <span className="spinner-border spinner-border-sm me-2"></span>
                      {t("ui.checking")}
                    </>
                  ) : (
                    <>
                      <i className="bi bi-search me-2"></i>
                      {t("ui.checkAvailability")}
                    </>
                  )}
                </button>

                {message && (
                  <div className="hotel-message">
                    <i className="bi bi-check-circle-fill"></i>
                    {message}
                  </div>
                )}

                {error && (
                  <div className="hotel-error-message">
                    <i className="bi bi-exclamation-circle-fill"></i>
                    {error}
                  </div>
                )}

                <button
                  type="button"
                  className="btn btn-book-now"
                  onClick={handleBooking}
                  disabled={
                    booking || !allSelectedRoomsAvailable()
                  }
                >
                  {booking ? (
                    <>
                      <span className="spinner-border spinner-border-sm me-2"></span>
                      {t("ui.booking")}
                    </>
                  ) : (
                    <>
                      <i className="bi bi-calendar-check me-2"></i>
                      {t("ui.reserveNow")}
                    </>
                  )}
                </button>

                <p className="booking-note">
                  <i className="bi bi-shield-check"></i>
                  {t("ui.bookingConfirmationNote")}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Guest reviews and contact information */}
        <div className="row g-4 hotel-reviews-contact-layout">
          <div className="col-lg-8">
            <div className="hotel-reviews-section">
              <div className="reviews-heading">
                <div>
                  <h4>{t("ui.guestReviews")}</h4>
                  <p>{t("ui.guestReviewsDescription")}</p>
                </div>

                <div className="reviews-heading-actions">
                  <span className="review-count">
                    {reviews.length} {t("ui.reviews")}
                  </span>

                  <button
                    type="button"
                    className="hotel-write-review-btn"
                    onClick={handleOpenReviewForm}
                  >
                    <i className="bi bi-pencil-square"></i>
                    {t("ui.writeReview")}
                  </button>
                </div>
              </div>

              {/* Write Review Form */}
              {showReviewForm && (
                <div className="hotel-review-form">
                  <div className="hotel-review-form-heading">
                    <div>
                      <h5>{t("ui.rateExperience")}</h5>
                      <p>{hotel.name}</p>
                    </div>

                    <button
                      type="button"
                      className="hotel-review-close"
                      onClick={handleCloseReviewForm}
                      disabled={reviewSubmitting}
                    >
                      <i className="bi bi-x-lg"></i>
                    </button>
                  </div>

                  <label>{t("ui.guestRating")}</label>

                  <div className="hotel-review-form-stars">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        className={`rating-star-btn ${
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
                        <i className="bi bi-star-fill"></i>
                      </button>
                    ))}
                  </div>

                  <p className="hotel-review-selected-rating">
                    {reviewDraft.stars}{" "}
                    {t("ui.starsOutOfFive", {
                      count: reviewDraft.stars,
                    })}
                  </p>

                  <label htmlFor="hotel-review-comment">
                    {t("ui.yourReview")}
                  </label>

                  <textarea
                    id="hotel-review-comment"
                    rows="4"
                    placeholder={t("ui.shareHotelExperience")}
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
                    <p className="hotel-review-form-error">
                      <i className="bi bi-exclamation-circle-fill"></i>
                      {reviewError}
                    </p>
                  )}

                  <div className="hotel-review-form-actions">
                    <button
                      type="button"
                      className="hotel-review-cancel-btn"
                      onClick={handleCloseReviewForm}
                      disabled={reviewSubmitting}
                    >
                      {t("ui.cancel")}
                    </button>

                    <button
                      type="button"
                      className="hotel-review-submit-btn"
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
                          <i className="bi bi-send me-2"></i>
                          {t("ui.submitReview")}
                        </>
                      )}
                    </button>
                  </div>
                </div>
              )}

              {/* Existing Reviews */}
              {reviewsLoading ? (
                <div className="reviews-loading">
                  <div className="spinner-border spinner-border-sm text-danger"></div>
                  <span>{t("ui.loadingReviews")}</span>
                </div>
              ) : reviews.length === 0 ? (
                <div className="no-reviews">
                  <i className="bi bi-chat-square-text"></i>
                  <h5>{t("ui.noReviewsYet")}</h5>
                  <p>{t("ui.beFirstToReview")}</p>
                </div>
              ) : (
                <>
                  <div className="reviews-average">
                    <h3>
                      {(
                        reviews.reduce(
                          (total, review) =>
                            total + Number(review.stars || 0),
                          0
                        ) / reviews.length
                      ).toFixed(1)}

                      <small>/ 5</small>
                    </h3>

                    <div className="review-average-stars">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <i
                          key={star}
                          className={`bi ${
                            star <=
                            Math.round(
                              reviews.reduce(
                                (total, review) =>
                                  total +
                                  Number(review.stars || 0),
                                0
                              ) / reviews.length
                            )
                              ? "bi-star-fill"
                              : "bi-star"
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

                  <div className="hotel-review-list">
                    {reviews.map((review) => (
                      <div
                        className="hotel-review-card"
                        key={review.id}
                      >
                        <div className="review-user">
                          <div className="review-avatar">
                            {(
                              review.user?.nickname ||
                              review.user?.username ||
                              "G"
                            )
                              .charAt(0)
                              .toUpperCase()}
                          </div>

                          <div>
                            <h5>
                              {review.user?.nickname ||
                                review.user?.username ||
                                t("ui.guest")}
                            </h5>

                            <span>
                              {review.date
                                ? new Date(
                                    review.date
                                  ).toLocaleDateString()
                                : ""}
                            </span>
                          </div>
                        </div>

                        <div className="review-stars">
                          {[1, 2, 3, 4, 5].map((star) => (
                            <i
                              key={star}
                              className={`bi ${
                                star <= Number(review.stars)
                                  ? "bi-star-fill"
                                  : "bi-star"
                              }`}
                            ></i>
                          ))}
                        </div>

                        <p className="review-comment">
                          {review.comment}
                        </p>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </div>
          </div>
          {/* Contact information */}
          <div className="col-lg-4">
            {(hotelAddress || mapUrl || contactInfos.length > 0) && (
              <div className="hotel-contact-card">
                <div className="hotel-contact-card-heading">
                  <div>
                    <span>
                      {t("ui.stayConnected", {
                        defaultValue: "STAY CONNECTED",
                      })}
                    </span>

                    <h4>
                      {t("ui.locationAndContact", {
                        defaultValue: "Location & Contact",
                      })}
                    </h4>
                  </div>

                  <i className="bi bi-headset"></i>
                </div>

                {/* Address */}
                {hotelAddress && (
                  <div className="hotel-contact-item">
                    <span className="hotel-contact-icon">
                      <i className="bi bi-geo-alt-fill"></i>
                    </span>

                    <div className="hotel-contact-content">
                      <strong>
                        {t("ui.address", {
                          defaultValue: "Address",
                        })}
                      </strong>

                      <span>{hotelAddress}</span>

                      {mapUrl && (
                        <a
                          href={mapUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          <i className="bi bi-map"></i>{" "}
                          {t("ui.getDirections", {
                            defaultValue: "Get directions",
                          })}
                        </a>
                      )}
                    </div>
                  </div>
                )}

                {/* Phone and Links */}
                {contactInfos.map((contact, index) => {
                  // Get the actual contact type from backend
                  const type = String(
                    contact?.type ||
                    contact?.contact_type ||
                    contact?.info_type ||
                    ""
                  ).toUpperCase();

                  // Backend stores the actual value inside info
                  const rawValue =
                    contact?.info ??
                    contact?.value ??
                    contact?.contact_value ??
                    contact?.url ??
                    contact?.phone ??
                    "";

                  const value = formatContactFieldValue(rawValue);

                  if (!value) return null;

                  const url = extractUrl(value);

                  const isPhone = /PHONE|MOBILE|TEL|FAX/i.test(type);

                  const isEmail = /EMAIL|MAIL/i.test(type);

                  const isLink = /LINK|WEBSITE|URL/i.test(type);

                  const isBooking = isBookingWebsite(url);

                  // Contact label
                  const label = isLink
                    ? t("ui.link", {
                        defaultValue: "Link",
                      })
                    : isPhone
                    ? t("ui.phone", {
                        defaultValue: "Phone",
                      })
                    : isEmail
                    ? t("ui.email", {
                        defaultValue: "Email",
                      })
                    : contact?.label ||
                      contact?.name ||
                      t("ui.contact", {
                        defaultValue: "Contact",
                      });

                  return (
                    <div
                      className="hotel-contact-item"
                      key={contact?.id || index}
                    >
                      <span className="hotel-contact-icon">
                        <i
                          className={`bi ${getContactIcon(type)}`}
                        ></i>
                      </span>

                      <div className="hotel-contact-content">
                        <strong>{label}</strong>

                        <div className="hotel-contact-detail">
                          {isPhone ? (
                            <a
                              href={`tel:${value.replace(
                                /[^+\d]/g,
                                ""
                              )}`}
                            >
                              {value}
                            </a>
                          ) : isEmail ? (
                            <a href={`mailto:${value}`}>
                              {value}
                            </a>
                          ) : url || isLink ? (
                            <a
                              href={url || value}
                              target="_blank"
                              rel="noopener noreferrer"
                            >
                              {isBooking
                                ? t("ui.moreDetails", {
                                    defaultValue: "More details",
                                  })
                                : t("ui.hotelWebsite", {
                                    defaultValue: "Hotel Website",
                                  })}

                              <i className="bi bi-box-arrow-up-right"></i>
                            </a>
                          ) : (
                            <span>{value}</span>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default HotelDetail;
