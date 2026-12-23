import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { loadAdminData, removeAdminLocation } from "../reducers/AdminSlice";
import {
  selectAdminLocations,
  selectAdminLoading,
  selectAdminError,
} from "../selectors/AdminSelector";
import AdminPagination from "./AdminPagination";

export default function AdminLocations() {
  const dispatch = useDispatch();
  const locations = useSelector(selectAdminLocations);
  const loading = useSelector(selectAdminLoading);
  const error = useSelector(selectAdminError);
  const [pending, setPending] = useState(null);
  const [page, setPage] = useState(1);
  const pageSize = 10;
  const pageItems = locations.slice((page - 1) * pageSize, page * pageSize);

  useEffect(() => {
    if (!locations.length) dispatch(loadAdminData());
  }, [dispatch, locations.length]);

  const handleDelete = async () => {
    if (!pending) return;

    const result = await dispatch(removeAdminLocation(pending.id));

    if (removeAdminLocation.fulfilled.match(result)) {
      setPending(null);
    }
  };

  return (
    <section className="content-wrap">
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-4">
        <div>
          <div className="eyebrow">LOCATION MANAGEMENT</div>
          <h2 className="h3 fw-bold mb-1">Locations</h2>
          <p className="text-secondary mb-0">
            Manage cities, streets, postal codes and regions.
          </p>
        </div>

        <Link to="/admin/locations/new" className="btn btn-primary">
          <i className="fa-solid fa-plus me-2" />
          Add location
        </Link>
      </div>

      {error && <div className="alert alert-danger">{error}</div>}

      <div className="section-card">
        <div className="table-responsive">
          <table className="table align-middle mb-0">
            <thead>
              <tr>
                <th>Street</th>
                <th>City</th>
                <th>Postal code</th>
                <th>Region</th>
                <th className="text-end">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="5" className="text-center py-5">
                    Loading locations...
                  </td>
                </tr>
              ) : locations.length ? (
                pageItems.map((location) => (
                  <tr key={location.id}>
                    <td className="fw-semibold">{location.street}</td>
                    <td>{location.city}</td>
                    <td>{location.postal_code}</td>
                    <td>{location.region?.name || "—"}</td>
                    <td className="text-end">
                      <Link
                        to={`/admin/locations/${location.id}/edit`}
                        className="btn btn-sm btn-light me-2"
                      >
                        <i className="fa-solid fa-pen" />
                      </Link>
                      <button
                        className="btn btn-sm btn-light-danger"
                        onClick={() => setPending(location)}
                      >
                        <i className="fa-solid fa-trash" />
                      </button>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="5" className="text-center py-5 text-secondary">
                    No locations found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
              <AdminPagination page={page} pageSize={pageSize} total={locations.length} onPageChange={setPage} />

      {pending && (
        <div className="admin-modal-backdrop">
          <div className="admin-confirm-modal">
            <h3 className="h5 fw-bold">Delete location?</h3>
            <p className="text-secondary">
              Delete {pending.street}, {pending.city}? This may also delete
              associated hotels and destinations because your Django models use
              CASCADE.
            </p>
            <div className="d-flex gap-2 justify-content-end">
              <button
                className="btn btn-light"
                onClick={() => setPending(null)}
              >
                Cancel
              </button>
              <button className="btn btn-danger" onClick={handleDelete}>
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
