
import axios from "axios";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:8000/api",
  headers: {
    "Content-Type": "application/json",
  },
});

// Attach JWT token to every request
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem("token");

    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    return config;
  },
  (error) => Promise.reject(error)
);

// Normalize backend responses for frontend
api.interceptors.response.use(
  (response) => {
    const url = response.config.url || "";
    const method = response.config.method?.toLowerCase();

    // GET all habits
    if (url === "/habits" && method === "get") {
      response.data = response.data.habits || [];
    }

    // CREATE or UPDATE habit
    else if (
      (url === "/habits" && method === "post") ||
      (url.startsWith("/habits/") && method === "put")
    ) {
      response.data = response.data.habit || response.data;
    }

    // GET today's logs
    else if (url === "/logs/today" && method === "get") {
      response.data = response.data.logs || [];
    }

    // GET logs within date range
    else if (url === "/logs/range" && method === "get") {
      response.data = response.data.logs || [];
    }

    // CREATE completion log
    else if (url === "/logs" && method === "post") {
      response.data = response.data.log || response.data;
    }

    return response;
  },

  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem("token");
      localStorage.removeItem("user");

      const path = window.location.pathname;

      if (path !== "/login" && path !== "/register" && path !== "/") {
        window.location.href = "/login";
      }
    }

    return Promise.reject(error);
  }
);

export default api;
