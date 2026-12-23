import axios from "axios";

const api = axios.create({
  baseURL: (
    import.meta.env.VITE_API_URL || ""
  ).replace(/\/$/, ""),
  timeout: 60000,
});

api.interceptors.request.use((config) => {
  const token =
    localStorage.getItem("accessToken") ||
    localStorage.getItem("access") ||
    localStorage.getItem("token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const data = error.response?.data;
    const rawMessage =
      data?.message ||
      data?.detail ||
      data?.errors ||
      (typeof data === "string" ? data : null) ||
      error.message ||
      "Request failed";

    const message =
      typeof rawMessage === "string"
        ? rawMessage
        : Object.values(rawMessage || {})
            .flat(Infinity)
            .filter(Boolean)
            .join(" ") || "Request failed";

    return Promise.reject(new Error(message));
  },
);

export const planningAPI = {
  regions: () => api.get("/api/regions/"),

  locations: () => api.get("/api/locations/"),
  catalogue: (params) => api.get("/api/ai-planner/catalogue/", { params }),
  generateAI: (payload) => api.post("/api/ai-planner/generate/", payload),
  createManual: (payload) => api.post("/api/ai-planner/manual/", payload),
  previewRoute: (destinationIds, routingProfile) =>
    api.post("/api/ai-planner/routing/route/", {
      destination_ids: destinationIds,
      routing_profile: routingProfile,
    }),
  optimize: (destinationIds, routingProfile) =>
    api.post("/api/ai-planner/routing/optimize/", {
      destination_ids: destinationIds,
      routing_profile: routingProfile,
    }),
  matrix: (destinationIds, routingProfile) =>
    api.post("/api/ai-planner/routing/matrix/", {
      destination_ids: destinationIds,
      routing_profile: routingProfile,
    }),
  plans: () => api.get("/api/ai-planner/plans/"),
  plan: (id) => api.get(`/api/ai-planner/plans/${id}/`),
  deletePlan: (id) => api.delete(`/api/ai-planner/plans/${id}/`),
};

export const mediaUrl = (url) => {
  if (!url) return "";
  if (/^(https?:)?\/\//i.test(url) || url.startsWith("data:")) return url;
  const base = (
    import.meta.env.VITE_API_BASE_URL || "http://127.0.0.1:8000"
  ).replace(/\/$/, "");
  return `${base}${url.startsWith("/") ? "" : "/"}${url}`;
};
