import axios from "axios";

// Use environment variable if available, otherwise fallback to backend port 5000
const API_BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

const client = axios.create({
  baseURL: API_BASE_URL,
});

client.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

const persistTokenFromResponse = (response) => {
  const token = response.data?.token;
  if (token) {
    localStorage.setItem("token", token);
  }

  return response;
};

client.interceptors.response.use(persistTokenFromResponse, (error) => {
  if (error.response?.status === 401 && localStorage.getItem("token")) {
    localStorage.removeItem("token");
    window.location.assign("/login");
  }
  
  // Helpful debug log if the server is unreachable (e.g., wrong port or backend down)
  if (!error.response) {
    console.error(`[API Error] Could not reach the server at ${API_BASE_URL}. Is the backend running?`);
  }

  return Promise.reject(error);
});

export default client;