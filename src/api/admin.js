import axios from "axios";

const rawBaseUrl =
  process.env.NEXT_PUBLIC_BASE_URL ||
  process.env.NEXT_BASE_URL ||
  "https://opentowork-81ic.onrender.com";

const sanitizeUrl = (url) => (url ? url.trim().replace(/\/+$/, "") : "");
const baseURL = `${sanitizeUrl(rawBaseUrl)}/api/v1/admin`;

export const ADMIN_SESSION_KEY = "admin_auth_session";
export const ADMIN_SESSION_EVENT = "admin-session-changed";

export function readStoredAdminSession() {
  if (typeof window === "undefined") {
    return { authenticated: false, token: null, refreshToken: null, admin: null };
  }
  try {
    const raw = window.sessionStorage.getItem(ADMIN_SESSION_KEY);
    if (!raw) {
      return { authenticated: false, token: null, refreshToken: null, admin: null };
    }
    const parsed = JSON.parse(raw);
    return {
      authenticated: Boolean(parsed?.authenticated),
      token: parsed?.token || null,
      refreshToken: parsed?.refreshToken || null,
      admin: parsed?.admin || null,
    };
  } catch {
    return { authenticated: false, token: null, refreshToken: null, admin: null };
  }
}

export function writeStoredAdminSession({ token, refreshToken, admin }) {
  const nextSession = {
    authenticated: true,
    token: token || null,
    refreshToken: refreshToken || null,
    admin: admin || null,
  };
  if (typeof window !== "undefined") {
    try {
      window.sessionStorage.setItem(ADMIN_SESSION_KEY, JSON.stringify(nextSession));
      window.dispatchEvent(new Event(ADMIN_SESSION_EVENT));
    } catch {
      // Ignore storage write errors
    }
  }
  return nextSession;
}

export function clearStoredAdminSession() {
  const empty = { authenticated: false, token: null, refreshToken: null, admin: null };
  if (typeof window !== "undefined") {
    try {
      window.sessionStorage.removeItem(ADMIN_SESSION_KEY);
      window.dispatchEvent(new Event(ADMIN_SESSION_EVENT));
    } catch {
      // Ignore storage remove errors
    }
  }
  return empty;
}

export const adminEndpoints = axios.create({
  baseURL,
  withCredentials: true,
  headers: {
    "Content-Type": "application/json",
  },
});

const buildAuthConfig = (token) => {
  const effectiveToken = token || readStoredAdminSession().token;
  return effectiveToken
    ? {
        headers: {
          Authorization: effectiveToken.startsWith("Bearer ")
            ? effectiveToken
            : `Bearer ${effectiveToken}`,
        },
      }
    : undefined;
};

// Concurrency queue for admin token refresh
let isAdminRefreshing = false;
let adminFailedQueue = [];

const processAdminQueue = (error, token = null) => {
  adminFailedQueue.forEach((prom) => {
    if (error) {
      prom.reject(error);
    } else {
      prom.resolve(token);
    }
  });
  adminFailedQueue = [];
};

