import { useEffect } from "react";
import { Link } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { loadAdminData } from "../reducers/AdminSlice";
import {
  selectAdminDestinations,
  selectAdminCategories,
  selectAdminSeasons,
  selectAdminLoading,
  selectAdminError,
  selectAdminUsers,
} from "../selectors/AdminSelector";

export default function AdminDashboard() {
  const dispatch = useDispatch();
  const destinations = useSelector(selectAdminDestinations);
  const categories = useSelector(selectAdminCategories);
  const seasons = useSelector(selectAdminSeasons);
  const users = useSelector(selectAdminUsers);
  const loading = useSelector(selectAdminLoading);
  const error = useSelector(selectAdminError);
  useEffect(() => {
    dispatch(loadAdminData());
  }, [dispatch]);
  const recent = [...destinations].slice(-5).reverse();
  return (
    <section className="content-wrap">
      <div className="welcome-panel mb-4">
        <div>
          <div className="eyebrow text-white-50">OVERVIEW</div>
          <h2 className="fw-bold mt-2 mb-2">Welcome to TOTrip Admin</h2>
          <p className="mb-0 text-white-50">
            Manage travel content and keep your destination catalogue up to
            date.
          </p>
        </div>
        <div className="d-flex flex-wrap gap-2">
          <Link className="btn btn-light px-3" to="/admin/destinations">
            <i className="fa-solid fa-location-dot me-2" />
            Destinations
          </Link>
          <Link className="btn btn-outline-light px-3" to="/admin/categories">
            <i className="fa-solid fa-tags me-2" />
            Categories
          </Link>
          <Link className="btn btn-outline-light px-3" to="/admin/events">
            <i className="fa-solid fa-calendar-days me-2" />
            Events
          </Link>
          <Link
            className="btn btn-outline-light px-3"
            to="/admin/transportation"
          >
            <i className="fa-solid fa-train me-2" />
            Transportation
          </Link>
        </div>
      </div>
      {error && <div className="alert alert-danger">{error}</div>}
      {loading ? (
        <div className="text-center py-5">
          <div className="spinner-border text-primary" />
        </div>
      ) : (
        <>
          <div className="row g-3 mb-4">
            <div className="col-12 col-md-6 col-xl-3">
              <Stat
                icon="fa-solid fa-location-dot"
                label="Destinations"
                value={destinations.length}
                tone="purple"
              />
            </div>
            <div className="col-12 col-md-6 col-xl-3">
              <Stat
                icon="fa-solid fa-tags"
                label="Categories"
                value={categories.length}
                tone="green"
              />
            </div>
            <div className="col-12 col-md-6 col-xl-3">
              <Stat
                icon="fa-solid fa-sun"
                label="Seasons"
                value={seasons.length}
                tone="orange"
              />
            </div>
            <div className="col-12 col-md-6 col-xl-3">
              <Stat
                icon="fa-solid fa-users"
                label="Registered users"
                value={users.length}
                tone="purple"
              />
            </div>
          </div>
          <div className="section-card">
            <div className="section-head">
              <div>
                <h2 className="h5 fw-bold mb-1">Recent destinations</h2>
                <p className="small text-secondary mb-0">
                  Latest destinations returned by the API.
                </p>
              </div>
              <Link
                to="/admin/destinations"
                className="btn btn-sm btn-outline-primary"
              >
                View all
              </Link>
            </div>
            <div className="table-responsive">
              <table className="table admin-table mb-0">
                <thead>
                  <tr>
                    <th>DESTINATION</th>
                    <th>LOCATION</th>
                    <th>VISIT HOURS</th>
                    <th className="text-end">ACTION</th>
                  </tr>
                </thead>
                <tbody>
                  {recent.length ? (
                    recent.map((d) => (
                      <tr key={d.id}>
                        <td>
                          <strong className="destination-name">{d.name}</strong>
                          <div className="small text-secondary">#{d.id}</div>
                        </td>
                        <td>
                          {d.location?.city || "—"},{" "}
                          {d.location?.region?.name || ""}
                        </td>
                        <td>
                          {(d.opening_time || "").slice(0, 5)} –{" "}
                          {(d.closing_time || "").slice(0, 5)}
                        </td>
                        <td className="text-end">
                          <Link
                            className="btn btn-sm btn-light"
                            to={`/admin/destinations/${d.id}/edit`}
                          >
                            <i className="fa-solid fa-pen" />
                          </Link>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td
                        colSpan="4"
                        className="text-center py-4 text-secondary"
                      >
                        No destinations yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </section>
  );
}
function Stat({ icon, label, value, tone }) {
  return (
    <div className="stat-card">
      <div className={`stat-icon ${tone}`}>
        <i className={icon} />
      </div>
      <div>
        <div className="stat-label">{label}</div>
        <div className="stat-value">{value}</div>
      </div>
    </div>
  );
}
