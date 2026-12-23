
import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  getAdminBookings,
  updateAdminBookingStatus,
} from "../api/adminAPI";
import AdminPagination from "./AdminPagination";

const statusOptions = [
  "PENDING",
  "CONFIRMED",
  "CANCELLED",
  "COMPLETED",
];

const statusClass = {
  PENDING: "bg-warning-subtle text-warning-emphasis",
  CONFIRMED: "bg-success-subtle text-success-emphasis",
  CANCELLED: "bg-danger-subtle text-danger-emphasis",
  COMPLETED: "bg-primary-subtle text-primary-emphasis",
};

export default function AdminBookings() {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("ALL");
  const [updating, setUpdating] = useState(null);
  const [page, setPage] = useState(1);
  const pageSize = 10;

  const loadBookings = async () => {
    setLoading(true);
    setError("");

    try {
      const data = await getAdminBookings();
      setBookings(data);
    } catch (err) {
      setError(
        err.response?.data?.detail ||
        "Unable to load bookings."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadBookings();
  }, []);

  const filtered = useMemo(() => {
    return bookings.filter((booking) => {
      const matchesStatus =
        filter === "ALL" || booking.status === filter;

      const matchesSearch =
        `${booking.id} ${booking.user?.username || ""} ${booking.user?.email || ""} ${booking.hotel?.name || ""}`
          .toLowerCase()
          .includes(search.toLowerCase());

      return matchesStatus && matchesSearch;
    });
  }, [bookings, filter, search]);
  const pageItems = filtered.slice((page - 1) * pageSize, page * pageSize);

  const handleStatusChange = async (booking, newStatus) => {
    if (booking.status === newStatus) return;

    if (
      newStatus === "CANCELLED" &&
      !window.confirm(
        `Cancel booking #${booking.id}?`
      )
    ) {
      return;
    }

    setUpdating(booking.id);
    setError("");

    try {
      const updated = await updateAdminBookingStatus(
        booking.id,
        newStatus
      );

      setBookings((prev) =>
        prev.map((item) =>
          item.id === updated.id ? updated : item
        )
      );
    } catch (err) {
      setError(
        err.response?.data?.detail ||
        err.response?.data?.status?.[0] ||
        "Unable to update booking status."
      );
    } finally {
      setUpdating(null);
    }
  };

  const counts = useMemo(() => {
    return {
      total: bookings.length,
      pending: bookings.filter(
        (item) => item.status === "PENDING"
      ).length,
      confirmed: bookings.filter(
        (item) => item.status === "CONFIRMED"
      ).length,
      completed: bookings.filter(
        (item) => item.status === "COMPLETED"
      ).length,
    };
  }, [bookings]);

  return (
    <section className="content-wrap">
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-4">
        <div>
          <div className="eyebrow">
            BOOKING MANAGEMENT
          </div>

          <h2 className="h3 fw-bold mb-1">
            Hotel bookings
          </h2>

          <p className="text-secondary mb-0">
            Review reservations and control their status.
          </p>
        </div>

        <button
          className="btn btn-light"
          onClick={loadBookings}
          disabled={loading}
        >
          <i className="fa-solid fa-rotate me-2" />
          Refresh
        </button>
      </div>

      {/* SUMMARY */}

      <div className="row g-3 mb-4">
        {[
          {
            label: "Total bookings",
            value: counts.total,
            icon: "fa-calendar-check",
            color: "purple",
          },
          {
            label: "Pending",
            value: counts.pending,
            icon: "fa-clock",
            color: "orange",
          },
          {
            label: "Confirmed",
            value: counts.confirmed,
            icon: "fa-circle-check",
            color: "green",
          },
          {
            label: "Completed",
            value: counts.completed,
            icon: "fa-flag-checkered",
            color: "purple",
          },
        ].map((item) => (
          <div className="col-6 col-xl-3" key={item.label}>
            <div className="stat-card">
              <div className={`stat-icon ${item.color}`}>
                <i className={`fa-solid ${item.icon}`} />
              </div>

              <div>
                <div className="stat-label">
                  {item.label}
                </div>

                <div className="stat-value">
                  {item.value}
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {error && (
        <div className="alert alert-danger">
          {error}
        </div>
      )}

      {/* FILTERS */}

      <div className="section-card mb-3">
        <div className="p-3">
          <div className="row g-2">
            <div className="col-md-8">
              <input
                className="form-control"
                placeholder="Search booking ID, customer or hotel..."
                value={search}
                onChange={(e) =>
                  setSearch(e.target.value)
                }
              />
            </div>

            <div className="col-md-4">
              <select
                className="form-select"
                value={filter}
                onChange={(e) =>
                  setFilter(e.target.value)
                }
              >
                <option value="ALL">All statuses</option>

                {statusOptions.map((status) => (
                  <option key={status} value={status}>
                    {status}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>
      </div>

      {/* BOOKINGS */}

      <div className="section-card">
        <div className="table-responsive">
          <table className="table align-middle mb-0">
            <thead>
              <tr>
                <th>Booking</th>
                <th>Customer</th>
                <th>Hotel</th>
                <th>Stay</th>
                <th>Rooms</th>
                <th>Total</th>
                <th>Status</th>
                <th>Update status</th>
              </tr>
            </thead>

            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="8" className="text-center py-5">
                    Loading bookings...
                  </td>
                </tr>
              ) : filtered.length ? (
                pageItems.map((booking) => (
                  <tr key={booking.id}>
                    <td>
                      <strong>#{booking.id}</strong>
                    </td>

                    <td>
                      <div className="fw-semibold">
                        {booking.user?.username || "Unknown"}
                      </div>

                      <small className="text-secondary">
                        {booking.user?.email || ""}
                      </small>
                    </td>

                    <td>
                      <div className="fw-semibold">
                        {booking.hotel?.name || "Unknown hotel"}
                      </div>

                      <small className="text-secondary">
                        {booking.hotel?.location?.city || ""}
                      </small>
                    </td>

                    <td>
                      <div>
                        {booking.reservation_date}
                      </div>

                      <small className="text-secondary">
                        {booking.duration} day(s)
                      </small>
                    </td>

                    <td>{booking.rooms}</td>

                    <td className="fw-semibold">
                      {Number(booking.total).toLocaleString()}
                    </td>

                    <td>
                      <span
                        className={`badge rounded-pill px-3 py-2 ${
                          statusClass[booking.status] ||
                          "bg-secondary-subtle text-secondary"
                        }`}
                      >
                        {booking.status || "UNKNOWN"}
                      </span>
                    </td>

                    <td>
                      <select
                        className="form-select form-select-sm"
                        value={booking.status || "PENDING"}
                        disabled={
                          updating === booking.id ||
                          booking.status === "CANCELLED"
                        }
                        onChange={(e) =>
                          handleStatusChange(
                            booking,
                            e.target.value
                          )
                        }
                      >
                        {statusOptions.map((status) => (
                          <option
                            key={status}
                            value={status}
                          >
                            {status}
                          </option>
                        ))}
                      </select>

                      {updating === booking.id && (
                        <small className="text-secondary">
                          Updating...
                        </small>
                      )}
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td
                    colSpan="8"
                    className="text-center py-5 text-secondary"
                  >
                    No bookings found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <AdminPagination page={page} pageSize={pageSize} total={filtered.length} onPageChange={setPage} />
      </div>

      <div className="small text-secondary mt-3">
        Cancelled bookings are locked and cannot be reactivated
        through this interface.
      </div>
    </section>
  );
}
