import axios from "axios";

const profileAPI = axios.create({
  baseURL: `${import.meta.env.VITE_API_URL || ""}/api/accounts`
});

profileAPI.interceptors.request.use((config) => {
  const token = localStorage.getItem("accessToken");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

export const getMyProfile = async () => {
  const response = await profileAPI.get("/me/");
  return response.data;
};

export const updateMyProfile = async (profileData) => {
  const formData = new FormData();

  Object.entries(profileData).forEach(([key, value]) => {
    if (value !== undefined && value !== null) formData.append(key, value);
  });

  const response = await profileAPI.patch("/me/", formData);
  return response.data;
};

export default profileAPI;
