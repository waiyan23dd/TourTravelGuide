import axios from "axios";

// const API_URL = import.meta.env.VITE_API_URL || "https://totrip-0lwp.onrender.com/api";
// const API_URL = import.meta.env.VITE_API_URL || "http://127.0.0.1:8000/api";
const API_URL = import.meta.env.VITE_API_URL || "";

const adminAPI = axios.create({
  baseURL: API_URL,
  headers: { "Content-Type": "application/json" },
});

adminAPI.interceptors.request.use((config) => {
  const token = localStorage.getItem("accessToken");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

adminAPI.interceptors.response.use(
  (response) => response,
  async (error) => {
    const original = error.config;
    if (error.response?.status !== 401 || !original || original._retry) {
      return Promise.reject(error);
    }
    original._retry = true;
    const refresh = localStorage.getItem("refreshToken");
    if (!refresh) {
      localStorage.removeItem("accessToken");
      localStorage.removeItem("refreshToken");
      localStorage.removeItem("user");
      window.location.assign("/");
      return Promise.reject(error);
    }
    try {
      const response = await axios.post(`${API_URL}/api/accounts/token/refresh/`, {
        refresh,
      });
      localStorage.setItem("accessToken", response.data.access);
      if (response.data.refresh)
        localStorage.setItem("refreshToken", response.data.refresh);
      original.headers = original.headers || {};
      original.headers.Authorization = `Bearer ${response.data.access}`;
      return adminAPI(original);
    } catch (refreshError) {
      localStorage.removeItem("accessToken");
      localStorage.removeItem("refreshToken");
      localStorage.removeItem("user");
      window.location.assign("/");
      return Promise.reject(refreshError);
    }
  },
);

// Dedicated administrator authentication endpoint. Tokens are stored only
// after Django confirms both role=ADMIN and is_staff=true.
export const loginAdmin = async (credentials) => {
  // Do not accidentally reuse a normal user's session for admin login.
  localStorage.removeItem("accessToken");
  localStorage.removeItem("refreshToken");
  localStorage.removeItem("user");

  const response = await axios.post(
    `${API_URL}/api/accounts/admin-login/`,
    credentials,
    {
      headers: { "Content-Type": "application/json" },
    },
  );
  const { access, refresh, user } = response.data;
  if (
    !access ||
    !refresh ||
    String(user?.role || "").toUpperCase() !== "ADMIN"
  ) {
    throw new Error("The server did not return a valid administrator session.");
  }

  localStorage.setItem("accessToken", access);
  localStorage.setItem("refreshToken", refresh);
  localStorage.setItem("user", JSON.stringify(user));
  return response.data;
};

export const getCurrentAccount = async () =>
  (await adminAPI.get("/api/accounts/me/")).data;

export const verifyAdminAccess = async () => {
  // Check the application's explicit role first, then let the protected
  // admin endpoint enforce Django's server-side staff permission as well.
  const profile = await getCurrentAccount();
  if (String(profile?.role || "").toUpperCase() !== "ADMIN") {
    const error = new Error("Administrator role required.");
    error.response = { status: 403, data: { detail: error.message } };
    throw error;
  }
  const response = await adminAPI.get("/api/accounts/users/");
  return { profile, users: response.data };
};

export const getAdminDestinations = async () =>
  (await adminAPI.get("/api/destinations/")).data;
export const getAdminCategories = async () =>
  (await adminAPI.get("/api/categories/")).data;
export const getAdminSeasons = async () =>
  (await adminAPI.get("/api/seasons/")).data;
export const getAdminRegions = async () =>
  (await adminAPI.get("/api/regions/")).data;
export const getAdminLocations = async () =>
  (await adminAPI.get("/api/locations/")).data;

export const createAdminDestination = async (payload) =>
  (await adminAPI.post("/api/destinations/", payload)).data;
export const updateAdminDestination = async (id, payload) =>
  (await adminAPI.put(`/api/destinations/${id}/`, payload)).data;
export const deleteAdminDestination = async (id) =>
  adminAPI.delete(`/api/destinations/${id}/`);

export const uploadDestinationImages = async (destinationId, files) => {
  const formData = new FormData();

  formData.append("destination", destinationId);

  files.forEach((file) => {
    formData.append("images", file);
  });

  return (
    await adminAPI.post("/api/destination-images/", formData, {
      headers: {
        "Content-Type": "multipart/form-data",
      },
    })
  ).data;
};

export const deleteDestinationImage = async (imageId) =>
  adminAPI.delete(`/api/destination-images/${imageId}/`);

export default adminAPI;

// ---------------- LOCATIONS ----------------

export const createAdminLocation = async (payload) =>
  (await adminAPI.post("/api/locations/", payload)).data;

export const updateAdminLocation = async (id, payload) =>
  (await adminAPI.put(`/api/locations/${id}/`, payload)).data;

export const deleteAdminLocation = async (id) =>
  adminAPI.delete(`/api/locations/${id}/`);

// ---------------- HOTELS ----------------

export const getAdminHotels = async () => (await adminAPI.get("/api/hotels/")).data;

export const createAdminHotel = async (payload) =>
  (await adminAPI.post("/api/hotels/", payload)).data;

export const updateAdminHotel = async (id, payload) =>
  (await adminAPI.put(`/api/hotels/${id}/`, payload)).data;

export const deleteAdminHotel = async (id) => adminAPI.delete(`/api/hotels/${id}/`);

export const uploadHotelImages = async (hotelId, files) => {
  const formData = new FormData();
  formData.append("hotel", hotelId);

  files.forEach((file) => {
    formData.append("images", file);
  });

  return (
    await adminAPI.post("/api/hotel-images/", formData, {
      headers: { "Content-Type": "multipart/form-data" },
    })
  ).data;
};

export const deleteHotelImage = async (imageId) =>
  adminAPI.delete(`/api/hotel-images/${imageId}/`);

// ---------------- REGIONS ----------------

export const createAdminRegion = async (payload) =>
  (await adminAPI.post("/api/regions/", payload)).data;

export const updateAdminRegion = async (id, payload) =>
  (await adminAPI.put(`/api/regions/${id}/`, payload)).data;

export const deleteAdminRegion = async (id) =>
  adminAPI.delete(`/api/regions/${id}/`);

// ---------------- HOTEL CONTACT INFO ----------------

export const getAdminContactInfos = async (hotelId) =>
  (
    await adminAPI.get("/api/contact-info/", {
      params: hotelId ? { hotel: hotelId } : {},
    })
  ).data;

export const createAdminContactInfo = async (payload) =>
  (await adminAPI.post("/api/contact-info/", payload)).data;

export const updateAdminContactInfo = async (id, payload) =>
  (await adminAPI.put(`/api/contact-info/${id}/`, payload)).data;

export const deleteAdminContactInfo = async (id) =>
  adminAPI.delete(`/api/contact-info/${id}/`);

// ---------------- ROOM TYPES ----------------

export const getAdminRoomTypes = async () =>
  (await adminAPI.get("/api/room-types/")).data;

export const createAdminRoomType = async (payload) =>
  (await adminAPI.post("/api/room-types/", payload)).data;

// ---------------- HOTEL AVAILABLE ROOMS ----------------

export const getAdminAvailableRooms = async (hotelId) =>
  (
    await adminAPI.get("/api/hotel-available-rooms/", {
      params: hotelId ? { hotel: hotelId } : {},
    })
  ).data;

export const createAdminAvailableRoom = async (payload) =>
  (await adminAPI.post("/api/hotel-available-rooms/", payload)).data;

export const updateAdminAvailableRoom = async (id, payload) =>
  (await adminAPI.put(`/api/hotel-available-rooms/${id}/`, payload)).data;

export const deleteAdminAvailableRoom = async (id) =>
  adminAPI.delete(`/api/hotel-available-rooms/${id}/`);

// ---------------- ADMIN BOOKINGS ----------------

export const getAdminBookings = async () =>
  (await adminAPI.get("/api/admin/bookings/")).data;

export const updateAdminBookingStatus = async (id, status) =>
  (
    await adminAPI.patch(`/api/admin/bookings/${id}/status/`, {
      status,
    })
  ).data;



// ---------------- ROOM TYPES ----------------


export const updateAdminRoomType = async (id, payload) =>
  (await adminAPI.put(`/api/room-types/${id}/`, payload)).data;

export const deleteAdminRoomType = async (id) =>
  adminAPI.delete(`/api/room-types/${id}/`);


// ---------------- DESTINATION CATEGORIES ----------------
export const createAdminCategory = async (payload) => (await adminAPI.post("/api/categories/", payload)).data;
export const updateAdminCategory = async (id, payload) => (await adminAPI.put(`/api/categories/${id}/`, payload)).data;
export const deleteAdminCategory = async (id) => adminAPI.delete(`/api/categories/${id}/`);

// ---------------- EVENTS ----------------
export const getAdminEvents = async () => (await adminAPI.get("/api/events/")).data;
export const createAdminEvent = async (payload) => (await adminAPI.post("/api/events/", payload)).data;
export const updateAdminEvent = async (id, payload) => (await adminAPI.put(`/api/events/${id}/`, payload)).data;
export const deleteAdminEvent = async (id) => adminAPI.delete(`/api/events/${id}/`);

// ---------------- PLANNER TRANSPORTATION METHODS & FARES ----------------
export const getAdminTransportationMethods = async () => (await adminAPI.get("/api/transportations/methods/")).data;
export const createAdminTransportationMethod = async (payload) => (await adminAPI.post("/api/transportations/methods/", payload)).data;
export const updateAdminTransportationMethod = async (id, payload) => (await adminAPI.put(`/api/transportations/methods/${id}/`, payload)).data;
export const deleteAdminTransportationMethod = async (id) => adminAPI.delete(`/api/transportations/methods/${id}/`);
export const getAdminTransportationFares = async () => (await adminAPI.get("/api/transportations/fares/")).data;
export const createAdminTransportationFare = async (payload) => (await adminAPI.post("/api/transportations/fares/", payload)).data;
export const updateAdminTransportationFare = async (id, payload) => (await adminAPI.put(`/api/transportations/fares/${id}/`, payload)).data;
export const deleteAdminTransportationFare = async (id) => adminAPI.delete(`/api/transportations/fares/${id}/`);
