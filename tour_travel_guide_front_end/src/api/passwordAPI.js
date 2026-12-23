// import axios from "axios";

// const API_URL = "http://127.0.0.1:8000/api";

// const getAuthConfig = () => {
//   const token = localStorage.getItem("accessToken");

//   return {
//     headers: {
//       Authorization: `Bearer ${token}`,
//       "Content-Type": "application/json",
//       Accept: "application/json",
//     },
//   };
// };

// // ==========================================
// // PASSWORD RESET - PUBLIC
// // ==========================================

// export const sendPasswordResetOTP = async (email) => {
//   const response = await axios.post(`${API_URL}/reset-password/send-otp/`, {
//     email,
//   });

//   return response.data;
// };

// export const confirmPasswordReset = async (data) => {
//   const response = await axios.post(`${API_URL}/reset-password/confirm/`, data);

//   return response.data;
// };

// // ==========================================
// // PASSWORD CHANGE - AUTHENTICATED
// // ==========================================

// export const sendPasswordChangeOTP = async () => {
//   const response = await axios.post(
//     `${API_URL}/change-password/send-otp/`,
//     {},
//     getAuthConfig(),
//   );

//   return response.data;
// };

// export const confirmPasswordChange = async (data) => {
//   const response = await axios.post(
//     `${API_URL}/change-password/confirm/`,
//     data,
//     getAuthConfig(),
//   );

//   return response.data;
// };


import axios from "axios";

// const API_URL =
  // import.meta.env.VITE_API_URL || "http://127.0.0.1:8000/api/accounts";

  const API_URL = `${import.meta.env.VITE_API_URL || ""}/api/accounts`;
const getAuthConfig = () => {
  const token = localStorage.getItem("accessToken");

  return {
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
      Accept: "application/json",
    },
  };
};

// Password reset: public endpoints
export const sendPasswordResetOTP = async (email) => {
  const response = await axios.post(
    `${API_URL}/reset-password/send-otp/`,
    { email }
  );

  return response.data;
};

export const confirmPasswordReset = async (data) => {
  const response = await axios.post(
    `${API_URL}/reset-password/confirm/`,
    data
  );

  return response.data;
};

// Password change: authenticated endpoints
export const sendPasswordChangeOTP = async () => {
  const response = await axios.post(
    `${API_URL}/change-password/send-otp/`,
    {},
    getAuthConfig()
  );

  return response.data;
};

export const confirmPasswordChange = async (data) => {
  const response = await axios.post(
    `${API_URL}/change-password/confirm/`,
    data,
    getAuthConfig()
  );

  return response.data;
};