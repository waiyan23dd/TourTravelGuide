import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { loadAdminData, saveAdminDestination } from "../reducers/AdminSlice";
import {
  selectAdminDestinations,
  selectAdminCategories,
  selectAdminSeasons,
  selectAdminLocations,
  selectAdminSaving,
  selectAdminError,
} from "../selectors/AdminSelector";
import { deleteDestinationImage } from "../api/adminAPI";
const empty = {
  name: "",
  description: "",
  location: "",
  opening_time: "09:00",
  closing_time: "17:00",
  working_days:
    "Monday, Tuesday, Wednesday, Thursday, Friday, Saturday, Sunday",
  categories: [],
  seasons: [],
  url: "",
  latitude: "",
  longitude: "",
  visit_duration: "",
};
export default function AdminDestinationForm() {
  const removeExistingImage = async (image) => {
    if (!window.confirm("Delete this destination image permanently?")) {
      return;
    }

    setImageDeleting(image.id);
    setError("");

    try {
      await deleteDestinationImage(image.id);

      setExistingImages((prev) => prev.filter((item) => item.id !== image.id));
    } catch (err) {
      setError(
        err.response?.data?.detail || "Unable to delete destination image.",
      );
    } finally {
      setImageDeleting(null);
    }
  };
  const [imageDeleting, setImageDeleting] = useState(null);
  const getImageUrl = (image) => {
    const url =
      typeof image === "string" ? image : image?.image || image?.image_url;

    if (!url) return "";

    if (url.startsWith("http")) return url;

    const mediaUrl = (
      import.meta.env.VITE_MEDIA_URL || "http://127.0.0.1:8000"
    ).replace(/\/$/, "");

    return `${mediaUrl}${url.startsWith("/") ? "" : "/"}${url}`;
  };
  const { id } = useParams();
  const editing = Boolean(id);
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const destinations = useSelector(selectAdminDestinations);
  const categories = useSelector(selectAdminCategories);
  const seasons = useSelector(selectAdminSeasons);
  const locations = useSelector(selectAdminLocations);
  const saving = useSelector(selectAdminSaving);
  const apiError = useSelector(selectAdminError);
  const item = destinations.find((d) => String(d.id) === String(id));
  const [form, setForm] = useState(empty);
  const [image, setImage] = useState(null);
  const [error, setError] = useState("");
  const [images, setImages] = useState([]);
  const [existingImages, setExistingImages] = useState([]);
  const [imagePreviews, setImagePreviews] = useState([]);
  useEffect(() => {
    if (!destinations.length || !locations.length) dispatch(loadAdminData());
  }, [dispatch, destinations.length, locations.length]);
  useEffect(() => {
    if (!item) {
      setExistingImages([]);
      return;
    }

    setForm({
      ...empty,
      ...item,
      location: String(item.location?.id || ""),
      categories: (item.categories || []).map((x) => String(x.id)),
      seasons: (item.seasons || []).map((x) => String(x.id)),
      opening_time: (item.opening_time || "09:00").slice(0, 5),
      closing_time: (item.closing_time || "17:00").slice(0, 5),
      latitude: item.latitude ?? "",
      longitude: item.longitude ?? "",
      visit_duration: item.visit_duration ?? "",
    });

    setExistingImages(item.images || []);
  }, [item]);
  useEffect(() => {
    const previews = images.map((file) => ({
      name: file.name,
      url: URL.createObjectURL(file),
    }));

    setImagePreviews(previews);

    return () => {
      previews.forEach((preview) => URL.revokeObjectURL(preview.url));
    };
  }, [images]);
  const set = (key, value) => setForm((prev) => ({ ...prev, [key]: value }));
  const selectedCategories = useMemo(
    () => new Set(form.categories),
    [form.categories],
  );
  const selectedSeasons = useMemo(() => new Set(form.seasons), [form.seasons]);
  const submit = async (e) => {
    e.preventDefault();
    setError("");
    if (!form.location) {
      setError("Please select a location.");
      return;
    }
    const payload = {
      name: form.name.trim(),
      description: form.description.trim(),
      location: Number(form.location),
      opening_time: form.opening_time,
      closing_time: form.closing_time,
      working_days: form.working_days.trim(),
      categories: form.categories.map(Number),
      seasons: form.seasons.map(Number),
      url: form.url.trim(),
      latitude: form.latitude === "" ? null : form.latitude,
      longitude: form.longitude === "" ? null : form.longitude,
      visit_duration: form.visit_duration === "" ? null : form.visit_duration,
    };
    const result = await dispatch(
      saveAdminDestination({
        id,
        payload,
        images,
      }),
    );
    if (saveAdminDestination.fulfilled.match(result))
      navigate("/admin/destinations");
    else
      setError(
        typeof result.payload === "string"
          ? result.payload
          : "Unable to save destination. Check the entered fields.",
      );
  };
  return (
    <section className="content-wrap">
      <div className="mb-4">
        <Link to="/admin/destinations" className="text-decoration-none small">
          <i className="fa-solid fa-arrow-left me-1" />
          Back to destinations
        </Link>
        <div className="eyebrow mt-3">DESTINATION MANAGEMENT</div>
        <h2 className="h3 fw-bold mb-1">
          {editing ? "Edit destination" : "Add destination"}
        </h2>
        <p className="text-secondary mb-0">
          Destination data is saved through the Django REST API.
        </p>
      </div>
      {(error || apiError) && (
        <div className="alert alert-danger">{error || apiError}</div>
      )}
      <form onSubmit={submit} className="form-layout">
        <div className="section-card">
          <div className="section-head">
            <div>
              <h3 className="h5 fw-bold mb-1">Basic information</h3>
              <p className="small text-secondary mb-0">
                Public destination details.
              </p>
            </div>
          </div>
          <div className="p-4 pt-2">
            <label className="form-label">Destination name *</label>
            <input
              className="form-control mb-3"
              required
              maxLength="255"
              value={form.name}
              onChange={(e) => set("name", e.target.value)}
            />
            <label className="form-label">Description *</label>
            <textarea
              className="form-control mb-3"
              rows="4"
              required
              value={form.description}
              onChange={(e) => set("description", e.target.value)}
            />
            {/* Existing Images */}
            {editing && (
              <div className="mb-4">
                <label className="form-label fw-semibold">
                  Existing destination images
                </label>

                {existingImages.length > 0 ? (
                  <div className="row g-3">
                    {existingImages.map((img, index) => (
                      <div
                        className="col-6 col-md-4 col-lg-3"
                        key={img.id || index}
                      >
                        <div className="border rounded-3 overflow-hidden h-100">
                          <img
                            src={getImageUrl(img)}
                            alt={`${form.name} ${index + 1}`}
                            className="w-100"
                            style={{
                              height: "140px",
                              objectFit: "cover",
                            }}
                          />

                          <div className="p-2">
                            <small className="text-secondary d-block mb-2">
                              Existing image {index + 1}
                            </small>

                            <button
                              type="button"
                              className="btn btn-sm btn-outline-danger w-100"
                              disabled={imageDeleting === img.id}
                              onClick={() => removeExistingImage(img)}
                            >
                              {imageDeleting === img.id
                                ? "Deleting..."
                                : "Remove image"}
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="alert alert-light border small">
                    No existing images available for this destination.
                  </div>
                )}
              </div>
            )}

            {/* New Image Upload */}
            <label className="form-label fw-semibold">
              Add destination images
            </label>

            <input
              className="form-control mb-2"
              type="file"
              accept="image/*"
              multiple
              onChange={(e) => {
                setImages(Array.from(e.target.files || []));
              }}
            />

            <div className="form-text mb-3">
              You can select multiple images. Newly uploaded images will be
              added without removing existing images.
            </div>

            {/* New Image Previews */}
            {imagePreviews.length > 0 && (
              <div className="mb-4">
                <label className="form-label fw-semibold">
                  New images ({imagePreviews.length})
                </label>

                <div className="row g-3">
                  {imagePreviews.map((preview, index) => (
                    <div className="col-6 col-md-4 col-lg-3" key={preview.url}>
                      <div className="border rounded-3 overflow-hidden h-100">
                        <img
                          src={preview.url}
                          alt={preview.name}
                          className="w-100"
                          style={{
                            height: "140px",
                            objectFit: "cover",
                          }}
                        />

                        <div className="p-2">
                          <small className="text-secondary d-block text-truncate">
                            {preview.name}
                          </small>

                          <button
                            type="button"
                            className="btn btn-sm btn-outline-danger w-100 mt-2"
                            onClick={() =>
                              setImages((prev) =>
                                prev.filter((_, i) => i !== index),
                              )
                            }
                          >
                            Remove
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
            <label className="form-label">Google Maps / destination URL</label>
            <input
              className="form-control mb-3"
              type="url"
              value={form.url || ""}
              onChange={(e) => set("url", e.target.value)}
              placeholder="https://maps.google.com/..."
            />
            <div className="row g-3">
              <div className="col-md-6">
                <label className="form-label">Latitude</label>
                <input
                  className="form-control"
                  type="number"
                  step="any"
                  value={form.latitude ?? ""}
                  onChange={(e) => set("latitude", e.target.value)}
                />
              </div>
              <div className="col-md-6">
                <label className="form-label">Longitude</label>
                <input
                  className="form-control"
                  type="number"
                  step="any"
                  value={form.longitude ?? ""}
                  onChange={(e) => set("longitude", e.target.value)}
                />
              </div>
            </div>
          </div>
        </div>
        <div className="section-card">
          <div className="section-head">
            <div>
              <h3 className="h5 fw-bold mb-1">Location</h3>
              <p className="small text-secondary mb-0">
                Choose an existing location from the database.
              </p>
            </div>
          </div>
          <div className="p-4 pt-2">
            <label className="form-label">Location *</label>
            <select
              className="form-select"
              required
              value={form.location}
              onChange={(e) => set("location", e.target.value)}
            >
              <option value="">Choose location</option>
              {locations.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.city} — {l.street}, {l.region?.name}
                </option>
              ))}
            </select>
            <Link
              to="/admin/locations/new"
              className="small text-decoration-none d-inline-block mt-2"
            >
              <i className="fa-solid fa-plus me-1" />
              Create a new location
            </Link>
            <div className="form-text mt-2">
              Create new locations and regions through the location API/admin
              data tools; this form only selects existing records.
            </div>
          </div>
        </div>
        <div className="section-card">
          <div className="section-head">
            <div>
              <h3 className="h5 fw-bold mb-1">Visit information</h3>
              <p className="small text-secondary mb-0">
                Opening schedule and estimated duration.
              </p>
            </div>
          </div>
          <div className="p-4 pt-2">
            <div className="row g-3">
              <div className="col-md-6">
                <label className="form-label">Opening time *</label>
                <input
                  className="form-control"
                  type="time"
                  required
                  value={form.opening_time}
                  onChange={(e) => set("opening_time", e.target.value)}
                />
              </div>
              <div className="col-md-6">
                <label className="form-label">Closing time *</label>
                <input
                  className="form-control"
                  type="time"
                  required
                  value={form.closing_time}
                  onChange={(e) => set("closing_time", e.target.value)}
                />
              </div>
              <div className="col-md-6">
                <label className="form-label">Visit duration (hours)</label>
                <input
                  className="form-control"
                  type="number"
                  min="0"
                  step=".25"
                  value={form.visit_duration ?? ""}
                  onChange={(e) => set("visit_duration", e.target.value)}
                />
              </div>
              <div className="col-md-6">
                <label className="form-label">Working days *</label>
                <input
                  className="form-control"
                  required
                  value={form.working_days}
                  onChange={(e) => set("working_days", e.target.value)}
                />
              </div>
            </div>
          </div>
        </div>
        <div className="section-card">
          <div className="section-head">
            <div>
              <h3 className="h5 fw-bold mb-1">Categories and seasons</h3>
              <p className="small text-secondary mb-0">
                Select all that apply (Ctrl / Cmd for multiple).
              </p>
            </div>
          </div>
          <div className="p-4 row g-4">
            <div className="col-md-6">
              <label className="form-label">Categories</label>
              <select
                className="form-select multi-select"
                multiple
                size="5"
                value={[...selectedCategories]}
                onChange={(e) =>
                  set(
                    "categories",
                    Array.from(e.target.selectedOptions, (o) => o.value),
                  )
                }
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="col-md-6">
              <label className="form-label">Seasons</label>
              <select
                className="form-select multi-select"
                multiple
                size="5"
                value={[...selectedSeasons]}
                onChange={(e) =>
                  set(
                    "seasons",
                    Array.from(e.target.selectedOptions, (o) => o.value),
                  )
                }
              >
                {seasons.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>
        <div className="form-actions">
          <Link to="/admin/destinations" className="btn btn-light px-4">
            Cancel
          </Link>
          <button
            type="submit"
            className="btn btn-primary px-4"
            disabled={saving}
          >
            {saving ? (
              "Saving…"
            ) : (
              <>
                <i className="fa-solid fa-circle-check me-2" />
                Save destination
              </>
            )}
          </button>
        </div>
      </form>
    </section>
  );
}
