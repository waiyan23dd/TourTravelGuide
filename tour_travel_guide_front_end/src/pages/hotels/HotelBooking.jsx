import React, { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate, useLocation } from "react-router-dom";
import { createPortal } from "react-dom";
import { useTranslation } from "react-i18next";
import { fetchHotels } from "../../reducers/HotelSlice";

import {
  selectHotels,
  selectHotelLoading,
  selectHotelError,
} from "../../selectors/HotelSelector";

import "./HotelBooking.css";

const API_URL = import.meta.env.VITE_API_URL ||  "";
const DEFAULT_IMAGE = "/img/default_hotel.jpg";

const getHotelImage = (hotel) => {
  const image = hotel.images?.[0]?.image;

  if (!image) {
    return DEFAULT_IMAGE;
  }

  if (image.startsWith("http")) {
    return image;
  }

  return `${API_URL}${image.startsWith("/") ? "" : "/"}${image}`;
};

const getErrorMessage = (data) => {
  if (!data) {
    return t("ui.genericError");
  }

  if (typeof data === "string") {
    return data;
  }

  return Object.entries(data)
    .map(([key, value]) => {
      const message = Array.isArray(value) ? value.join(", ") : String(value);

      return `${key}: ${message}`;
    })
    .join(" | ");
};

