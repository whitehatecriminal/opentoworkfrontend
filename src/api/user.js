import axios from "axios";
import { setupAuthInterceptors, authApi } from "@/src/store/authstore";

const rawBaseUrl =
  process.env.NEXT_PUBLIC_BASE_URL ||
  process.env.NEXT_BASE_URL ||
  "https://opentowork-81ic.onrender.com";

const sanitizeUrl = (url) => (url ? url.trim().replace(/\/+$/, "") : "");
const baseURL = `${sanitizeUrl(rawBaseUrl)}/api/v1/user`;

const endpoints = axios.create({
  baseURL,
  withCredentials: true,
  headers: {
    "Content-Type": "application/json",
  },
});

// Automatically attach Bearer token and handle automatic 401 refresh token
setupAuthInterceptors(endpoints);

const Dashboard = async () => {
  const response = await endpoints.get("/dashboard");
  return response.data;
};

/**
 * Update user profile details (name, phone, profile picture)
 * Endpoint: /api/v1/auth/updateuser
 * @param {FormData} formData - Contains name, phone, and optional profile image under field "profile"
 */
const updateUserProfile = async (formData) => {
  const response = await authApi.post("/updateuser", formData, {
    headers: {
      "Content-Type": "multipart/form-data",
    },
  });
  return response.data;
};

/**
 * Change user password
 * Endpoint: /api/v1/auth/changepassword
 * @param {{ currentPassword: string, newPassword: string }} payload
 */
const changeUserPassword = async (payload) => {
  const response = await authApi.post("/changepassword", payload);
  return response.data;
};

export { endpoints, Dashboard, updateUserProfile, changeUserPassword };
