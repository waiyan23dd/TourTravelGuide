import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { loadAdminData, removeAdminDestination } from "../reducers/AdminSlice";
import {
  selectAdminDestinations,
  selectAdminLoading,
  selectAdminError,
} from "../selectors/AdminSelector";
import AdminPagination from "./AdminPagination";

export default function AdminDestinations() {
  const dispatch = useDispatch();
  const destinations = useSelector(selectAdminDestinations);
  const loading = useSelector(selectAdminLoading);
  const error = useSelector(selectAdminError);
  const deleting = useSelector((s) => s.admin.deleting);
  const [search, setSearch] = useState("");
  const [pending, setPending] = useState(null);
  const [page, setPage] = useState(1);
  const pageSize = 9;
  useEffect(() => {
    if (!destinations.length) dispatch(loadAdminData());
  }, [dispatch, destinations.length]);
  const filtered = useMemo(
    () =>
      destinations.filter((d) =>
        `${d.name} ${d.description || ""} ${d.location?.city || ""} ${d.location?.region?.name || ""} ${(d.categories || []).map((c) => c.name).join(" ")}`
          .toLowerCase()
          .includes(search.toLowerCase()),
      ),
    [destinations, search],
  );
  const pageItems = filtered.slice((page - 1) * pageSize, page * pageSize);
  const confirmDelete = async () => {
    if (!pending) return;
    const result = await dispatch(removeAdminDestination(pending.id));
    if (removeAdminDestination.fulfilled.match(result)) setPending(null);
  };
  return (
    <section className="content-wrap">
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-4">
        <div>
          <div className="eyebrow">CONTENT MANAGEMENT</div>
          <h2 className="h3 fw-bold mb-1">Destinations</h2>
          <p className="text-secondary mb-0">
            Create, update and remove destinations from the TOTrip catalogue.
          </p>
        </div>
        <Link to="/admin/destinations/new" className="btn btn-primary px-3">
          <i className="fa-solid fa-plus me-2" />
          Add destination
        </Link>
      </div>
      {error && <div className="alert alert-danger">{error}</div>}
      <div className="section-card">
        <div className="toolbar">
          <div className="input-group search-box">
            <span className="input-group-text bg-white">
              <i className="fa-solid fa-magnifying-glass" />
            </span>
            <input
              className="form-control"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search destinations, locations, categories..."
            />
          </div>
          <span className="small text-secondary">
            {filtered.length} result(s)
          </span>
        </div>
        {loading ? (
          <div className="text-center py-5">
            <div className="spinner-border text-primary" />
          </div>
        ) : (
          <div className="row g-3 p-3">
            {pageItems.map((d) => {
              const image = d.images?.[0]?.image;
              return (
                <div className="col-12 col-md-6 col-xl-4" key={d.id}>
                  <article className="destination-card">
                    <div className="destination-card-media">
                      {image ? (
                        <img
                          src={
                            image.startsWith("http")
                              ? image
                              : `${import.meta.env.VITE_MEDIA_URL || "http://127.0.0.1:8000"}${image}`
                          }
                          alt={d.name}
                        />
                      ) : (
                        <div className="h-100 d-flex align-items-center justify-content-center text-secondary">
                          <i className="fa-solid fa-image fs-1" />
                        </div>
                      )}
                      <span className="location-badge">
                        <i className="fa-solid fa-location-dot" />
                        {d.location?.city || "Location not set"}
                        {d.location?.region?.name
                          ? `, ${d.location.region.name}`
                          : ""}
                      </span>
                    </div>
                    <div className="destination-card-body">
                      <div className="destination-card-header">
                        <h3 className="destination-card-title">{d.name}</h3>
                        <div className="destination-card-categories">
                          {(d.categories || []).map((c) => (
                            <span className="category-pill" key={c.id}>
                              {c.name}
                            </span>
                          ))}
                        </div>
                      </div>
                      <p className="destination-card-desc">
                        {d.description || "No description provided."}
                      </p>
                      <div className="destination-card-hours">
                        <i className="fa-solid fa-clock" />
                        {(d.opening_time || "").slice(0, 5)} –{" "}
                        {(d.closing_time || "").slice(0, 5)}
                      </div>
                      <div className="destination-card-actions">
                        <Link
                          className="btn btn-sm btn-light flex-fill"
                          to={`/admin/destinations/${d.id}/edit`}
                        >
                          <i className="fa-solid fa-pen me-1" />
                          Edit
                        </Link>
                        <button
                          className="btn btn-sm btn-light-danger flex-fill"
                          onClick={() => setPending(d)}
                        >
                          <i className="fa-solid fa-trash me-1" />
                          Delete
                        </button>
                      </div>
                    </div>
                  </article>
                </div>
              );
            })}
            {!filtered.length && (
              <div className="col-12 text-center py-5 text-secondary">
                No destinations found.
              </div>
            )}
          </div>
        )}
      </div>
              <AdminPagination page={page} pageSize={pageSize} total={filtered.length} onPageChange={setPage} />
      {pending && (
        <div className="admin-modal-backdrop" role="presentation">
          <div className="admin-confirm-modal" role="dialog" aria-modal="true">
            <div className="delete-icon">
              <i className="fa-solid fa-trash" />
            </div>
            <h3 className="h5 fw-bold text-center">Delete destination?</h3>
            <p className="text-secondary text-center">
              Are you sure you want to delete “{pending.name}”? This cannot be
              undone.
            </p>
            <div className="d-flex gap-2 justify-content-center mt-4">
              <button
                className="btn btn-light px-4"
                onClick={() => setPending(null)}
                disabled={deleting}
              >
                Cancel
              </button>
              <button
                className="btn btn-danger px-4"
                onClick={confirmDelete}
                disabled={deleting}
              >
                {deleting ? "Deleting…" : "Delete"}
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
