import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Link, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { fetchAllDestinations } from "../../reducers/DestinationSlice";
import { selectAllDestinations } from "../../selectors/DestinationSelector";
import axios from "axios";
import "./Destination.css";
import { createPortal } from "react-dom";

const API_URL = import.meta.env.VITE_API_URL || "";

const Destination = () => {
  // Destination reviews
  const [reviews, setReviews] = useState([]);
  const [reviewsLoading, setReviewsLoading] = useState(false);

  const [activeReviewDestination, setActiveReviewDestination] = useState(null);
  const [reviewDraft, setReviewDraft] = useState({
    stars: 5,
    comment: "",
  });

  const [reviewSubmitting, setReviewSubmitting] = useState(false);
  const [reviewError, setReviewError] = useState("");
  const { t, i18n } = useTranslation();
  const filterLabels = {
    season: t("ui.season"),
    category: t("ui.categories"),
    event: t("ui.event"),
    month: t("ui.month"),
    location: t("ui.location"),
    workingDay: t("ui.workingDay"),
  };

  const dispatch = useDispatch();
  const navigate = useNavigate();
  const destinations = useSelector(selectAllDestinations) || [];

  const [search, setSearch] = useState("");
  const [favorites, setFavorites] = useState([]);
  const [favoriteLoading, setFavoriteLoading] = useState(false);

  const [currentPage, setCurrentPage] = useState(1);
  const destinationsPerPage = 6;

  const SEASON_MONTHS = {
  spring: [3, 4, 5],  // March, April, May
  summer: [6, 7, 8],  // June, July, August
  autumn: [9, 10, 11], // September, October, November
  winter: [12, 1, 2],  // December, January, February
  };
  const [filters, setFilters] = useState({
    season: "",
    category: "",
    event: "",
    month: "",
    location: "",
    workingDay: "",
  });

  const [sortBy, setSortBy] = useState("default");

  useEffect(() => {
    dispatch(fetchAllDestinations());
  }, [dispatch]);

  // Load the logged-in user's destination favorites
  useEffect(() => {
    const token = localStorage.getItem("accessToken");

    if (!token) {
      setFavorites([]);
      return;
    }

    const fetchFavorites = async () => {
      try {
        const response = await fetch(`${API_URL}/api/favorites/`, {
          method: "GET",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        if (!response.ok) {
          throw new Error("Failed to load favorites");
        }

        const data = await response.json();
        setFavorites(Array.isArray(data) ? data : data.results || []);
      } catch (error) {
        console.error("Error loading favorites:", error);
      }
    };

    fetchFavorites();
  }, []);
  // Fetch destination reviews
  useEffect(() => {
    const fetchReviews = async () => {
      setReviewsLoading(true);

      try {
        const response = await axios.get(`${API_URL}/api/reviews/`);

        const data = Array.isArray(response.data)
          ? response.data
          : response.data.results || [];

        setReviews(data);
      } catch (error) {
        console.error("Error fetching destination reviews:", error);
        setReviews([]);
      } finally {
        setReviewsLoading(false);
      }
    };

    fetchReviews();
  }, []);
  /* get a name from a string or object */

  const getName = (item) => {
    if (typeof item === "string") {
      return item;
    }

    return item?.name || "";
  };

  /* get unique values for the filter dropdowns */

  const getUniqueValues = (items) => {
    return [...new Set(items.filter(Boolean))].sort((a, b) =>
      String(a).localeCompare(String(b)),
    );
  };

  const seasons = getUniqueValues(
    destinations.flatMap((destination) =>
      (destination.seasons || []).map(getName),
    ),
  );

  const categories = getUniqueValues(
    destinations.flatMap((destination) =>
      (destination.categories || []).map(getName),
    ),
  );

  const events = getUniqueValues(
    destinations.flatMap((destination) =>
      (destination.events || []).map(getName),
    ),
  );

  const locations = getUniqueValues(
    destinations.flatMap((destination) => [
      destination.location?.town,
      destination.location?.region?.name,
    ]),
  );

  /* get the destination image */

  const getDestinationImage = (destination) => {
    const image = destination.images?.[0];

    if (!image) return "";

    const imagePath = typeof image === "string" ? image : image.image || "";

    if (!imagePath) return "";

    // Return full URL if already absolute
    if (imagePath.startsWith("http")) {
      return imagePath;
    }

    // Convert relative media path to full URL
    return `${API_URL}${imagePath.startsWith("/") ? "" : "/"}${imagePath}`;
  };

  /* get category names */

  const getCategoryNames = (destination) => {
    return (destination.categories || []).map(getName).filter(Boolean);
  };

  /* check whether a value matches the selected month */

  const matchesMonth = (destination, selectedMonth) => {
  if (!selectedMonth) return true;

  const monthNumber = Number(selectedMonth);

  if (!monthNumber || monthNumber < 1 || monthNumber > 12) {
    return false;
  }

  // 1. Check destination seasons
  const destinationSeasons = (destination.seasons || [])
    .map((season) => getName(season).trim().toLowerCase());

  const seasonMatch = destinationSeasons.some((season) =>
    (SEASON_MONTHS[season] || []).includes(monthNumber)
  );

  if (seasonMatch) return true;

  // 2. Check direct destination month fields
  const destinationMonthValues = [
    destination.month,
    destination.event_month,
    destination.eventMonth,
  ];

  if (
    destinationMonthValues.some(
      (month) => Number(month) === monthNumber
    )
  ) {
    return true;
  }

  // 3. Check event dates
  const events = destination.events || [];

  return events.some((event) => {
    if (!event || typeof event !== "object") return false;

    // Check explicit event month
    const eventMonth =
      event.month ?? event.event_month ?? event.eventMonth;

    if (eventMonth && Number(eventMonth) === monthNumber) {
      return true;
    }

    const startDate = event.start_date;
    const endDate = event.end_date;

    // Support events with start_date and end_date
    if (startDate && endDate) {
      const start = new Date(`${startDate}T00:00:00`);
      const end = new Date(`${endDate}T23:59:59`);

      if (
        Number.isNaN(start.getTime()) ||
        Number.isNaN(end.getTime()) ||
        start > end
      ) {
        return false;
      }

      // Check whether the selected month occurs within the event range
      for (
        let year = start.getFullYear();
        year <= end.getFullYear();
        year++
      ) {
        const monthStart = new Date(year, monthNumber - 1, 1);
        const monthEnd = new Date(year, monthNumber, 0, 23, 59, 59);

        if (start <= monthEnd && end >= monthStart) {
          return true;
        }
      }

      return false;
    }

    // Backward compatibility for single event dates
    const eventDate = event.date;

    if (eventDate) {
      const parsedDate = new Date(eventDate);

      return (
        !Number.isNaN(parsedDate.getTime()) &&
        parsedDate.getMonth() + 1 === monthNumber
      );
    }

    return false;
  });
};

  /* check whether a destination is available on the selected day */

const matchesWorkingDay = (destination, selectedDay) => {
  if (!selectedDay) return true;

  const DAY_ALIASES = {
    monday: "mon",
    tuesday: "tue",
    wednesday: "wed",
    thursday: "thu",
    friday: "fri",
    saturday: "sat",
    sunday: "sun",
  };

  const selected = DAY_ALIASES[selectedDay.toLowerCase()]
    || selectedDay.toLowerCase().slice(0, 3);

  const workingDays = destination.working_days;

  if (!workingDays) return false;

  // Handle arrays
  if (Array.isArray(workingDays)) {
    return workingDays.some((day) => {
      const value = getName(day).trim().toLowerCase();

      if (value === "mon-sun") return true;

      return (
        DAY_ALIASES[value] ||
        value.slice(0, 3)
      ) === selected;
    });
  }

  // Handle strings
  if (typeof workingDays === "string") {
    const normalized = workingDays.trim().toLowerCase();

    // Every day
    if (
      normalized === "mon-sun" ||
      normalized === "mon – sun" ||
      normalized === "monday-sunday"
    ) {
      return true;
    }

    const days = normalized
      .split(",")
      .map((day) => day.trim());

    return days.some((day) => {
      const normalizedDay =
        DAY_ALIASES[day] || day.slice(0, 3);

      return normalizedDay === selected;
    });
  }

  // Handle object format
  if (typeof workingDays === "object") {
    return Boolean(
      workingDays[selectedDay] ||
      workingDays[selectedDay.toLowerCase()] ||
      workingDays[selected]
    );
  }

  return false;
};

  /* filter destinations using the selected filters */

  let filteredDestinations = destinations.filter((destination) => {
    const searchText = search.trim().toLowerCase();

    const name = destination.name || "";
    const description = destination.description || "";
    const town = destination.location?.town || "";
    const region = destination.location?.region?.name || "";

    const matchesSearch =
      !searchText ||
      name.toLowerCase().includes(searchText) ||
      description.toLowerCase().includes(searchText) ||
      town.toLowerCase().includes(searchText) ||
      region.toLowerCase().includes(searchText);

    const matchesSeason =
      !filters.season ||
      (destination.seasons || []).some(
        (season) =>
          getName(season).toLowerCase() === filters.season.toLowerCase(),
      );

    const matchesCategory =
      !filters.category ||
      (destination.categories || []).some(
        (category) =>
          getName(category).toLowerCase() === filters.category.toLowerCase(),
      );

    const matchesEvent =
      !filters.event ||
      (destination.events || []).some(
        (event) => getName(event).toLowerCase() === filters.event.toLowerCase(),
      );

    const matchesLocation =
      !filters.location ||
      town.toLowerCase() === filters.location.toLowerCase() ||
      region.toLowerCase() === filters.location.toLowerCase();

    const monthMatch = matchesMonth(destination, filters.month);

    const workingDayMatch = matchesWorkingDay(destination, filters.workingDay);

    return (
      matchesSearch &&
      matchesSeason &&
      matchesCategory &&
      matchesEvent &&
      matchesLocation &&
      monthMatch &&
      workingDayMatch
    );
  });

  /* sort destinations  */

  if (sortBy === "name-asc") {
    filteredDestinations.sort((a, b) =>
      (a.name || "").localeCompare(b.name || ""),
    );
  } else if (sortBy === "name-desc") {
    filteredDestinations.sort((a, b) =>
      (b.name || "").localeCompare(a.name || ""),
    );
  }

  /* clear all filters */

  const clearFilters = () => {
    setSearch("");

    setFilters({
      season: "",
      category: "",
      event: "",
      month: "",
      location: "",
      workingDay: "",
    });

    setSortBy("default");
  };

  const hasActiveFilters =
    search.trim() !== "" || Object.values(filters).some(Boolean);

  /* remove an individual filter */

  const clearSingleFilter = (filterName) => {
    setFilters((previousFilters) => ({
      ...previousFilters,
      [filterName]: "",
    }));
  };

  // Get the destination ID from a favorite response
  const getFavoriteDestinationId = (favorite) => {
    return (
      favorite.destination?.id ??
      favorite.destination_id ??
      favorite.destination
    );
  };

  // Add or remove a destination from the logged-in user's favorites
  const toggleFavorite = async (destinationId) => {
    const token = localStorage.getItem("accessToken");

    if (!token) {
      navigate("/login");
      return;
    }

    const existingFavorite = favorites.find(
      (favorite) =>
        Number(getFavoriteDestinationId(favorite)) === Number(destinationId),
    );

    setFavoriteLoading(true);

    try {
      if (existingFavorite) {
        const response = await fetch(
          `${API_URL}/api/favorites/${existingFavorite.id}/`,
          {
            method: "DELETE",
            headers: {
              Authorization: `Bearer ${token}`,
            },
          },
        );

        if (!response.ok) {
          throw new Error("Could not remove favorite");
        }

        setFavorites((previous) =>
          previous.filter((favorite) => favorite.id !== existingFavorite.id),
        );
      } else {
        const response = await fetch(`${API_URL}/api/favorites/`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ destination: destinationId }),
        });

        if (!response.ok) {
          const errorData = await response.json().catch(() => ({}));
          throw new Error(
            errorData.detail || "Could not add destination to favorites",
          );
        }

        const newFavorite = await response.json();
        setFavorites((previous) => [...previous, newFavorite]);
      }
    } catch (error) {
      console.error("Favorite error:", error);
      window.alert(error.message || "Something went wrong. Please try again.");
    } finally {
      setFavoriteLoading(false);
    }
  };

  // Reset to the first page whenever search, filters, or sorting changes
  useEffect(() => {
    setCurrentPage(1);
  }, [search, filters, sortBy]);

  const totalPages = Math.ceil(
    filteredDestinations.length / destinationsPerPage,
  );

  const startIndex = (currentPage - 1) * destinationsPerPage;

  const currentDestinations = filteredDestinations.slice(
    startIndex,
    startIndex + destinationsPerPage,
  );
  // Get reviews belonging to a destination
  const getDestinationReviews = (destinationId) => {
    return reviews.filter(
      (review) =>
        Number(review.destination?.id ?? review.destination) ===
        Number(destinationId),
    );
  };

  // Calculate average destination rating
  const getDestinationRating = (destinationId) => {
    const destinationReviews = getDestinationReviews(destinationId);

    if (destinationReviews.length === 0) {
      return 0;
    }

    const total = destinationReviews.reduce(
      (sum, review) => sum + Number(review.stars || 0),
      0,
    );

    return total / destinationReviews.length;
  };

  // Open or close the quick review form
  const handleOpenQuickReview = (destinationId) => {
    const token = localStorage.getItem("accessToken");

    if (!token) {
      navigate("/login");
      return;
    }

    if (activeReviewDestination === destinationId) {
      setActiveReviewDestination(null);
      setReviewError("");
      return;
    }

    setActiveReviewDestination(destinationId);
    setReviewDraft({
      stars: 5,
      comment: "",
    });
    setReviewError("");
  };

  // Update review form
  const handleReviewDraftChange = (field, value) => {
    setReviewDraft((previous) => ({
      ...previous,
      [field]: value,
    }));
  };

  // Submit destination review
  const handleSubmitQuickReview = async (destinationId) => {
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
          destination: destinationId,
          stars: Number(reviewDraft.stars),
          comment: reviewDraft.comment.trim(),
        },
        {
          headers: {
            "Content-Type": "application/json",
            Accept: "application/json",
            Authorization: `Bearer ${token}`,
          },
        },
      );

      // Add the newly submitted review immediately.
      setReviews((previous) => [response.data, ...previous]);

      setReviewDraft({
        stars: 5,
        comment: "",
      });

      setActiveReviewDestination(null);
    } catch (error) {
      console.error("Error submitting destination review:", error);

      const data = error.response?.data;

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

  /* render the destination page */

  return (
    <div className="container">
      <main className="destination-page">
        {/* destination heading */}

        <section className="destination-hero">
          <div className="destination-hero-content">
            <span className="destination-eyebrow">
              <i className="fa-solid fa-location-dot"></i>
              {t("ui.exploreEyebrow")}
            </span>

            <h1>{t("ui.discoverMorePlaces")}</h1>

            <p>{t("ui.destinationHeroDescription")}</p>
          </div>

          <div className="destination-hero-icon">
            <i className="fa-solid fa-mountain-sun"></i>
          </div>
        </section>

        {/* horizontal destination filters */}

        <section className="destination-filter-section">
          <div className="destination-filter-header">
            <div>
              <h2>{t("ui.findYourDestination")}</h2>

              <p>{t("ui.destinationFilterDescription")}</p>
            </div>

            <button
              type="button"
              className="destination-clear-button"
              onClick={clearFilters}
            >
              <i className="fa-solid fa-rotate-left"></i>
              {t("ui.clearFilters")}
            </button>
          </div>

          {/* filter controls */}

          <div className="destination-filter-bar">
            {/* search */}

            <div className="destination-filter-control destination-search-control">
              <label htmlFor="destination-search">{t("ui.search")}</label>

              <div className="destination-search-box">
                <i className="fa-solid fa-magnifying-glass"></i>

                <input
                  id="destination-search"
                  type="text"
                  placeholder={t("ui.searchDestinationsPlaceholder")}
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />

                {search && (
                  <button
                    type="button"
                    className="destination-search-clear"
                    aria-label={t("ui.clearSearch")}
                    onClick={() => setSearch("")}
                  >
                    <i className="fa-solid fa-xmark"></i>
                  </button>
                )}
              </div>
            </div>

            {/* season */}

            <div className="destination-filter-control">
              <label htmlFor="destination-season">
                <i className="fa-solid fa-leaf"></i>
                {t("ui.season")}
              </label>

              <select
                id="destination-season"
                value={filters.season}
                onChange={(e) =>
                  setFilters({
                    ...filters,
                    season: e.target.value,
                  })
                }
              >
                <option value="">{t("ui.allSeasons")}</option>

                {seasons.map((season) => (
                  <option key={season} value={season}>
                    {season}
                  </option>
                ))}
              </select>
            </div>

            {/* category */}

            <div className="destination-filter-control">
              <label htmlFor="destination-category">
                <i className="fa-solid fa-tags"></i>
                {t("ui.categories")}
              </label>

              <select
                id="destination-category"
                value={filters.category}
                onChange={(e) =>
                  setFilters({
                    ...filters,
                    category: e.target.value,
                  })
                }
              >
                <option value="">{t("ui.allCategories")}</option>

                {categories.map((category) => (
                  <option key={category} value={category}>
                    {category}
                  </option>
                ))}
              </select>
            </div>

            {/* location */}

            <div className="destination-filter-control">
              <label htmlFor="destination-location">
                <i className="fa-solid fa-map-location-dot"></i>
                {t("ui.location")}
              </label>

              <select
                id="destination-location"
                value={filters.location}
                onChange={(e) =>
                  setFilters({
                    ...filters,
                    location: e.target.value,
                  })
                }
              >
                <option value="">{t("ui.allLocations")}</option>

                {locations.map((location) => (
                  <option key={location} value={location}>
                    {location}
                  </option>
                ))}
              </select>
            </div>

            {/* event */}

            <div className="destination-filter-control">
              <label htmlFor="destination-event">
                <i className="fa-solid fa-calendar-days"></i>
                {t("ui.event")}
              </label>

              <select
                id="destination-event"
                value={filters.event}
                onChange={(e) =>
                  setFilters({
                    ...filters,
                    event: e.target.value,
                  })
                }
              >
                <option value="">{t("ui.allEvents")}</option>

                {events.map((event) => (
                  <option key={event} value={event}>
                    {event}
                  </option>
                ))}
              </select>
            </div>

            {/* month */}

            <div className="destination-filter-control">
              <label htmlFor="destination-month">
                <i className="fa-regular fa-calendar"></i>
                {t("ui.month")}
              </label>

              <select
                id="destination-month"
                value={filters.month}
                onChange={(e) =>
                  setFilters({
                    ...filters,
                    month: e.target.value,
                  })
                }
              >
                <option value="">{t("ui.allMonths")}</option>

                {Array.from({ length: 12 }, (_, index) => (
                  <option key={index + 1} value={index + 1}>
                    {new Date(2000, index).toLocaleString(i18n.language, {
                      month: "long",
                    })}
                  </option>
                ))}
              </select>
            </div>

            {/* working day */}

            <div className="destination-filter-control">
              <label htmlFor="destination-working-day">
                <i className="fa-regular fa-clock"></i>
                {t("ui.workingDay")}
              </label>

              <select
                id="destination-working-day"
                value={filters.workingDay}
                onChange={(e) =>
                  setFilters({
                    ...filters,
                    workingDay: e.target.value,
                  })
                }
              >
                <option value="">{t("ui.allDays")}</option>
                <option value="Monday">{t("ui.monday")}</option>
                <option value="Tuesday">{t("ui.tuesday")}</option>
                <option value="Wednesday">{t("ui.wednesday")}</option>
                <option value="Thursday">{t("ui.thursday")}</option>
                <option value="Friday">{t("ui.friday")}</option>
                <option value="Saturday">{t("ui.saturday")}</option>
                <option value="Sunday">{t("ui.sunday")}</option>
              </select>
            </div>
          </div>

          {/* selected filter chips */}

          {hasActiveFilters && (
            <div className="destination-active-filters">
              <span className="destination-active-label">
                {t("ui.activeFilters")}
              </span>

              {search && (
                <button
                  type="button"
                  className="destination-filter-chip"
                  onClick={() => setSearch("")}
                >
                  {t("ui.search")}: {search}
                  <i className="fa-solid fa-xmark"></i>
                </button>
              )}

              {Object.entries(filters).map(([key, value]) =>
                value ? (
                  <button
                    type="button"
                    className="destination-filter-chip"
                    key={key}
                    onClick={() => clearSingleFilter(key)}
                  >
                    {key === "workingDay"
                      ? "Working Day"
                      : key.charAt(0).toUpperCase() + key.slice(1)}
                    :{" "}
                    {key === "month"
                      ? new Date(2000, Number(value) - 1).toLocaleString("en", {
                          month: "long",
                        })
                      : value}
                    <i className="fa-solid fa-xmark"></i>
                  </button>
                ) : null,
              )}
            </div>
          )}
        </section>

        {/* destination results header */}

        <section className="destination-results-header">
          <div>
            <h2>{t("ui.exploreDestinations")}</h2>

            <p>
              {t("ui.showingDestinations", {
                count: filteredDestinations.length,
                total: destinations.length,
              })}
            </p>
          </div>

          <div className="destination-sort">
            <label htmlFor="destination-sort">{t("ui.sortBy")}</label>

            <select
              id="destination-sort"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
            >
              <option value="default">{t("ui.recommended")}</option>
              <option value="name-asc">{t("ui.nameAToZ")}</option>
              <option value="name-desc">{t("ui.nameZToA")}</option>
            </select>
          </div>
        </section>

        {/* destination cards */}

        {filteredDestinations.length > 0 ? (
          <>
            <section className="destination-grid">
              {currentDestinations.map((destination) => {
                const imageUrl = getDestinationImage(destination);
                const destinationReviews = getDestinationReviews(
                  destination.id,
                );
                const averageRating = getDestinationRating(destination.id);
                const isReviewFormOpen =
                  activeReviewDestination === destination.id;
                const categoryNames = getCategoryNames(destination);

                return (
                  <article className="destination-card" key={destination.id}>
                    <button
                      type="button"
                      className={`destination-favorite-button ${
                        favorites.some(
                          (favorite) =>
                            Number(getFavoriteDestinationId(favorite)) ===
                            Number(destination.id),
                        )
                          ? "is-favorite"
                          : ""
                      }`}
                      onClick={() => toggleFavorite(destination.id)}
                      disabled={favoriteLoading}
                      aria-label={
                        favorites.some(
                          (favorite) =>
                            Number(getFavoriteDestinationId(favorite)) ===
                            Number(destination.id),
                        )
                          ? t("ui.removeFromFavorites")
                          : t("ui.addToFavorites")
                      }
                      title={
                        favorites.some(
                          (favorite) =>
                            Number(getFavoriteDestinationId(favorite)) ===
                            Number(destination.id),
                        )
                          ? t("ui.removeFromFavorites")
                          : t("ui.addToFavorites")
                      }
                    >
                      <i className="fa-solid fa-heart"></i>
                    </button>

                    {/* destination image */}

                    <Link
                      to={`/destinations/${destination.id}`}
                      className="destination-image-link"
                      aria-label={t("ui.viewDestination", {
                        name: destination.name,
                      })}
                    >
                      <div className="destination-card-image">
                        {imageUrl ? (
                          <img
                            src={imageUrl}
                            alt={destination.name || "Destination"}
                            loading="lazy"
                            onError={(e) => {
                              console.error(
                                "Destination image failed:",
                                imageUrl,
                              );
                              e.currentTarget.onerror = null;
                              e.currentTarget.src =
                                "/img/default_destination.png";
                            }}
                          />
                        ) : (
                          <div className="image-placeholder">
                            <i className="fa-regular fa-image"></i>
                            <span>{t("ui.noImageAvailable")}</span>
                          </div>
                        )}

                        <span className="image-overlay-label">
                          <i className="fa-solid fa-location-dot"></i>
                          {destination.location?.town ||
                            destination.location?.region?.name ||
                            t("ui.japan")}

                          {destination.location?.town &&
                            destination.location?.region?.name &&
                            `, ${destination.location.region.name}`}
                        </span>
                      </div>
                    </Link>

                    {/* destination information */}

                    <div className="destination-card-body">
                      <h3 className="destination-card-title">
                        {destination.name}
                      </h3>

                      {/* <p className="destination-description">
                        {destination.description ||
                          t("ui.defaultDestinationDescription")}
                      </p> */}

                      {/* category badges */}

                      {categoryNames.length > 0 && (
                        <div className="destination-categories">
                          {categoryNames.slice(0, 2).map((category) => (
                            <span
                              className="destination-category"
                              key={category}
                            >
                              {category}
                            </span>
                          ))}
                        </div>
                      )}
                      {/* Destination rating */}
                      <div className="destination-card-rating">
                        {destinationReviews.length > 0 ? (
                          <>
                            <div className="destination-rating-stars">
                              {[1, 2, 3, 4, 5].map((star) => (
                                <i
                                  key={star}
                                  className={`fa-solid fa-star ${
                                    star <= Math.round(averageRating)
                                      ? "filled"
                                      : ""
                                  }`}
                                ></i>
                              ))}
                            </div>

                            <strong>{averageRating.toFixed(1)}</strong>

                            <span>
                              ({destinationReviews.length} {t("ui.reviews")})
                            </span>
                          </>
                        ) : (
                          <span className="destination-no-rating">
                            {reviewsLoading
                              ? t("ui.loadingReviews")
                              : t("ui.noReviewsYet")}
                          </span>
                        )}
                      </div>

                      {/* Quick review button */}
                      <button
                        type="button"
                        className="destination-quick-review-toggle"
                        onClick={() => handleOpenQuickReview(destination.id)}
                      >
                        <i className="fa-regular fa-star"></i>
                        {t("ui.writeReview")}
                      </button>

                      {/* Quick review modal */}
                      {isReviewFormOpen &&
                        createPortal(
                          <div
                            className="destination-review-modal-overlay"
                            onClick={() => {
                              setActiveReviewDestination(null);
                              setReviewError("");
                            }}
                          >
                            <div
                              className="destination-review-modal"
                              onClick={(e) => e.stopPropagation()}
                            >
                              <button
                                type="button"
                                className="destination-review-modal-close"
                                onClick={() => {
                                  setActiveReviewDestination(null);
                                  setReviewError("");
                                }}
                                disabled={reviewSubmitting}
                                aria-label={t("ui.cancel")}
                              >
                                <i className="fa-solid fa-xmark"></i>
                              </button>

                              <div className="destination-review-modal-icon">
                                <i className="fa-solid fa-star"></i>
                              </div>

                              <h3>{t("ui.rateExperience")}</h3>

                              <p className="destination-review-modal-name">
                                {destination.name}
                              </p>

                              {/* Interactive stars */}
                              <div className="destination-review-modal-stars">
                                {[1, 2, 3, 4, 5].map((star) => (
                                  <button
                                    key={star}
                                    type="button"
                                    className={
                                      star <= reviewDraft.stars ? "active" : ""
                                    }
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

                              <p className="destination-review-selected-rating">
                                {reviewDraft.stars}/5
                              </p>

                              {/* Review comment */}
                              <label
                                htmlFor={`destination-review-${destination.id}`}
                              >
                                {t("ui.yourReview")}
                              </label>

                              <textarea
                                id={`destination-review-${destination.id}`}
                                rows="4"
                                placeholder={t("ui.shareDestinationExperience")}
                                value={reviewDraft.comment}
                                onChange={(e) =>
                                  handleReviewDraftChange(
                                    "comment",
                                    e.target.value,
                                  )
                                }
                                disabled={reviewSubmitting}
                              />

                              {/* Error */}
                              {reviewError && (
                                <p className="destination-review-modal-error">
                                  <i className="fa-solid fa-circle-exclamation"></i>
                                  {reviewError}
                                </p>
                              )}

                              {/* Submit */}
                              <button
                                type="button"
                                className="destination-review-modal-submit"
                                disabled={reviewSubmitting}
                                onClick={() =>
                                  handleSubmitQuickReview(destination.id)
                                }
                              >
                                {reviewSubmitting ? (
                                  <>
                                    <span className="spinner-border spinner-border-sm me-2"></span>
                                    {t("ui.submitting")}
                                  </>
                                ) : (
                                  <>
                                    <i className="fa-solid fa-paper-plane me-2"></i>
                                    {t("ui.submitReview")}
                                  </>
                                )}
                              </button>
                            </div>
                          </div>,
                          document.body,
                        )}
                      {/* opening and closing times */}

                      {(destination.opening_time ||
                        destination.closing_time) && (
                        <div className="destination-info">
                          <i className="fa-regular fa-clock"></i>

                          <span>
                            {destination.opening_time || t("ui.notAvailable")}
                            {" - "}
                            {destination.closing_time || t("ui.notAvailable")}
                          </span>
                        </div>
                      )}

                      {/* destination event */}

                      {destination.events?.length > 0 && (
                        <div className="destination-event">
                          <i className="fa-solid fa-calendar-check"></i>

                          <span>{getName(destination.events[0])}</span>
                        </div>
                      )}

                      {/* view details link */}

                      <Link
                        to={`/destinations/${destination.id}`}
                        className="destination-card-link"
                      >
                        <span>{t("ui.viewDetails")}</span>
                        <i className="fa-solid fa-arrow-right"></i>
                      </Link>
                    </div>
                  </article>
                );
              })}
            </section>

            {totalPages > 1 && (
              <div className="destination-pagination">
                <button
                  type="button"
                  className="destination-pagination-arrow"
                  onClick={() => setCurrentPage((page) => page - 1)}
                  disabled={currentPage === 1}
                >
                  <i className="fa-solid fa-chevron-left"></i>
                  {t("ui.previousPage")}
                </button>

                <div className="destination-pagination-numbers">
                  {Array.from({ length: totalPages }, (_, index) => {
                    const page = index + 1;

                    return (
                      <button
                        type="button"
                        key={page}
                        className={`destination-pagination-number ${
                          currentPage === page ? "active" : ""
                        }`}
                        onClick={() => setCurrentPage(page)}
                        aria-current={currentPage === page ? "page" : undefined}
                      >
                        {page}
                      </button>
                    );
                  })}
                </div>

                <button
                  type="button"
                  className="destination-pagination-arrow"
                  onClick={() => setCurrentPage((page) => page + 1)}
                  disabled={currentPage === totalPages}
                >
                  {t("ui.nextPage")}
                  <i className="fa-solid fa-chevron-right"></i>
                </button>
              </div>
            )}
          </>
        ) : (
          <section className="no-destinations">
            <div className="no-destinations-icon">
              <i className="fa-solid fa-map-location-dot"></i>
            </div>

            <h2>{t("ui.noDestinationsFound")}</h2>

            <p>{t("ui.noDestinationsMatchFilters")}</p>

            <button
              type="button"
              className="reset-filters-button"
              onClick={clearFilters}
            >
              <i className="fa-solid fa-rotate-left"></i>
              {t("ui.resetFilters")}
            </button>
          </section>
        )}
      </main>
    </div>
  );
};

export default Destination;
