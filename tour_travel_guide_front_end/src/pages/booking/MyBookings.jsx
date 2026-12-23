import React, { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { getBookings, cancelBooking } from "../../api/bookingAPI";

import "./MyBookings.css";

const MyBookings = () => {
  const navigate = useNavigate();
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);

  const [searchTerm, setSearchTerm] = useState("");
  const [currentPage, setCurrentPage] = useState(1);

  const bookingsPerPage = 5;

  // =========================================
  // FETCH BOOKINGS
  // =========================================

  const fetchBookings = async () => {
    try {
      setLoading(true);

      const token = localStorage.getItem("accessToken");

      if (!token) {
        navigate("/login");
        return;
      }

      const response = await getBookings();

      // Support both direct data and Axios response formats
      const data = response?.data ?? response;

      setBookings(
        Array.isArray(data)
          ? data
          : Array.isArray(data?.results)
            ? data.results
            : [],
      );
    } catch (error) {
      console.error("Error fetching bookings:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBookings();
  }, []);

  // =========================================
  // CANCEL BOOKING
  // =========================================

  const handleCancelBooking = async (bookingId) => {
    const confirmed = window.confirm(t("ui.confirmCancelBooking"));

    if (!confirmed) return;

    try {
      await cancelBooking(bookingId);

      setBookings((prevBookings) =>
        prevBookings.filter((booking) => booking.id !== bookingId),
      );

      alert(t("ui.bookingCancelled"));
    } catch (error) {
      console.error("Error cancelling booking:", error);

      alert(error.response?.data?.detail || t("ui.cancelBookingFailed"));
    }
  };

  // =========================================
  // FORMAT PRICE
  // =========================================

  const formatPrice = (price) => {
    return Number(price || 0).toLocaleString();
  };

  // =========================================
  // FORMAT DATE
  // =========================================

  const { t, i18n } = useTranslation();

  const formatDate = (date) => {
    if (!date) return t("ui.notAvailable");

    const localeMap = {
      en: "en-GB",
      mm: "my-MM",
      bn: "bn-BD",
      ja: "ja-JP",
    };

    const language = i18n.language?.split("-")[0] || "en";

    return new Date(date).toLocaleDateString(localeMap[language] || "en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  // =========================================
  // CALCULATE CHECK-OUT DATE
  // =========================================

  const getCheckOutDate = (reservationDate, duration) => {
    if (!reservationDate || !duration) return "N/A";

    const date = new Date(reservationDate);

    date.setDate(date.getDate() + Number(duration));

    return formatDate(date);
  };

  // =========================================
  // SEARCH BOOKINGS
  // =========================================

  const filteredBookings = useMemo(() => {
    const searchValue = searchTerm.trim().toLowerCase();

    if (!searchValue) return bookings;

    return bookings.filter((booking) => {
      const hotel = booking.hotel_detail || booking.hotel;

      const hotelName = hotel?.name || t("ui.hotelReservation");
      const bookingId = String(booking.id || "");
      const status = booking.status || "";

      return (
        hotelName.toLowerCase().includes(searchValue) ||
        bookingId.toLowerCase().includes(searchValue) ||
        status.toLowerCase().includes(searchValue)
      );
    });
  }, [bookings, searchTerm]);

  // =========================================
  // PAGINATION
  // =========================================

  const totalPages = Math.ceil(filteredBookings.length / bookingsPerPage);

  const safeCurrentPage = Math.min(currentPage, Math.max(totalPages, 1));

  const startIndex = (safeCurrentPage - 1) * bookingsPerPage;

  const currentBookings = filteredBookings.slice(
    startIndex,
    startIndex + bookingsPerPage,
  );

  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm]);

  // =========================================
  // LOADING
  // =========================================

  if (loading) {
    return (
      <div className="my-bookings-loading">
        <div className="spinner-border text-danger"></div>
        <p>{t("ui.loadingBookings")}</p>
      </div>
    );
  }

  // =========================================
  // MAIN COMPONENT
  // =========================================

  return (
    <div className="my-bookings-page">
      <div className="my-bookings-container">
        {/* PAGE HEADER */}

        <div className="booking-page-header">
          <div>
            <span className="booking-subtitle">
              {t("ui.yourTravelHistory")}
            </span>

            <h2>{t("ui.myBookings")}</h2>

            <p>{t("ui.manageReservations")}</p>
          </div>

          <Link to="/hotels" className="booking-explore-btn">
            <i className="bi bi-plus-lg"></i>
            {t("ui.bookHotel")}
          </Link>
        </div>

        {/* SUMMARY + SEARCH + PAGINATION */}

        <div className="booking-toolbar">
          {/* TOTAL RESERVATIONS */}

          <div className="booking-summary">
            <div className="booking-summary-icon">
              <i className="bi bi-journal-check"></i>
            </div>

            <div className="booking-summary-content">
              <span>{t("ui.totalReservations")}</span>
              <h3>{bookings.length}</h3>
            </div>
          </div>

          {/* SEARCH AND PAGINATION */}

          <div className="booking-toolbar-actions">
            {/* SEARCH */}

            <div className="booking-search">
              <i className="bi bi-search"></i>

              <input
                type="text"
                placeholder={t("ui.searchBookingsPlaceholder")}
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />

              {searchTerm && (
                <button
                  type="button"
                  className="booking-search-clear"
                  onClick={() => setSearchTerm("")}
                  aria-label={t("ui.clearSearch")}
                >
                  <i className="bi bi-x-lg"></i>
                </button>
              )}
            </div>

            {/* PAGINATION */}

            <div className="booking-pagination">
              <button
                type="button"
                disabled={safeCurrentPage === 1}
                onClick={() => setCurrentPage((prev) => Math.max(prev - 1, 1))}
                aria-label={t("ui.previousPage")}
              >
                <i className="bi bi-chevron-left"></i>
              </button>

              <span>
                {totalPages === 0 ? 0 : safeCurrentPage} / {totalPages}
              </span>

              <button
                type="button"
                disabled={totalPages === 0 || safeCurrentPage >= totalPages}
                onClick={() =>
                  setCurrentPage((prev) => Math.min(prev + 1, totalPages))
                }
                aria-label={t("ui.nextPage")}
              >
                <i className="bi bi-chevron-right"></i>
              </button>
            </div>
          </div>
        </div>

        {/* BOOKING LIST */}

        {currentBookings.length > 0 ? (
          <div className="booking-list">
            {currentBookings.map((booking) => {
              const hotel = booking.hotel_detail || booking.hotel;

              const hotelName = hotel?.name || "Hotel Reservation";

              const status = booking.status || "CONFIRMED";

              const roomTypes = booking.booking_details || [];

              const isCancelled = status.toUpperCase() === "CANCELLED";

              return (
                <div className="booking-card" key={booking.id}>
                  {/* CARD HEADER */}

                  <div className="booking-card-header">
                    <div className="booking-hotel-heading">
                      <div className="booking-hotel-icon">
                        <i className="bi bi-building"></i>
                      </div>

                      <div>
                        <span className="booking-id">
                          {t("ui.bookingNumber")} {booking.id}
                        </span>

                        <h5>{hotelName}</h5>
                      </div>
                    </div>

                    <span
                      className={`booking-status status-${status.toLowerCase()}`}
                    >
                      <span className="status-dot"></span>
                      {status}
                    </span>
                  </div>

                  {/* BOOKING INFORMATION + ROOM DETAILS */}

                  <div className="booking-card-body">
                    <div className="booking-info">
                      <i className="bi bi-calendar-check"></i>
                      <div>
                        <small>{t("ui.checkIn")}</small>
                        <p>{formatDate(booking.reservation_date)}</p>
                      </div>
                    </div>

                    <div className="booking-info">
                      <i className="bi bi-calendar2-check"></i>
                      <div>
                        <small>{t("ui.checkOut")}</small>
                        <p>
                          {getCheckOutDate(
                            booking.reservation_date,
                            booking.duration,
                          )}
                        </p>
                      </div>
                    </div>

                    <div className="booking-info">
                      <i className="bi bi-moon-stars"></i>
                      <div>
                        <small>Duration</small>
                        <p>{booking.duration || 0} Nights</p>
                      </div>
                    </div>

                    <div className="booking-info">
                      <i className="bi bi-door-open"></i>
                      <div>
                        <small>{t("ui.totalRooms")}</small>
                        <p>
                          {booking.rooms || 0} {t("ui.rooms")}
                        </p>
                      </div>
                    </div>

                    {/* ROOM DETAILS - RIGHT OF TOTAL ROOMS */}

                    {roomTypes.length > 0 && (
                      <div className="booking-room-section">
                        <div className="booking-room-heading">
                          <i className="bi bi-house-door"></i>
                          {t("ui.roomDetails")}
                        </div>

                        <div className="booking-room-list">
                          {roomTypes.map((detail, index) => (
                            <div
                              className="booking-room-item"
                              key={detail.id || index}
                            >
                              <i className="bi bi-check-circle"></i>

                              <span>
                                {detail.hotel_available_room?.room_type_name ||
                                  "N/A"}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* CARD FOOTER */}

                  <div className="booking-card-footer">
                    <div className="booking-price-section">
                      <span>{t("ui.totalAmount")}</span>

                      <h4>{formatPrice(booking.total)}</h4>
                    </div>

                    {!isCancelled && (
                      <button
                        type="button"
                        className="booking-cancel-btn"
                        onClick={() => handleCancelBooking(booking.id)}
                      >
                        <i className="bi bi-x-circle"></i>
                        {t("ui.cancelBooking")}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          /* EMPTY BOOKINGS */

          <div className="empty-bookings">
            <div className="empty-bookings-icon">
              <i className="bi bi-calendar-x"></i>
            </div>

            <h4>
              {searchTerm ? t("ui.noBookingsFound") : t("ui.noBookingsYet")}
            </h4>

            <p>
              {searchTerm
                ? t("ui.noBookingsMatch")
                : t("ui.noBookingsYetMessage")}
            </p>

            {!searchTerm && (
              <Link to="/hotels" className="booking-explore-btn">
                <i className="bi bi-search"></i>
                {t("ui.exploreHotels")}
              </Link>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default MyBookings;
