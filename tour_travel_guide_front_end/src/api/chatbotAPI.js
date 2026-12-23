
import axios from "axios";


const API_URL = `${import.meta.env.VITE_API_URL || ""}/api`;

const chatbotAPI = axios.create({
    baseURL: API_URL,
    headers: {
        "Content-Type": "application/json",
    },
    timeout: 65000,
});

// Attach the access token when available.
chatbotAPI.interceptors.request.use((config) => {
    const token = localStorage.getItem("accessToken");

    if (token) {
        config.headers.Authorization = `Bearer ${token}`;
    }

    return config;
});

// Refresh expired JWT and retry the original request.
chatbotAPI.interceptors.response.use(
    (response) => response,

    async (error) => {
        const originalRequest = error.config;

        if (
            error.response?.status !== 401 ||
            !originalRequest ||
            originalRequest._retry
        ) {
            return Promise.reject(error);
        }

        originalRequest._retry = true;

        const refreshToken =
            localStorage.getItem("refreshToken");

        if (refreshToken) {
            try {
                const refreshResponse = await axios.post(
                    `${API_URL}/accounts/token/refresh/`,
                    {
                        refresh: refreshToken,
                    },
                    {
                        headers: {
                            "Content-Type": "application/json",
                        },
                    }
                );

                const newAccessToken =
                    refreshResponse.data.access;

                localStorage.setItem(
                    "accessToken",
                    newAccessToken
                );

                originalRequest.headers =
                    originalRequest.headers || {};

                originalRequest.headers.Authorization =
                    `Bearer ${newAccessToken}`;

                return chatbotAPI(originalRequest);

            } catch (refreshError) {
                console.warn(
                    "JWT refresh failed. Continuing as guest."
                );
            }
        }

        // Expired or invalid login: fall back to guest access.
        localStorage.removeItem("accessToken");
        localStorage.removeItem("refreshToken");
        localStorage.removeItem("user");

        if (originalRequest.headers) {
            delete originalRequest.headers.Authorization;
        }

        return chatbotAPI(originalRequest);
    }
);

// Create a database chat session.
export const createChatSession = async () => {
    const response = await chatbotAPI.post(
        "/chatbot/sessions/",
        {}
    );

    return response.data.session;
};

// Restore saved conversation.
export const getChatHistory = async (sessionId) => {
    const response = await chatbotAPI.get(
        `/chatbot/sessions/${sessionId}/messages/`
    );

    return response.data;
};

// Retrieve previous conversations.
export const listChatSessions = async () => {
    const response = await chatbotAPI.get(
        "/chatbot/sessions/"
    );

    return response.data.sessions;
};

// Send message to AI.
export const sendChatMessage = async (
    message,
    sessionId
) => {
    const response = await chatbotAPI.post(
        "/chatbot/chat/",
        {
            message,
            session_id: sessionId,
        }
    );
    
    return response.data;

};

export default chatbotAPI;
