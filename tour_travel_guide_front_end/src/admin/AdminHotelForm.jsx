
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
import {
  deleteHotelImage,
  getAdminContactInfos,
  createAdminContactInfo,
  updateAdminContactInfo,
  deleteAdminContactInfo,
  getAdminRoomTypes,
  createAdminRoomType,
  getAdminAvailableRooms,
  createAdminAvailableRoom,
  updateAdminAvailableRoom,
  deleteAdminAvailableRoom,
} from "../api/adminAPI";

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

const emptyContact = {
  id: null,
  type: "PHONE",
  info: "",
};

const emptyRoom = {
  id: null,
  room_type: "",
  status: "AVAILABLE",
  total: 1,
  price: 0,
};

export default function AdminHotelForm() {
  const { id } = useParams();
  const editing = Boolean(id);

  const dispatch = useDispatch();
  const navigate = useNavigate();

  const hotels = useSelector(selectAdminHotels);
  const locations = useSelector(selectAdminLocations);
  const saving = useSelector(selectAdminHotelSaving);

  const item = hotels.find(
    (hotel) => String(hotel.id) === String(id)
  );

  const [form, setForm] = useState(empty);
  const [images, setImages] = useState([]);
  const [existingImages, setExistingImages] = useState([]);

  const [contacts, setContacts] = useState([]);
  const [rooms, setRooms] = useState([]);
  const [roomTypes, setRoomTypes] = useState([]);

  const [newRoomType, setNewRoomType] = useState("");

  const [loadingDetails, setLoadingDetails] = useState(false);
  const [savingDetails, setSavingDetails] = useState(false);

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

  useEffect(() => {
    let active = true;

    const loadDetails = async () => {
      setLoadingDetails(true);
      setError("");

      try {
        const [types, contactData, roomData] = await Promise.all([
          getAdminRoomTypes(),
          editing ? getAdminContactInfos(id) : Promise.resolve([]),
          editing ? getAdminAvailableRooms(id) : Promise.resolve([]),
        ]);

        if (!active) return;

        setRoomTypes(types);

        setContacts(
          contactData.map((contact) => ({
            id: contact.id,
            type: contact.type,
            info: contact.info,
          }))
        );

        setRooms(
          roomData.map((room) => ({
            id: room.id,
            room_type: String(room.room_type),
            status: room.status,
            total: room.total,
            price: room.price,
          }))
        );
      } catch (err) {
        if (active) {
          setError(
            err.response?.data?.detail ||
            "Unable to load hotel information."
          );
        }
      } finally {
        if (active) setLoadingDetails(false);
      }
    };

    loadDetails();

    return () => {
      active = false;
    };
  }, [id, editing]);

  const set = (key, value) =>
    setForm((prev) => ({ ...prev, [key]: value }));

  const removeExistingImage = async (image) => {
    if (!window.confirm("Delete this image permanently?")) return;

    setImageDeleting(image.id);
    setError("");

    try {
      await deleteHotelImage(image.id);

      setExistingImages((prev) =>
        prev.filter((item) => item.id !== image.id)
      );
    } catch (err) {
      setError(
        err.response?.data?.detail || "Unable to delete image."
      );
    } finally {
      setImageDeleting(null);
    }
  };

  // ---------------- CONTACT MANAGEMENT ----------------

  const addContact = () => {
    setContacts((prev) => [
      ...prev,
      { ...emptyContact },
    ]);
  };

  const updateContact = (index, key, value) => {
    setContacts((prev) =>
      prev.map((contact, i) =>
        i === index
          ? { ...contact, [key]: value }
          : contact
      )
    );
  };

  const removeContact = async (index) => {
    const contact = contacts[index];

    if (
      contact.id &&
      !window.confirm("Delete this contact information?")
    ) {
      return;
    }

    try {
      if (contact.id) {
        await deleteAdminContactInfo(contact.id);
      }

      setContacts((prev) =>
        prev.filter((_, i) => i !== index)
      );
    } catch (err) {
      setError(
        err.response?.data?.detail ||
        "Unable to delete contact information."
      );
    }
  };

  // ---------------- ROOM MANAGEMENT ----------------

  const addRoom = () => {
    setRooms((prev) => [
      ...prev,
      { ...emptyRoom },
    ]);
  };

  const updateRoom = (index, key, value) => {
    setRooms((prev) =>
      prev.map((room, i) =>
        i === index
          ? { ...room, [key]: value }
          : room
      )
    );
  };

  const removeRoom = async (index) => {
    const room = rooms[index];

    if (
      room.id &&
      !window.confirm(
        "Delete this room inventory record?"
      )
    ) {
      return;
    }

    try {
      if (room.id) {
        await deleteAdminAvailableRoom(room.id);
      }

      setRooms((prev) =>
        prev.filter((_, i) => i !== index)
      );
    } catch (err) {
      setError(
        err.response?.data?.detail ||
        "Unable to delete room inventory."
      );
    }
  };

  const addNewRoomType = async () => {
    const name = newRoomType.trim();

    if (!name) return;

    try {
      const created = await createAdminRoomType({ name });

      setRoomTypes((prev) => [...prev, created]);
      setNewRoomType("");
    } catch (err) {
      setError(
        err.response?.data?.name?.[0] ||
        err.response?.data?.detail ||
        "Unable to create room type."
      );
    }
  };

  // ---------------- SAVE HOTEL ----------------

  const submit = async (e) => {
    e.preventDefault();
    setError("");

    if (!form.location) {
      setError("Please select a location.");
      return;
    }

    if (
      contacts.some(
        (contact) => !contact.info.trim()
      )
    ) {
      setError(
        "Please complete or remove empty contact records."
      );
      return;
    }

    if (
      rooms.some(
        (room) =>
          !room.room_type ||
          Number(room.total) < 1 ||
          Number(room.price) < 0
      )
    ) {
      setError(
        "Please provide a valid room type, quantity and price."
      );
      return;
    }

    setSavingDetails(true);

    try {
      const payload = {
        name: form.name.trim(),
        description: form.description.trim(),
        location: Number(form.location),
        gps_url: form.gps_url.trim() || null,
        latitude:
          form.latitude === "" ? null : form.latitude,
        longitude:
          form.longitude === "" ? null : form.longitude,
      };

      const result = await dispatch(
        saveAdminHotel({
          id,
          payload,
          images,
        })
      );

      if (!saveAdminHotel.fulfilled.match(result)) {
        throw new Error(
          typeof result.payload === "string"
            ? result.payload
            : "Unable to save hotel."
        );
      }

      const hotelId = result.payload.id;

      // Save contacts.
      for (const contact of contacts) {
        const contactPayload = {
          hotel: hotelId,
          type: contact.type,
          info: contact.info.trim(),
        };

        if (contact.id) {
          await updateAdminContactInfo(
            contact.id,
            contactPayload
          );
        } else {
          await createAdminContactInfo(contactPayload);
        }
      }

      // Save room inventory.
      for (const room of rooms) {
        const roomPayload = {
          hotel: hotelId,
          room_type: Number(room.room_type),
          status: room.status,
          total: Number(room.total),
          price: Number(room.price),
        };

        if (room.id) {
          await updateAdminAvailableRoom(
            room.id,
            roomPayload
          );
        } else {
          await createAdminAvailableRoom(roomPayload);
        }
      }

      await dispatch(loadAdminHotels()).unwrap();

      navigate("/admin/hotels");
    } catch (err) {
      setError(
        err.message ||
        err.response?.data?.detail ||
        "Unable to save hotel information."
      );
    } finally {
      setSavingDetails(false);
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

        <div className="eyebrow mt-3">
          HOTEL MANAGEMENT
        </div>

        <h2 className="h3 fw-bold mb-1">
          {editing ? "Edit hotel" : "Add hotel"}
        </h2>

        <p className="text-secondary mb-0">
          Manage hotel information, contacts and room inventory.
        </p>
      </div>

      {error && (
        <div className="alert alert-danger">
          {error}
        </div>
      )}

      {loadingDetails ? (
        <div className="section-card p-5 text-center">
          Loading hotel information...
        </div>
      ) : (
        <form onSubmit={submit} className="form-layout">

          {/* BASIC INFORMATION */}

          <div className="section-card">
            <div className="section-head">
              <div>
                <h3 className="h5 fw-bold mb-1">
                  Basic information
                </h3>
                <p className="small text-secondary mb-0">
                  Public hotel details.
                </p>
              </div>
            </div>

            <div className="p-4 pt-2">
              <label className="form-label">
                Hotel name *
              </label>

              <input
                className="form-control mb-3"
                required
                maxLength="255"
                value={form.name}
                onChange={(e) =>
                  set("name", e.target.value)
                }
              />

              <label className="form-label">
                Description *
              </label>

              <textarea
                className="form-control mb-3"
                rows="5"
                required
                value={form.description}
                onChange={(e) =>
                  set("description", e.target.value)
                }
              />

              <label className="form-label">
                Add hotel images
              </label>

              <input
                className="form-control"
                type="file"
                accept="image/*"
                multiple
                onChange={(e) =>
                  setImages(
                    Array.from(e.target.files || [])
                  )
                }
              />

              <div className="form-text mb-3">
                Select multiple images. New images are uploaded
                after the hotel is saved.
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
                        <div
                          className="col-6 col-md-4 col-lg-3"
                          key={image.id}
                        >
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
                                disabled={
                                  imageDeleting === image.id
                                }
                                onClick={() =>
                                  removeExistingImage(image)
                                }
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

          {/* CONTACT INFORMATION */}

          <div className="section-card">
            <div className="section-head">
              <div>
                <h3 className="h5 fw-bold mb-1">
                  Contact information
                </h3>
                <p className="small text-secondary mb-0">
                  Add phone numbers, email addresses and links.
                </p>
              </div>

              <button
                type="button"
                className="btn btn-sm btn-primary"
                onClick={addContact}
              >
                <i className="fa-solid fa-plus me-1" />
                Add contact
              </button>
            </div>

            <div className="p-4 pt-2">
              {contacts.length ? (
                contacts.map((contact, index) => (
                  <div
                    className="row g-2 align-items-end mb-3"
                    key={contact.id || `new-${index}`}
                  >
                    <div className="col-md-4">
                      <label className="form-label">
                        Contact type
                      </label>

                      <select
                        className="form-select"
                        value={contact.type}
                        onChange={(e) =>
                          updateContact(
                            index,
                            "type",
                            e.target.value
                          )
                        }
                      >
                        <option value="PHONE">Phone</option>
                        <option value="EMAIL">Email</option>
                        <option value="LINK">Website / Link</option>
                      </select>
                    </div>

                    <div className="col-md-7">
                      <label className="form-label">
                        Contact information
                      </label>

                      <input
                        className="form-control"
                        required
                        value={contact.info}
                        placeholder={
                          contact.type === "PHONE"
                            ? "+81 123 456 789"
                            : contact.type === "EMAIL"
                              ? "hotel@example.com"
                              : "https://example.com"
                        }
                        onChange={(e) =>
                          updateContact(
                            index,
                            "info",
                            e.target.value
                          )
                        }
                      />
                    </div>

                    <div className="col-md-1">
                      <button
                        type="button"
                        className="btn btn-light-danger w-100"
                        onClick={() =>
                          removeContact(index)
                        }
                        title="Remove contact"
                      >
                        <i className="fa-solid fa-trash" />
                      </button>
                    </div>
                  </div>
                ))
              ) : (
                <div className="text-secondary small py-3">
                  No contact information added.
                </div>
              )}
            </div>
          </div>

          {/* ROOM TYPES AND INVENTORY */}

          <div className="section-card">
            <div className="section-head">
              <div>
                <h3 className="h5 fw-bold mb-1">
                  Room inventory
                </h3>
                <p className="small text-secondary mb-0">
                  Configure room types, availability and prices.
                </p>
              </div>

              <button
                type="button"
                className="btn btn-sm btn-primary"
                onClick={addRoom}
              >
                <i className="fa-solid fa-plus me-1" />
                Add room
              </button>
            </div>

            <div className="p-4 pt-2">

              <div className="row g-2 align-items-end mb-4">
                <div className="col-md-8">
                  <label className="form-label">
                    Create a new room type
                  </label>

                  <input
                    className="form-control"
                    value={newRoomType}
                    onChange={(e) =>
                      setNewRoomType(e.target.value)
                    }
                    placeholder="e.g. Deluxe Double Room"
                  />
                </div>

                <div className="col-md-4">
                  <button
                    type="button"
                    className="btn btn-outline-primary w-100"
                    onClick={addNewRoomType}
                    disabled={!newRoomType.trim()}
                  >
                    Create room type
                  </button>
                </div>
              </div>

              {rooms.length ? (
                rooms.map((room, index) => (
                  <div
                    className="border rounded-3 p-3 mb-3"
                    key={room.id || `room-${index}`}
                  >
                    <div className="d-flex justify-content-between align-items-center mb-3">
                      <strong>
                        Room inventory #{index + 1}
                      </strong>

                      <button
                        type="button"
                        className="btn btn-sm btn-light-danger"
                        onClick={() => removeRoom(index)}
                      >
                        <i className="fa-solid fa-trash me-1" />
                        Remove
                      </button>
                    </div>

                    <div className="row g-3">
                      <div className="col-md-6">
                        <label className="form-label">
                          Room type *
                        </label>

                        <select
                          className="form-select"
                          required
                          value={room.room_type}
                          onChange={(e) =>
                            updateRoom(
                              index,
                              "room_type",
                              e.target.value
                            )
                          }
                        >
                          <option value="">
                            Choose room type
                          </option>

                          {roomTypes.map((type) => (
                            <option
                              key={type.id}
                              value={type.id}
                            >
                              {type.name}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="col-md-6">
                        <label className="form-label">
                          Availability status
                        </label>

                        <select
                          className="form-select"
                          value={room.status}
                          onChange={(e) =>
                            updateRoom(
                              index,
                              "status",
                              e.target.value
                            )
                          }
                        >
                          <option value="AVAILABLE">
                            Available
                          </option>

                          <option value="UNAVAILABLE">
                            Unavailable
                          </option>
                        </select>
                      </div>

                      <div className="col-md-6">
                        <label className="form-label">
                          Total rooms *
                        </label>

                        <input
                          type="number"
                          className="form-control"
                          min="1"
                          required
                          value={room.total}
                          onChange={(e) =>
                            updateRoom(
                              index,
                              "total",
                              e.target.value
                            )
                          }
                        />
                      </div>

                      <div className="col-md-6">
                        <label className="form-label">
                          Price per room / day *
                        </label>

                        <input
                          type="number"
                          className="form-control"
                          min="0"
                          step="0.01"
                          required
                          value={room.price}
                          onChange={(e) =>
                            updateRoom(
                              index,
                              "price",
                              e.target.value
                            )
                          }
                        />
                      </div>
                    </div>
                  </div>
                ))
              ) : (
                <div className="text-secondary small py-3">
                  No room inventory configured.
                </div>
              )}
            </div>
          </div>

          {/* LOCATION */}

          <div className="section-card">
            <div className="section-head">
              <div>
                <h3 className="h5 fw-bold mb-1">
                  Location
                </h3>
                <p className="small text-secondary mb-0">
                  Select an existing database location.
                </p>
              </div>
            </div>

            <div className="p-4 pt-2">
              <label className="form-label">
                Location *
              </label>

              <select
                className="form-select"
                required
                value={form.location}
                onChange={(e) =>
                  set("location", e.target.value)
                }
              >
                <option value="">Choose location</option>

                {locations.map((location) => (
                  <option
                    key={location.id}
                    value={location.id}
                  >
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

          {/* GPS */}

          <div className="section-card">
            <div className="section-head">
              <div>
                <h3 className="h5 fw-bold mb-1">
                  GPS information
                </h3>
                <p className="small text-secondary mb-0">
                  Hotel map location and coordinates.
                </p>
              </div>
            </div>

            <div className="p-4 pt-2">
              <label className="form-label">
                Google Maps URL
              </label>

              <input
                className="form-control mb-3"
                type="url"
                value={form.gps_url}
                onChange={(e) =>
                  set("gps_url", e.target.value)
                }
                placeholder="https://maps.google.com/..."
              />

              <div className="row g-3">
                <div className="col-md-6">
                  <label className="form-label">
                    Latitude
                  </label>

                  <input
                    className="form-control"
                    type="number"
                    min="-90"
                    max="90"
                    step="any"
                    value={form.latitude}
                    onChange={(e) =>
                      set("latitude", e.target.value)
                    }
                  />
                </div>

                <div className="col-md-6">
                  <label className="form-label">
                    Longitude
                  </label>

                  <input
                    className="form-control"
                    type="number"
                    min="-180"
                    max="180"
                    step="any"
                    value={form.longitude}
                    onChange={(e) =>
                      set("longitude", e.target.value)
                    }
                  />
                </div>
              </div>
            </div>
          </div>

          {/* ACTIONS */}

          <div className="form-actions">
            <Link
              to="/admin/hotels"
              className="btn btn-light px-4"
            >
              Cancel
            </Link>

            <button
              type="submit"
              className="btn btn-primary px-4"
              disabled={saving || savingDetails}
            >
              {saving || savingDetails ? (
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
      )}
    </section>
  );
}
