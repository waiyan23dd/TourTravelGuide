
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import {
  loadAdminData,
} from "../reducers/AdminSlice";
import {
  selectAdminRegions,
  selectAdminLoading,
} from "../selectors/AdminSelector";
import { deleteAdminRegion } from "../api/adminAPI";
import AdminPagination from "./AdminPagination";

export default function AdminRegions() {
  const dispatch = useDispatch();

  const regions = useSelector(selectAdminRegions);
  const loading = useSelector(selectAdminLoading);

  const [pending, setPending] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState("");
  const [page, setPage] = useState(1);
  const pageSize = 10;
  const pageItems = regions.slice((page - 1) * pageSize, page * pageSize);

  useEffect(() => {
    dispatch(loadAdminData());
  }, [dispatch]);

  const handleDelete = async () => {
    if (!pending) return;

    setDeleting(true);
    setError("");

    try {
      await deleteAdminRegion(pending.id);
      await dispatch(loadAdminData()).unwrap();
      setPending(null);
    } catch (err) {
      setError(
        err.response?.data?.detail ||
        "Unable to delete region."
      );
    } finally {
      setDeleting(false);
    }
  };

  return (
    <section className="content-wrap">
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-4">
        <div>
          <div className="eyebrow">
            LOCATION MANAGEMENT
          </div>

          <h2 className="h3 fw-bold mb-1">
            Regions
          </h2>

          <p className="text-secondary mb-0">
            Manage regions and prefectures.
          </p>
        </div>

        <Link
          to="/admin/regions/new"
          className="btn btn-primary"
        >
          <i className="fa-solid fa-plus me-2" />
          Add region
        </Link>
      </div>

      {error && (
        <div className="alert alert-danger">{error}</div>
      )}

      <div className="section-card">
        <div className="table-responsive">
          <table className="table align-middle mb-0">
            <thead>
              <tr>
                <th>Region name</th>
                <th>Locations</th>
                <th className="text-end">Actions</th>
              </tr>
            </thead>

            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="3" className="text-center py-5">
                    Loading regions...
                  </td>
                </tr>
              ) : regions.length ? (
                pageItems.map((region) => (
                  <tr key={region.id}>
                    <td className="fw-semibold">
                      {region.name}
                    </td>

                    <td>
                      {region.locations_count ?? "—"}
                    </td>

                    <td className="text-end">
                      <Link
                        to={`/admin/regions/${region.id}/edit`}
                        className="btn btn-sm btn-light me-2"
                      >
                        <i className="fa-solid fa-pen" />
                      </Link>

                      <button
                        className="btn btn-sm btn-light-danger"
                        onClick={() => setPending(region)}
                      >
                        <i className="fa-solid fa-trash" />
                      </button>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td
                    colSpan="3"
                    className="text-center py-5 text-secondary"
                  >
                    No regions found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
              <AdminPagination page={page} pageSize={pageSize} total={regions.length} onPageChange={setPage} />

      {pending && (
        <div className="admin-modal-backdrop">
          <div className="admin-confirm-modal">
            <h3 className="h5 fw-bold">
              Delete region?
            </h3>

            <p className="text-secondary">
              Are you sure you want to delete {pending.name}?
              Your Location model uses CASCADE, so associated
              locations, hotels and destinations may also be deleted.
            </p>

            <div className="d-flex gap-2 justify-content-end">
              <button
                className="btn btn-light"
                disabled={deleting}
                onClick={() => setPending(null)}
              >
                Cancel
              </button>

              <button
                className="btn btn-danger"
                disabled={deleting}
                onClick={handleDelete}
              >
                {deleting ? "Deleting..." : "Delete"}
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
