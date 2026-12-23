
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
import AdminPagination from "./AdminPagination";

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
  const [page, setPage] = useState(1);
  const pageSize = 9;

  useEffect(() => {
    dispatch(loadAdminHotels());
  }, [dispatch]);

  const filtered = hotels.filter((hotel) =>
    `${hotel.name} ${hotel.location?.city || ""} ${hotel.location?.region?.name || ""}`
      .toLowerCase()
      .includes(search.toLowerCase())
  );
  const pageItems = filtered.slice((page - 1) * pageSize, page * pageSize);

  const handleDelete = async () => {
    if (!pending) return;

    const result = await dispatch(
      removeAdminHotel(pending.id)
    );

    if (removeAdminHotel.fulfilled.match(result)) {
      setPending(null);
    }
  };

  return (
    <section className="content-wrap">
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-4">
        <div>
          <div className="eyebrow">
            HOTEL MANAGEMENT
          </div>

          <h2 className="h3 fw-bold mb-1">
            Hotels
          </h2>

          <p className="text-secondary mb-0">
            Manage hotel details, contacts, rooms and images.
          </p>
        </div>

        <Link
          to="/admin/hotels/new"
          className="btn btn-primary"
        >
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
          pageItems.map((hotel) => {
            const firstImage = hotel.images?.[0]?.image;
            const contacts = hotel.contact_infos || [];
            const rooms = hotel.available_rooms || [];

            return (
              <div
                className="col-md-6 col-xl-4"
                key={hotel.id}
              >
                <article className="section-card h-100 overflow-hidden">
                  {firstImage ? (
                    <img
                      src={imageUrl(firstImage)}
                      alt={hotel.name}
                      className="w-100"
                      style={{
                        height: 190,
                        objectFit: "cover",
                      }}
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
                    <h3 className="h5 fw-bold mb-2">
                      {hotel.name}
                    </h3>

                    <div className="small text-secondary mb-2">
                      <i className="fa-solid fa-location-dot me-2" />
                      {hotel.location?.city || "No city"},{" "}
                      {hotel.location?.region?.name || "No region"}
                    </div>

                    
                    <div className="d-flex gap-3 small text-secondary mb-3">
                      <span>
                        <i className="fa-regular fa-images me-1" />
                        {hotel.images?.length || 0} images
                      </span>

                      <span>
                        <i className="fa-solid fa-bed me-1" />
                        {rooms.length} room types
                      </span>
                    </div>

                    <div className="border-top pt-3 mb-3">
                      <div className="small fw-bold mb-2">
                        Contact information
                      </div>

                      {contacts.length ? (
                        contacts.map((contact) => (
                          <div
                            className="small text-secondary mb-1"
                            key={contact.id}
                          >
                            <i
                              className={`fa-solid ${
                                contact.type === "PHONE"
                                  ? "fa-phone"
                                  : contact.type === "EMAIL"
                                    ? "fa-envelope"
                                    : "fa-globe"
                              } me-2`}
                            />

                            {contact.info}
                          </div>
                        ))
                      ) : (
                        <div className="small text-secondary">
                          No contact information.
                        </div>
                      )}
                    </div>

                    <div className="border-top pt-3 mb-3">
                      <div className="small fw-bold mb-2">
                        Room inventory
                      </div>

                      {rooms.length ? (
                        rooms.map((room) => (
                          <div
                            className="d-flex justify-content-between align-items-center small mb-2"
                            key={room.id}
                          >
                            <span>
                              {room.room_type_name || "Room"}
                            </span>

                            <span className="text-secondary">
                              {room.total} rooms · {room.price}
                            </span>
                          </div>
                        ))
                      ) : (
                        <div className="small text-secondary">
                          No room inventory configured.
                        </div>
                      )}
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

      <AdminPagination page={page} pageSize={pageSize} total={filtered.length} onPageChange={setPage} />

      {pending && (
        <div className="admin-modal-backdrop">
          <div className="admin-confirm-modal">
            <h3 className="h5 fw-bold">
              Delete hotel?
            </h3>

            <p className="text-secondary">
              Are you sure you want to delete "{pending.name}"?
              This will also delete its associated images,
              contact records and room inventory.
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
