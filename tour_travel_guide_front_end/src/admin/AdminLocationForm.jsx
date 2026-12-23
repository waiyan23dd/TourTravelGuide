
import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import {
  loadAdminData,
  saveAdminLocation,
} from "../reducers/AdminSlice";
import {
  selectAdminLocations,
  selectAdminRegions,
  selectAdminSaving,
} from "../selectors/AdminSelector";

const empty = {
  street: "",
  city: "",
  postal_code: "",
  region: "",
};

export default function AdminLocationForm() {
  const { id } = useParams();
  const editing = Boolean(id);

  const dispatch = useDispatch();
  const navigate = useNavigate();

  const locations = useSelector(selectAdminLocations);
  const regions = useSelector(selectAdminRegions);
  const saving = useSelector(selectAdminSaving);

  const [form, setForm] = useState(empty);
  const [error, setError] = useState("");

  const item = locations.find(
    (location) => String(location.id) === String(id),
  );

  useEffect(() => {
    if (!locations.length || !regions.length) {
      dispatch(loadAdminData());
    }
  }, [dispatch, locations.length, regions.length]);

  useEffect(() => {
    if (item) {
      setForm({
        street: item.street || "",
        city: item.city || "",
        postal_code: item.postal_code || "",
        region: String(item.region?.id || ""),
      });
    }
  }, [item]);

  const set = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const submit = async (e) => {
    e.preventDefault();
    setError("");

    if (!form.region) {
      setError("Please select a region.");
      return;
    }

    const payload = {
      street: form.street.trim(),
      city: form.city.trim(),
      postal_code: form.postal_code.trim(),
      region: Number(form.region),
    };

    const result = await dispatch(
      saveAdminLocation({ id, payload }),
    );

    if (saveAdminLocation.fulfilled.match(result)) {
      navigate("/admin/locations");
    } else {
      setError(
        typeof result.payload === "string"
          ? result.payload
          : "Unable to save location. Check the entered fields.",
      );
    }
  };

  return (
    <section className="content-wrap">
      <div className="mb-4">
        <Link
          to="/admin/locations"
          className="text-decoration-none small"
        >
          <i className="fa-solid fa-arrow-left me-1" />
          Back to locations
        </Link>

        <div className="eyebrow mt-3">LOCATION MANAGEMENT</div>
        <h2 className="h3 fw-bold mb-1">
          {editing ? "Edit location" : "Add location"}
        </h2>
        <p className="text-secondary mb-0">
          Add a location that can be assigned to destinations and hotels.
        </p>
      </div>

      {error && <div className="alert alert-danger">{error}</div>}

      <form onSubmit={submit} className="form-layout">
        <div className="section-card">
          <div className="section-head">
            <div>
              <h3 className="h5 fw-bold mb-1">Location information</h3>
              <p className="small text-secondary mb-0">
                Enter the address details.
              </p>
            </div>
          </div>

          <div className="p-4 pt-2">
            <label className="form-label">Street *</label>
            <input
              className="form-control mb-3"
              required
              maxLength="255"
              value={form.street}
              onChange={(e) => set("street", e.target.value)}
              placeholder="Street address"
            />

            <div className="row g-3">
              <div className="col-md-6">
                <label className="form-label">City *</label>
                <input
                  className="form-control"
                  required
                  maxLength="100"
                  value={form.city}
                  onChange={(e) => set("city", e.target.value)}
                  placeholder="City"
                />
              </div>

              <div className="col-md-6">
                <label className="form-label">Postal code *</label>
                <input
                  className="form-control"
                  required
                  maxLength="20"
                  value={form.postal_code}
                  onChange={(e) => set("postal_code", e.target.value)}
                  placeholder="Postal code"
                />
              </div>
            </div>

            <label className="form-label mt-3">Region *</label>
            <select
              className="form-select"
              required
              value={form.region}
              onChange={(e) => set("region", e.target.value)}
            >
              <option value="">Choose region</option>
              {regions.map((region) => (
                <option key={region.id} value={region.id}>
                  {region.name}
                </option>
              ))}
            </select>

            {!regions.length && (
              <div className="form-text text-warning mt-2">
                No regions found. Create a region before adding a location.
              </div>
            )}
          </div>
        </div>

        <div className="form-actions">
          <Link to="/admin/locations" className="btn btn-light px-4">
            Cancel
          </Link>

          <button
            type="submit"
            className="btn btn-primary px-4"
            disabled={saving || !regions.length}
          >
            {saving ? "Saving..." : "Save location"}
          </button>
        </div>
      </form>
    </section>
  );
}
