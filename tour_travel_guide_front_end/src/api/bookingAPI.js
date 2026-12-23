import authAPI from "./authAPI";
const API_URL = `${import.meta.env.VITE_API_URL || ""}/api`;
export const createBooking = async (bookingData) => {
    const response = await authAPI.post(
        `${API_URL}/bookings/`,
        bookingData
    );

    return response.data;
};

export const getBookings = async () => {
    const response = await authAPI.get(
        `${API_URL}/bookings/`
    );

    return response.data;
};

export const getBookingById = async (bookingId) => {
    const response = await authAPI.get(
        `${API_URL}/bookings/${bookingId}/`
    );

    return response.data;
};

export const cancelBooking = async (bookingId) => {
    const response = await authAPI.delete(
        `${API_URL}/bookings/${bookingId}/`
    );

    return response.data;
};