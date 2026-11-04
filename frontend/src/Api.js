import axios from "axios";

// Base API configuration with environment variable support and default fallback
const API_BASE_URL = process.env.REACT_APP_API_URL || "http://localhost:5000/api";

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    "Content-Type": "application/json",
    Accept: "application/json",
  },
  timeout: 15000,
});

// Request interceptor: attach auth token if available
api.interceptors.request.use(
  (config) => {
    try {
      const savedUser = sessionStorage.getItem("eazyworld_user") || localStorage.getItem("eazyworld_user");
      if (savedUser) {
        const user = JSON.parse(savedUser);
        if (user && user.token) {
          config.headers.Authorization = `Bearer ${user.token}`;
        }
      }
    } catch (e) {
      // Ignore JSON parse errors
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor: graceful error logging
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.code === "ECONNABORTED") {
      console.error("[API Error] Request timeout: Backend at " + API_BASE_URL + " took too long to respond.");
    } else if (!error.response) {
      console.error("[API Error] Network unreachable: Ensure Flask backend is running on http://localhost:5000.");
    }
    return Promise.reject(error);
  }
);

export default api;