// Attach latest admin token automatically on outgoing requests
adminEndpoints.interceptors.request.use(
  (config) => {
    const token = readStoredAdminSession().token;
    if (token && !config.headers.Authorization) {
      config.headers.Authorization = token.startsWith("Bearer ")
        ? token
        : `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Automatically call POST /api/v1/admin/refresh-token when admin token expires
adminEndpoints.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    const status = error.response?.status;
    const errorMsg = String(
      error.response?.data?.message ||
        error.response?.data?.error ||
        error.message ||
        ""
    ).toLowerCase();

    const isTokenExpired =
      status === 401 ||
      (status === 403 &&
        (errorMsg.includes("expired") ||
          errorMsg.includes("token") ||
          errorMsg.includes("unauthorized"))) ||
      errorMsg.includes("jwt expired") ||
      errorMsg.includes("token expired") ||
      errorMsg.includes("invalid access token") ||
      errorMsg.includes("invalid token");

    if (
      isTokenExpired &&
      originalRequest &&
      !originalRequest._retry &&
      !originalRequest.url?.includes("/login") &&
      !originalRequest.url?.includes("/refresh-token")
    ) {
      if (isAdminRefreshing) {
        return new Promise((resolve, reject) => {
          adminFailedQueue.push({ resolve, reject });
        })
          .then((newToken) => {
            if (newToken) {
              originalRequest.headers.Authorization = newToken.startsWith("Bearer ")
                ? newToken
                : `Bearer ${newToken}`;
            } else {
              delete originalRequest.headers.Authorization;
            }
            return adminEndpoints(originalRequest);
          })
          .catch((err) => Promise.reject(err));
      }

      originalRequest._retry = true;
      isAdminRefreshing = true;

      try {
        const currentSession = readStoredAdminSession();
        const refreshBody = currentSession.refreshToken
          ? { refreshToken: currentSession.refreshToken }
          : {};

        const response = await axios.post(
          `${baseURL}/refresh-token`,
          refreshBody,
          { withCredentials: true }
        );

        const data = response.data;
        const newToken =
          data?.token ||
          data?.accessToken ||
          data?.data?.token ||
          data?.data?.accessToken ||
          null;
        const newRefreshToken =
          data?.refreshToken ||
          data?.data?.refreshToken ||
          currentSession.refreshToken ||
          null;

        writeStoredAdminSession({
          token: newToken,
          refreshToken: newRefreshToken,
          admin: currentSession.admin,
        });

        processAdminQueue(null, newToken);

        if (newToken) {
          originalRequest.headers.Authorization = newToken.startsWith("Bearer ")
            ? newToken
            : `Bearer ${newToken}`;
        } else {
          delete originalRequest.headers.Authorization;
        }

        return adminEndpoints(originalRequest);
      } catch (refreshError) {
        processAdminQueue(refreshError, null);
        clearStoredAdminSession();
        return Promise.reject(refreshError);
      } finally {
        isAdminRefreshing = false;
      }
    }

    return Promise.reject(error);
  }
);

/**
 * Admin Login
 * POST /api/v1/admin/login
 * @param {{ email: string, password: string }} payload
 */
export const adminLogin = async (payload) => {
  const response = await adminEndpoints.post("/login", payload);
  return response.data;
};

/**
 * Refresh Admin Access Token
 * POST /api/v1/admin/refresh-token
 */
export const refreshAdminToken = async () => {
  const currentSession = readStoredAdminSession();
  const refreshBody = currentSession.refreshToken
    ? { refreshToken: currentSession.refreshToken }
    : {};
  const response = await axios.post(
    `${baseURL}/refresh-token`,
    refreshBody,
    { withCredentials: true }
  );
  return response.data;
};

/**
 * Fetch Admin Dashboard data
 * GET /api/v1/admin/dashboard
 * @param {string} [token]
 */
export const getAdminDashboard = async (token) => {
  const response = await adminEndpoints.get("/dashboard", buildAuthConfig(token));
  return response.data;
};

/**
 * Create a new category
 * POST /api/v1/admin/categories
 * @param {{ name: string }} payload
 * @param {string} [token]
 */
export const createAdminCategory = async (payload, token) => {
  const response = await adminEndpoints.post(
    "/categories",
    payload,
    buildAuthConfig(token)
  );
  return response.data;
};

/**
 * Update an existing category
 * PUT /api/v1/admin/categories/:id
 * @param {string} id
 * @param {{ name: string }} payload
 * @param {string} [token]
 */
export const updateAdminCategory = async (id, payload, token) => {
  const response = await adminEndpoints.put(
    `/categories/${id}`,
    payload,
    buildAuthConfig(token)
  );
  return response.data;
};

/**
 * Delete a category
 * DELETE /api/v1/admin/categories/:id
 * @param {string} id
 * @param {string} [token]
 */
export const deleteAdminCategory = async (id, token) => {
  const response = await adminEndpoints.delete(
    `/categories/${id}`,
    buildAuthConfig(token)
  );
  return response.data;
};
