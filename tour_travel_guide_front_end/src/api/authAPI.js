import axios from "axios";

// const API_URL = "http://127.0.0.1:8000/api/accounts";
const API_URL = `${import.meta.env.VITE_API_URL || ""}/api/accounts`;
const authAPI = axios.create({
    baseURL: API_URL,
    headers: {
        "Content-Type": "application/json",
    },
});

// attach access token to protected requests
authAPI.interceptors.request.use(
    (config) => {
        const isLoginRequest = config.url?.includes("/login/");
        const isRegisterRequest = config.url?.includes("/register/");

        if (isLoginRequest || isRegisterRequest) {
            delete config.headers.Authorization;
            return config;
        }

        const token = localStorage.getItem("accessToken");

        if (token) {
            config.headers.Authorization = `Bearer ${token}`;
        }

        return config;
    },
    (error) => Promise.reject(error)
);

// automatically refresh expired access tokens
authAPI.interceptors.response.use(
    (response) => response,
    async (error) => {
        const originalRequest = error.config;

        if (
            error.response?.status === 401 &&
            originalRequest &&
            !originalRequest._retry &&
            !originalRequest.url?.includes("/login/") &&
            !originalRequest.url?.includes("/register/")
        ) {
            originalRequest._retry = true;

            const refreshToken = localStorage.getItem("refreshToken");

            if (!refreshToken) {
                logoutUser();
                window.location.href = "/login";
                return Promise.reject(error);
            }

            try {
                const response = await axios.post(
                    "http://127.0.0.1:8000/api/token/refresh/",
                    {
                        refresh: refreshToken,
                    }
                );

                const newAccessToken = response.data.access;

                localStorage.setItem("accessToken", newAccessToken);

                if (response.data.refresh) {
                    localStorage.setItem(
                        "refreshToken",
                        response.data.refresh
                    );
                }

                originalRequest.headers.Authorization =
                    `Bearer ${newAccessToken}`;

                return authAPI(originalRequest);

            } catch (refreshError) {
                logoutUser();
                window.location.href = "/login";

                return Promise.reject(refreshError);
            }
        }

        return Promise.reject(error);
    }
);

// register
export const registerUser = async (userData) => {
    const response = await authAPI.post("/register/", userData);
    return response.data;
};

// login
export const loginUser = async (loginData) => {
    const response = await authAPI.post("/login/", loginData);

    const { access, refresh, user } = response.data;

    localStorage.setItem("accessToken", access);
    localStorage.setItem("refreshToken", refresh);
    localStorage.setItem("user", JSON.stringify(user));

    return response.data;
};

// logout
export const logoutUser = () => {
    localStorage.removeItem("accessToken");
    localStorage.removeItem("refreshToken");
    localStorage.removeItem("user");
};

// get access token
export const getAccessToken = () => {
    return localStorage.getItem("accessToken");
};

export default authAPI;