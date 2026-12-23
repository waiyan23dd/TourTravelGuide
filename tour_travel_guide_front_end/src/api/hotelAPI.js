import axios from "axios";

/* backend api */
// const API_URL = "http://127.0.0.1:8000/api";
const API_URL = `${import.meta.env.VITE_API_URL || ""}/api`;

// get all hotels
export const getAllhotels = async () => {
    return axios.get(`${API_URL}/hotels/`);
};

// get hotel by id
export const getHotelById = async (id) => {
    return axios.get(`${API_URL}/hotels/${id}/`);
};