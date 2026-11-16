import axios from "axios";
import { setupAuthInterceptors } from "@/src/store/authstore";

const rawBaseUrl =
  process.env.NEXT_PUBLIC_BASE_URL ||
  process.env.NEXT_BASE_URL ||
  "https://opentowork-81ic.onrender.com";

const sanitizeUrl = (url) => (url ? url.trim().replace(/\/+$/, "") : "");
const baseURL = `${sanitizeUrl(rawBaseUrl)}/api/v1/category`;

export const categoryEndpoints = axios.create({
  baseURL,
  withCredentials: true,
  headers: {
    "Content-Type": "application/json",
  },
});

// Automatically handle authorization headers and silent 401 refresh token retry
setupAuthInterceptors(categoryEndpoints);

/**
 * Fetch all categories from /api/v1/category
 * GET /api/v1/category
 * @returns {Promise<any>}
 */
export const getCategories = async () => {
  const response = await categoryEndpoints.get("/");
  return response.data;
};

