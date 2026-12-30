import axios from "axios";

// Use environment variable if available, otherwise fallback to backend port 5000
const API_BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

const adminClient = axios.create({
  baseURL: API_BASE_URL
});

// Request Interceptor: Attach the admin token to every request
adminClient.interceptors.request.use((config) => {
  const token = localStorage.getItem("adminToken");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Response Interceptor: Save new tokens and handle errors
adminClient.interceptors.response.use(
  (response) => {
    const token = response.data?.token;
    if (token) {
      localStorage.setItem("adminToken", token);
    }
    return response;
  },
  (error) => {
    // If the admin token is invalid/expired, clear it and redirect to admin login
    if (error.response?.status === 401 && localStorage.getItem("adminToken")) {
      localStorage.removeItem("adminToken");
      // Adjust "/admin/login" if your admin login route is different
      window.location.assign("/admin/login"); 
    }

    // Helpful debug log if the backend is unreachable
    if (!error.response) {
      console.error(`[Admin API Error] Could not reach the server at ${API_BASE_URL}. Is the backend running?`);
    }

    return Promise.reject(error);
  }
);

// API Endpoints
export const adminLogin = (data) => adminClient.post("/admin/login", data);
export const getAdminDashboard = () => adminClient.get("/admin/dashboard");
export const updateWithdrawalStatus = (id, data) => adminClient.patch(`/admin/withdrawals/${id}`, data);