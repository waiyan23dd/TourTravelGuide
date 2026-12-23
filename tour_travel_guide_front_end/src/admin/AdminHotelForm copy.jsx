
import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import {
  loadAdminData,
  loadAdminHotels,
  saveAdminHotel,
} from "../reducers/AdminSlice";
import {
  selectAdminHotels,
  selectAdminLocations,
  selectAdminHotelSaving,
} from "../selectors/AdminSelector";
import { deleteHotelImage } from "../api/adminAPI";

const API_ORIGIN = (
  import.meta.env.VITE_API_URL || "http://127.0.0.1:8000/api"
).replace(/\/api\/?$/, "");

const imageUrl = (url) => {
  if (!url) return "";
  return url.startsWith("http") ? url : `${API_ORIGIN}${url}`;
};

const empty = {
  name: "",
  description: "",
  location: "",
  gps_url: "",
  latitude: "",
  longitude: "",
};

export default function AdminHotelForm() {
  const { id } = useParams();
  const editing = Boolean(id);

  const dispatch = useDispatch();
  const navigate = useNavigate();

  const hotels = useSelector(selectAdminHotels);
  const locations = useSelector(selectAdminLocations);
  const saving = useSelector(selectAdminHotelSaving);

  const item = hotels.find((hotel) => String(hotel.id) === String(id));

  const [form, setForm] = useState(empty);
  const [images, setImages] = useState([]);
  const [existingImages, setExistingImages] = useState([]);
  const [error, setError] = useState("");
  const [imageDeleting, setImageDeleting] = useState(null);

  useEffect(() => {
    if (!locations.length) dispatch(loadAdminData());
    if (editing && !hotels.length) dispatch(loadAdminHotels());
  }, [dispatch, locations.length, editing, hotels.length]);

  useEffect(() => {
    if (item) {
      setForm({
        name: item.name || "",
        description: item.description || "",
        location: String(item.location?.id || ""),
        gps_url: item.gps_url || "",
        latitude: item.latitude ?? "",
        longitude: item.longitude ?? "",
      });

      setExistingImages(item.images || []);
    }
  }, [item]);

  const set = (key, value) =>
    setForm((prev) => ({ ...prev, [key]: value }));

  const removeExistingImage = async (image) => {
    if (!window.confirm("Delete this image permanently?")) return;

    setImageDeleting(image.id);
    setError("");

    try {
      await deleteHotelImage(image.id);
      setExistingImages((prev) =>
        prev.filter((item) => item.id !== image.id),
      );
    } catch (err) {
      setError(
        err.response?.data?.detail || "Unable to delete image.",
      );
    } finally {
      setImageDeleting(null);
    }
  };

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
      gps_url: form.gps_url.trim() || null,
      latitude: form.latitude === "" ? null : form.latitude,
      longitude: form.longitude === "" ? null : form.longitude,
    };

    const result = await dispatch(
      saveAdminHotel({
        id,
        payload,
        images,
      }),
    );

    if (saveAdminHotel.fulfilled.match(result)) {
      navigate("/admin/hotels");
    } else {
      setError(
        typeof result.payload === "string"
          ? result.payload
          : "Unable to save hotel. Check the entered fields.",
      );
    }
  };

  return (
    <section className="content-wrap">
      <div className="mb-4">
        <Link
          to="/admin/hotels"
          className="text-decoration-none small"
        >
          <i className="fa-solid fa-arrow-left me-1" />
          Back to hotels
        </Link>

        <div className="eyebrow mt-3">HOTEL MANAGEMENT</div>
        <h2 className="h3 fw-bold mb-1">
          {editing ? "Edit hotel" : "Add hotel"}
        </h2>
        <p className="text-secondary mb-0">
          Hotel information is saved through the Django REST API.
        </p>
      </div>

      {error && <div className="alert alert-danger">{error}</div>}

      <form onSubmit={submit} className="form-layout">
        <div className="section-card">
          <div className="section-head">
            <div>
              <h3 className="h5 fw-bold mb-1">Basic information</h3>
              <p className="small text-secondary mb-0">
                Public hotel details.
              </p>
            </div>
          </div>

          <div className="p-4 pt-2">
            <label className="form-label">Hotel name *</label>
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
              rows="5"
              required
              value={form.description}
              onChange={(e) => set("description", e.target.value)}
            />

            <label className="form-label">Add hotel images</label>
            <input
              className="form-control"
              type="file"
              accept="image/*"
              multiple
              onChange={(e) =>
                setImages(Array.from(e.target.files || []))
              }
            />

            <div className="form-text mb-3">
              You can select multiple images. New images are uploaded after
              the hotel is saved.
            </div>

            {images.length > 0 && (
              <div className="small text-success mb-3">
                {images.length} new image(s) selected.
              </div>
            )}

            {editing && (
              <>
                <label className="form-label fw-semibold">
                  Existing images
                </label>

                {existingImages.length ? (
                  <div className="row g-3">
                    {existingImages.map((image) => (
                      <div className="col-6 col-md-4 col-lg-3" key={image.id}>
                        <div className="border rounded-3 overflow-hidden h-100">
                          <img
                            src={imageUrl(image.image)}
                            alt={form.name}
                            className="w-100"
                            style={{
                              height: 130,
                              objectFit: "cover",
                            }}
                          />
                          <div className="p-2">
                            <button
                              type="button"
                              className="btn btn-sm btn-outline-danger w-100"
                              disabled={imageDeleting === image.id}
                              onClick={() => removeExistingImage(image)}
                            >
                              {imageDeleting === image.id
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
                    No existing images for this hotel.
                  </div>
                )}
              </>
            )}
          </div>
        </div>

        <div className="section-card">
          <div className="section-head">
            <div>
              <h3 className="h5 fw-bold mb-1">Location</h3>
              <p className="small text-secondary mb-0">
                Select an existing database location.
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
              {locations.map((location) => (
                <option key={location.id} value={location.id}>
                  {location.city} — {location.street},{" "}
                  {location.region?.name}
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
          </div>
        </div>

        <div className="section-card">
          <div className="section-head">
            <div>
              <h3 className="h5 fw-bold mb-1">GPS information</h3>
              <p className="small text-secondary mb-0">
                Hotel map location and coordinates.
              </p>
            </div>
          </div>

          <div className="p-4 pt-2">
            <label className="form-label">Google Maps URL</label>
            <input
              className="form-control mb-3"
              type="url"
              value={form.gps_url}
              onChange={(e) => set("gps_url", e.target.value)}
              placeholder="https://maps.google.com/..."
            />

            <div className="row g-3">
              <div className="col-md-6">
                <label className="form-label">Latitude</label>
                <input
                  className="form-control"
                  type="number"
                  min="-90"
                  max="90"
                  step="any"
                  value={form.latitude}
                  onChange={(e) => set("latitude", e.target.value)}
                />
              </div>

              <div className="col-md-6">
                <label className="form-label">Longitude</label>
                <input
                  className="form-control"
                  type="number"
                  min="-180"
                  max="180"
                  step="any"
                  value={form.longitude}
                  onChange={(e) => set("longitude", e.target.value)}
                />
              </div>
            </div>
          </div>
        </div>

        <div className="form-actions">
          <Link to="/admin/hotels" className="btn btn-light px-4">
            Cancel
          </Link>

          <button
            type="submit"
            className="btn btn-primary px-4"
            disabled={saving}
          >
            {saving ? (
              "Saving..."
            ) : (
              <>
                <i className="fa-solid fa-circle-check me-2" />
                Save hotel
              </>
            )}
          </button>
        </div>
      </form>
    </section>
  );
}
