import axios from "axios";

// const API_URL = "http://127.0.0.1:8000/api";
const API_URL = `${import.meta.env.VITE_API_URL || ""}/api`;

// Get all packages
const getPackages = async (url = `${API_URL}/packages/`) => {
    return await axios.get(url);
};

// Get package by ID
const getPackageById = async (id) => {
    return await axios.get(`${API_URL}/packages/${id}/`);
};

const packageAPI = {
    getPackages,
    getPackageById,
};

export default packageAPI;