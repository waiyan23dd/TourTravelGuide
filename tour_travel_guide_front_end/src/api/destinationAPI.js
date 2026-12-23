
import axios from "axios";
  /*127.0.0.1:8000 */
// const API_URL = "http://127.0.0.1:8000/api";
const API_URL = `${import.meta.env.VITE_API_URL || ""}/api`;

export const getDestinations = async () => {
    return axios.get(`${API_URL}/destinations/`);
    
};
export const getDestinationById = async (id) => {
    return await axios.get(`${API_URL}/destinations/${id}/`);
};