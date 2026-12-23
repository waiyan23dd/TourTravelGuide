
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import {
  loadAdminHotels,
  removeAdminHotel,
} from "../reducers/AdminSlice";
import {
  selectAdminHotels,
  selectAdminHotelLoading,
  selectAdminHotelDeleting,
} from "../selectors/AdminSelector";

const API_ORIGIN = (
  import.meta.env.VITE_API_URL || "http://127.0.0.1:8000/api"
).replace(/\/api\/?$/, "");

const imageUrl = (url) => {
  if (!url) return "";
  return url.startsWith("http") ? url : `${API_ORIGIN}${url}`;
};

export default function AdminHotels() {
  const dispatch = useDispatch();
  const hotels = useSelector(selectAdminHotels);
  const loading = useSelector(selectAdminHotelLoading);
  const deleting = useSelector(selectAdminHotelDeleting);

  const [pending, setPending] = useState(null);
  const [search, setSearch] = useState("");

  useEffect(() => {
    dispatch(loadAdminHotels());
  }, [dispatch]);

  const filtered = hotels.filter((hotel) =>
    `${hotel.name} ${hotel.location?.city || ""} ${hotel.location?.region?.name || ""}`
      .toLowerCase()
      .includes(search.toLowerCase()),
  );

  const handleDelete = async () => {
    if (!pending) return;

    const result = await dispatch(removeAdminHotel(pending.id));

    if (removeAdminHotel.fulfilled.match(result)) {
      setPending(null);
    }
  };

  return (
    <section className="content-wrap">
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-4">
        <div>
          <div className="eyebrow">HOTEL MANAGEMENT</div>
          <h2 className="h3 fw-bold mb-1">Hotels</h2>
          <p className="text-secondary mb-0">
            Manage hotel details, locations and images.
          </p>
        </div>

        <Link to="/admin/hotels/new" className="btn btn-primary">
          <i className="fa-solid fa-plus me-2" />
          Add hotel
        </Link>
      </div>

      <div className="section-card p-3 mb-3">
        <input
          className="form-control"
          placeholder="Search hotels by name, city or region..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      <div className="row g-3">
        {loading ? (
          <div className="col-12 text-center py-5">
            Loading hotels...
          </div>
        ) : filtered.length ? (
          filtered.map((hotel) => {
            const firstImage = hotel.images?.[0]?.image;

            return (
              <div className="col-md-6 col-xl-4" key={hotel.id}>
                <article className="section-card h-100 overflow-hidden">
                  {firstImage ? (
                    <img
                      src={imageUrl(firstImage)}
                      alt={hotel.name}
                      className="w-100"
                      style={{ height: 190, objectFit: "cover" }}
                    />
                  ) : (
                    <div
                      className="d-flex align-items-center justify-content-center bg-light text-secondary"
                      style={{ height: 190 }}
                    >
                      <i className="fa-solid fa-hotel fa-3x" />
                    </div>
                  )}

                  <div className="p-3">
                    <h3 className="h5 fw-bold mb-2">{hotel.name}</h3>

                    <div className="small text-secondary mb-2">
                      <i className="fa-solid fa-location-dot me-2" />
                      {hotel.location?.city || "No city"},{" "}
                      {hotel.location?.region?.name || "No region"}
                    </div>

                    <p className="small text-secondary mb-3">
                      {hotel.description || "No description"}
                    </p>

                    <div className="small text-secondary mb-3">
                      <i className="fa-regular fa-images me-2" />
                      {hotel.images?.length || 0} images
                    </div>

                    <div className="d-flex gap-2">
                      <Link
                        to={`/admin/hotels/${hotel.id}/edit`}
                        className="btn btn-sm btn-light flex-fill"
                      >
                        <i className="fa-solid fa-pen me-1" />
                        Edit
                      </Link>

                      <button
                        className="btn btn-sm btn-light-danger flex-fill"
                        onClick={() => setPending(hotel)}
                      >
                        <i className="fa-solid fa-trash me-1" />
                        Delete
                      </button>
                    </div>
                  </div>
                </article>
              </div>
            );
          })
        ) : (
          <div className="col-12 text-center py-5 text-secondary">
            No hotels found.
          </div>
        )}
      </div>

      {pending && (
        <div className="admin-modal-backdrop">
          <div className="admin-confirm-modal">
            <h3 className="h5 fw-bold">Delete hotel?</h3>
            <p className="text-secondary">
              Are you sure you want to delete "{pending.name}"?
            </p>

            <div className="d-flex gap-2 justify-content-end">
              <button
                className="btn btn-light"
                onClick={() => setPending(null)}
                disabled={deleting}
              >
                Cancel
              </button>
              <button
                className="btn btn-danger"
                onClick={handleDelete}
                disabled={deleting}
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