const HotelBooking = () => {
  const { t } = useTranslation();
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();

  const hotels = useSelector(selectHotels);
  const loading = useSelector(selectHotelLoading);
  const error = useSelector(selectHotelError);

  const [ratings, setRatings] = useState({});
  const [ratingForms, setRatingForms] = useState({});
  const [ratingDrafts, setRatingDrafts] = useState({});
  const [ratingSubmitting, setRatingSubmitting] = useState({});
  const [ratingErrors, setRatingErrors] = useState({});

  const [sort, setSort] = useState("recommended");
  const [search, setSearch] = useState("");

  const [selectedLocation, setSelectedLocation] = useState("");
  const [selectedRegion, setSelectedRegion] = useState("");
  const [selectedRoomType, setSelectedRoomType] = useState("");
  const [onlyAvailable, setOnlyAvailable] = useState(false);

  const [minPrice, setMinPrice] = useState("");
  const [maxPrice, setMaxPrice] = useState("");

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const hotelsPerPage = 5;

  const homepageDestination = location.state?.searchFilters?.destination;

  const displayHotels = homepageDestination
    ? hotels.filter((hotel) => {
        const city = hotel.location?.city || "";
        const region = hotel.location?.region?.name || "";

        return (
          city.toLowerCase().includes(homepageDestination.toLowerCase()) ||
          region.toLowerCase().includes(homepageDestination.toLowerCase())
        );
      })
    : hotels;

  // Fetch hotels
  useEffect(() => {
    dispatch(fetchHotels());
  }, [dispatch]);

  // Reset pagination when filters or sorting change
  useEffect(() => {
    setCurrentPage(1);
  }, [
    search,
    selectedLocation,
    selectedRegion,
    selectedRoomType,
    onlyAvailable,
    minPrice,
    maxPrice,
    sort,
    homepageDestination,
  ]);

  // Load hotel ratings
  useEffect(() => {
    if (!hotels.length) return;

    let isMounted = true;

    const loadRatings = async () => {
      const ratingResults = await Promise.all(
        hotels.map(async (hotel) => {
          try {
            const response = await fetch(
              `${API_URL}/api/hotel-ratings/?hotel=${hotel.id}`,
            );

            if (!response.ok) {
              throw new Error("Failed to load ratings");
            }

            const data = await response.json();

            return {
              hotelId: hotel.id,
              ratings: Array.isArray(data) ? data : data.results || [],
            };
          } catch (error) {
            console.error(
              `Error loading ratings for hotel ${hotel.id}:`,
              error,
            );

            return {
              hotelId: hotel.id,
              ratings: [],
            };
          }
        }),
      );

      if (!isMounted) return;

      const ratingMap = {};

      ratingResults.forEach((item) => {
        ratingMap[item.hotelId] = item.ratings;
      });

      setRatings(ratingMap);
    };

    loadRatings();

    return () => {
      isMounted = false;
    };
  }, [hotels]);

  // Navigation
  const handleViewDetails = (hotelId) => {
    navigate(`/hotels/${hotelId}`);
  };

  const handleReserve = (hotelId) => {
    const token = localStorage.getItem("accessToken");

    if (!token) {
      navigate("/login");
      return;
    }

    handleViewDetails(hotelId);
  };

  // Rating helpers
  const getRatingSummary = (hotelId) => {
    const hotelRatings = ratings[hotelId] || [];

    if (hotelRatings.length === 0) {
      return {
        average: 0,
        count: 0,
      };
    }

    const totalStars = hotelRatings.reduce(
      (total, rating) => total + Number(rating.stars || 0),
      0,
    );

    return {
      average: totalStars / hotelRatings.length,
      count: hotelRatings.length,
    };
  };

  const openRatingForm = (hotelId) => {
    const token = localStorage.getItem("accessToken");

    if (!token) {
      navigate("/login");
      return;
    }

    setRatingForms((prev) => ({
      ...prev,
      [hotelId]: true,
    }));

    setRatingDrafts((prev) => ({
      ...prev,
      [hotelId]: prev[hotelId] || {
        stars: 5,
        comment: "",
      },
    }));

    setRatingErrors((prev) => ({
      ...prev,
      [hotelId]: "",
    }));
  };

  const closeRatingForm = (hotelId) => {
    setRatingForms((prev) => ({
      ...prev,
      [hotelId]: false,
    }));

    setRatingErrors((prev) => ({
      ...prev,
      [hotelId]: "",
    }));
  };

  const updateRatingDraft = (hotelId, field, value) => {
    setRatingDrafts((prev) => ({
      ...prev,
      [hotelId]: {
        ...(prev[hotelId] || {
          stars: 5,
          comment: "",
        }),
        [field]: value,
      },
    }));
  };

  const handleSubmitRating = async (hotelId) => {
    const token = localStorage.getItem("accessToken");

    if (!token) {
      navigate("/login");
      return;
    }

    const draft = ratingDrafts[hotelId];

    if (!draft || !draft.stars) {
      setRatingErrors((prev) => ({
        ...prev,
        [hotelId]: t("ui.selectStarRating"),
      }));
      return;
    }

    if (!draft.comment.trim()) {
      setRatingErrors((prev) => ({
        ...prev,
        [hotelId]: t("ui.enterReview"),
      }));
      return;
    }

    setRatingSubmitting((prev) => ({
      ...prev,
      [hotelId]: true,
    }));

    setRatingErrors((prev) => ({
      ...prev,
      [hotelId]: "",
    }));

    try {
      const response = await fetch(`${API_URL}/api/hotel-ratings/`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          hotel: hotelId,
          stars: Number(draft.stars),
          comment: draft.comment.trim(),
        }),
      });

      const data = await response.json().catch(() => null);

      if (!response.ok) {
        throw new Error(getErrorMessage(data));
      }

      setRatings((prev) => ({
        ...prev,
        [hotelId]: [...(prev[hotelId] || []), data],
      }));

      setRatingDrafts((prev) => ({
        ...prev,
        [hotelId]: {
          stars: 5,
          comment: "",
        },
      }));

      closeRatingForm(hotelId);
    } catch (error) {
      setRatingErrors((prev) => ({
        ...prev,
        [hotelId]: error.message || t("ui.submitReviewFailed"),
      }));
    } finally {
      setRatingSubmitting((prev) => ({
        ...prev,
        [hotelId]: false,
      }));
    }
  };

  const renderStars = (rating, interactive = false, onSelect = null) => {
    return (
      <div className="hotel-rating-stars">
        {[1, 2, 3, 4, 5].map((star) => {
          const active = star <= rating;

          if (interactive) {
            return (
              <button
                key={star}
                type="button"
                className={`rating-star-btn ${active ? "active" : ""}`}
                onClick={() => onSelect(star)}
                aria-label={t("ui.rateStars", { count: star })}
              >
                <i className="bi bi-star-fill"></i>
              </button>
            );
          }

          return (
            <i
              key={star}
              className={`bi ${active ? "bi-star-fill" : "bi-star"}`}
            ></i>
          );
        })}
      </div>
    );
  };

  // Room helpers
  const isRoomAvailable = (room) => {
    const status = String(room.status || "").toLowerCase();

    return status.includes("available") && Number(room.total) > 0;
  };

  const getAvailableRooms = (hotel) => {
    return hotel.available_rooms || [];
  };

  const getFilteredRooms = (hotel) => {
    return getAvailableRooms(hotel).filter((room) => {
      const matchesRoomType =
        selectedRoomType === "" || room.room_type_name === selectedRoomType;

      const matchesAvailability = !onlyAvailable || isRoomAvailable(room);

      const price = Number(room.price);

      const matchesMinPrice = minPrice === "" || price >= Number(minPrice);

      const matchesMaxPrice = maxPrice === "" || price <= Number(maxPrice);

      return (
        matchesRoomType &&
        matchesAvailability &&
        matchesMinPrice &&
        matchesMaxPrice
      );
    });
  };

  const getLowestPrice = (hotel) => {
    const rooms = getFilteredRooms(hotel);

    if (rooms.length === 0) {
      return null;
    }

    return Math.min(...rooms.map((room) => Number(room.price)));
  };

  // Filter options
  const locations = [
    ...new Set(
      displayHotels.map((hotel) => hotel.location?.city).filter(Boolean),
    ),
  ].sort();

  const regions = [
    ...new Set(
      displayHotels
        .map((hotel) => hotel.location?.region?.name)
        .filter(Boolean),
    ),
  ].sort();

  const roomTypes = [
    ...new Set(
      displayHotels.flatMap((hotel) =>
        getAvailableRooms(hotel)
          .map((room) => room.room_type_name)
          .filter(Boolean),
      ),
    ),
  ].sort();

  // Filter and sort hotels
  const filteredHotels = displayHotels
    .filter((hotel) => {
      const searchText = search.toLowerCase();

      const matchesSearch =
        hotel.name?.toLowerCase().includes(searchText) ||
        hotel.location?.city?.toLowerCase().includes(searchText) ||
        hotel.location?.region?.name?.toLowerCase().includes(searchText);

      const matchesLocation =
        selectedLocation === "" || hotel.location?.city === selectedLocation;

      const matchesRegion =
        selectedRegion === "" ||
        hotel.location?.region?.name === selectedRegion;

      const matchingRooms = getFilteredRooms(hotel);

      const matchesRooms = matchingRooms.length > 0;

      return matchesSearch && matchesLocation && matchesRegion && matchesRooms;
    })
    .sort((a, b) => {
      const priceA = getLowestPrice(a) ?? Infinity;
      const priceB = getLowestPrice(b) ?? Infinity;

      if (sort === "price-low") {
        return priceA - priceB;
      }

      if (sort === "price-high") {
        return priceB - priceA;
      }

      return 0;
    });

  // Pagination calculations
  const totalPages = Math.ceil(filteredHotels.length / hotelsPerPage);

  const startIndex = (currentPage - 1) * hotelsPerPage;
  const endIndex = startIndex + hotelsPerPage;

  const paginatedHotels = filteredHotels.slice(startIndex, endIndex);

  // Reset filters
  const resetFilters = () => {
    setSearch("");
    setSelectedLocation("");
    setSelectedRegion("");
    setSelectedRoomType("");
    setOnlyAvailable(false);
    setMinPrice("");
    setMaxPrice("");
    setSort("recommended");
  };

  if (loading) {
    return (
      <div className="hotel-loading">
        <div className="spinner-border text-danger"></div>
        <p>{t("ui.loadingHotels")}</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="hotel-error">
        <p>{error}</p>
      </div>
    );
  }

  return (
    <div className="container">
      <div className="hotel-page">
        <aside className="hotel-sidebar">
          <div className="filter-section">
            <h2>{t("ui.searchPropertyName")}</h2>

            <div className="search-box">
              <i className="bi bi-search"></i>

              <input
                type="text"
                placeholder={t("ui.exampleShinjuku")}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
          </div>

          <hr />

          <div className="filter-section">
            <h2>{t("ui.filterBy")}</h2>

            <div className="filter-group">
              <h3>{t("ui.location")}</h3>

              <select
                className="form-select"
                value={selectedLocation}
                onChange={(e) => setSelectedLocation(e.target.value)}
              >
                <option value="">{t("ui.allLocations")}</option>

                {locations.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </div>

            <div className="filter-group">
              <h3>{t("ui.region")}</h3>

              <select
                className="form-select"
                value={selectedRegion}
                onChange={(e) => setSelectedRegion(e.target.value)}
              >
                <option value="">{t("ui.allRegions")}</option>

                {regions.map((region) => (
                  <option key={region} value={region}>
                    {region}
                  </option>
                ))}
              </select>
            </div>

            <div className="filter-group">
              <h3>{t("ui.roomType")}</h3>

              <select
                className="form-select"
                value={selectedRoomType}
                onChange={(e) => setSelectedRoomType(e.target.value)}
              >
                <option value="">{t("ui.allRoomTypes")}</option>

                {roomTypes.map((roomType) => (
                  <option key={roomType} value={roomType}>
                    {roomType}
                  </option>
                ))}
              </select>
            </div>

            <div className="filter-group">
              <h3>{t("ui.availability")}</h3>

              <label className="check-option">
                <input
                  type="checkbox"
                  checked={onlyAvailable}
                  onChange={(e) => setOnlyAvailable(e.target.checked)}
                />

                <span>{t("ui.availableRoomsOnly")}</span>
              </label>
            </div>

            <div className="filter-group">
              <h3>{t("ui.nightlyPrice")}</h3>

              <div className="price-inputs">
                <div>
                  <label>{t("ui.min")}</label>

                  <input
                    type="number"
                    min="0"
                    placeholder="¥0"
                    value={minPrice}
                    onChange={(e) => setMinPrice(e.target.value)}
                  />
                </div>

                <div>
                  <label>{t("ui.max")}</label>

                  <input
                    type="number"
                    min="0"
                    placeholder="¥500"
                    value={maxPrice}
                    onChange={(e) => setMaxPrice(e.target.value)}
                  />
                </div>
              </div>
            </div>

            <button
              type="button"
              className="btn btn-outline-danger w-100 mt-3"
              onClick={resetFilters}
            >
              <i className="bi bi-arrow-counterclockwise me-2"></i>
              {t("ui.resetFilters")}
            </button>
          </div>
        </aside>

        <main className="hotel-content">
          <div className="hotel-topbar">
            <div>
              <strong>
                {filteredHotels.length} {t("ui.properties")}
              </strong>
            </div>

            <div className="sort-area">
              <span>{t("ui.sortOrderInfo")}</span>

              <select value={sort} onChange={(e) => setSort(e.target.value)}>
                <option value="recommended">{t("ui.sortByRecommended")}</option>

                <option value="price-low">{t("ui.priceLowToHigh")}</option>

                <option value="price-high">{t("ui.priceHighToLow")}</option>
              </select>
            </div>
          </div>

          <div className="hotel-list">
            {paginatedHotels.map((hotel) => {
              const lowestPrice = getLowestPrice(hotel);

              const hotelLocation = hotel.location
                ? `${hotel.location.street}, ${hotel.location.city}, ${hotel.location.region?.name || ""}`
                : t("ui.locationUnavailable");

              const matchingRooms = getFilteredRooms(hotel);

              const ratingSummary = getRatingSummary(hotel.id);

              const draft = ratingDrafts[hotel.id] || {
                stars: 5,
                comment: "",
              };

              return (
                <div className="hotel-card" key={hotel.id}>
                  {/* Hotel image */}
                  <div className="hotel-image-wrapper">
                    <img
                      src={getHotelImage(hotel)}
                      alt={hotel.name}
                      className="hotel-image"
                      onError={(e) => {
                        e.currentTarget.onerror = null;
                        e.currentTarget.src = DEFAULT_IMAGE;
                      }}
                    />

                    <div className="hotel-rating-badge">
                      {ratingSummary.count > 0 ? (
                        <>
                          <i className="bi bi-star-fill"></i>
                          <strong>{ratingSummary.average.toFixed(1)}</strong>
                          <span>({ratingSummary.count})</span>
                        </>
                      ) : (
                        <>
                          <i className="bi bi-star"></i>
                          <span>{t("ui.noRatings")}</span>
                        </>
                      )}
                    </div>
                  </div>

                  {/* Hotel information */}
                  <div className="hotel-info">
                    <h2>{hotel.name}</h2>

                    <p className="hotel-location">
                      <i className="bi bi-geo-alt-fill me-1"></i>
                      {hotelLocation}
                    </p>

                    <p className="facility">
                      <i className="bi bi-building me-2"></i>
                      {t("ui.hotel")}
                    </p>

                    <p className="description">{hotel.description}</p>

                    <div className="refund">
                      {t("ui.matchingRooms", { count: matchingRooms.length })}
                      
                    </div>
                  </div>

                  {/* Right side: Rating, price and reserve */}
                  <div className="hotel-price-sale">
                    {/* Guest Rating */}
                    <div className="hotel-rating-box">
                      <div className="rating-box-header">
                        <div>
                          <h4>{t("ui.guestRating")}</h4>
                          <span>
                            {ratingSummary.count > 0
                              ? `${ratingSummary.count} ${t("ui.reviews")}`
                              : `${t("ui.noReviewsYet")}`}
                          </span>
                        </div>

                        <div className="rating-score">
                          <strong>
                            {ratingSummary.count > 0
                              ? ratingSummary.average.toFixed(1)
                              : "—"}
                          </strong>
                          <i className="bi bi-star-fill"></i>
                        </div>
                      </div>

                      <div className="rating-box-actions">
                        <div className="rating-box-stars">
                          {renderStars(Math.round(ratingSummary.average))}
                        </div>

                        <button
                          type="button"
                          className="rating-box-button"
                          onClick={() => openRatingForm(hotel.id)}
                        >
                          <i className="bi bi-pencil-square me-1"></i>
                          {t("ui.writeReview")}
                        </button>
                      </div>
                    </div>

                    {/* Availability */}
                    <span className="sale">
                      {matchingRooms.some(isRoomAvailable)
                        ? t("ui.available")
                        : t("ui.roomOptions")}
                    </span>

                    {/* Price */}
                    {lowestPrice !== null ? (
                      <>
                        <p className="nightly">
                          ¥{lowestPrice.toFixed(2)}
                          <small> {t("ui.nightly")}</small>
                        </p>

                        <p className="total">
                          {t("home.from")} ¥{lowestPrice.toFixed(2)}
                        </p>

                        <p className="tax">{t("ui.priceShownPerNight")}</p>
                      </>
                    ) : (
                      <p className="tax">{t("ui.noMatchingRooms")}</p>
                    )}

                    {/* Reserve button */}
                    <button
                      type="button"
                      className="btn btn-success"
                      onClick={() => handleReserve(hotel.id)}
                    >
                      <i className="bi bi-calendar-check me-2"></i>
                      {t("ui.reserve")}
                    </button>
                  </div>

                  {/* Rating modal */}
                  {ratingForms[hotel.id] &&
                    createPortal(
                      <div
                        className="rating-modal-overlay"
                        onClick={() => closeRatingForm(hotel.id)}
                      >
                        <div
                          className="rating-modal"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <button
                            type="button"
                            className="rating-modal-close"
                            onClick={() => closeRatingForm(hotel.id)}
                          >
                            <i className="bi bi-x-lg"></i>
                          </button>

                          <div className="rating-modal-icon">
                            <i className="bi bi-star-fill"></i>
                          </div>

                          <h3>{t("ui.rateExperience")}</h3>

                          <p className="rating-modal-hotel-name">
                            {hotel.name}
                          </p>

                          <div className="rating-modal-stars">
                            {renderStars(draft.stars, true, (stars) =>
                              updateRatingDraft(hotel.id, "stars", stars),
                            )}
                          </div>

                          <p className="rating-selected-text">
                            {draft.stars}{" "}
                            {t("ui.starsOutOfFive", { count: draft.stars })}
                          </p>

                          <label htmlFor={`rating-comment-${hotel.id}`}>
                            {t("ui.yourReview")}
                          </label>

                          <textarea
                            id={`rating-comment-${hotel.id}`}
                            rows="4"
                            placeholder={t("ui.shareHotelExperience")}
                            value={draft.comment}
                            onChange={(e) =>
                              updateRatingDraft(
                                hotel.id,
                                "comment",
                                e.target.value,
                              )
                            }
                          />

                          {ratingErrors[hotel.id] && (
                            <p className="rating-error">
                              {ratingErrors[hotel.id]}
                            </p>
                          )}

                          <button
                            type="button"
                            className="rating-modal-submit"
                            disabled={ratingSubmitting[hotel.id]}
                            onClick={() => handleSubmitRating(hotel.id)}
                          >
                            {ratingSubmitting[hotel.id]
                              ? t("ui.submitting")
                              : t("ui.submitReview")}
                          </button>
                        </div>
                      </div>,
                      document.body,
                    )}
                </div>
              );
            })}

            {filteredHotels.length === 0 && (
              <div className="no-hotels">
                <i className="bi bi-building"></i>
                <h3>{t("ui.noHotelsFound")}</h3>
                <p>{t("ui.noHotelsMatchFilters")}</p>
              </div>
            )}
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="hotel-pagination">
              <button
                type="button"
                className="pagination-btn"
                disabled={currentPage === 1}
                onClick={() => setCurrentPage((prev) => prev - 1)}
              >
                <i className="bi bi-chevron-left"></i>
              </button>

              {Array.from({ length: totalPages }, (_, index) => index + 1).map(
                (page) => (
                  <button
                    type="button"
                    key={page}
                    className={`pagination-btn ${
                      currentPage === page ? "active" : ""
                    }`}
                    onClick={() => setCurrentPage(page)}
                  >
                    {page}
                  </button>
                ),
              )}

              <button
                type="button"
                className="pagination-btn"
                disabled={currentPage === totalPages}
                onClick={() => setCurrentPage((prev) => prev + 1)}
              >
                <i className="bi bi-chevron-right"></i>
              </button>
            </div>
          )}
        </main>
      </div>
    </div>
  );
};

export default HotelBooking;
