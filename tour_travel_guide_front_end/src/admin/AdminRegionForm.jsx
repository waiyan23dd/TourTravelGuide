
import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { loadAdminData } from "../reducers/AdminSlice";
import { selectAdminRegions } from "../selectors/AdminSelector";
import {
  createAdminRegion,
  updateAdminRegion,
} from "../api/adminAPI";

export default function AdminRegionForm() {
  const { id } = useParams();
  const editing = Boolean(id);

  const dispatch = useDispatch();
  const navigate = useNavigate();

  const regions = useSelector(selectAdminRegions);

  const [name, setName] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const item = regions.find(
    (region) => String(region.id) === String(id)
  );

  useEffect(() => {
    if (!regions.length) {
      dispatch(loadAdminData());
    }
  }, [dispatch, regions.length]);

  useEffect(() => {
    if (item) {
      setName(item.name || "");
    }
  }, [item]);

  const submit = async (e) => {
    e.preventDefault();
    setError("");

    if (!name.trim()) {
      setError("Please enter a region name.");
      return;
    }

    setSaving(true);

    try {
      const payload = {
        name: name.trim(),
      };

      if (editing) {
        await updateAdminRegion(id, payload);
      } else {
        await createAdminRegion(payload);
      }

      await dispatch(loadAdminData()).unwrap();
      navigate("/admin/regions");
    } catch (err) {
      setError(
        err.response?.data?.name?.[0] ||
        err.response?.data?.detail ||
        "Unable to save region."
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="content-wrap">
      <div className="mb-4">
        <Link
          to="/admin/regions"
          className="text-decoration-none small"
        >
          <i className="fa-solid fa-arrow-left me-1" />
          Back to regions
        </Link>

        <div className="eyebrow mt-3">
          REGION MANAGEMENT
        </div>

        <h2 className="h3 fw-bold mb-1">
          {editing ? "Edit region" : "Add region"}
        </h2>

        <p className="text-secondary mb-0">
          Manage the regions used by your location records.
        </p>
      </div>

      {error && (
        <div className="alert alert-danger">{error}</div>
      )}

      <form onSubmit={submit} className="form-layout">
        <div className="section-card">
          <div className="section-head">
            <div>
              <h3 className="h5 fw-bold mb-1">
                Region information
              </h3>
              <p className="small text-secondary mb-0">
                Enter the region name.
              </p>
            </div>
          </div>

          <div className="p-4 pt-2">
            <label className="form-label">
              Region name *
            </label>

            <input
              className="form-control"
              required
              maxLength="100"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Okayama Prefecture"
            />
          </div>
        </div>

        <div className="form-actions">
          <Link
            to="/admin/regions"
            className="btn btn-light px-4"
          >
            Cancel
          </Link>

          <button
            type="submit"
            className="btn btn-primary px-4"
            disabled={saving}
          >
            {saving ? "Saving..." : "Save region"}
          </button>
        </div>
      </form>
    </section>
  );
}
