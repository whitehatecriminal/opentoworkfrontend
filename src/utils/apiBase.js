const FALLBACK_BACKEND_URL = "https://opentowork-81ic.onrender.com";

export const sanitizeUrl = (url) => (url ? url.trim().replace(/\/+$/, "") : "");

/**
 * Returns "" in browser environments so all API requests go through Next.js
 * same-origin rewrites (/api/v1/:path*), ensuring HTTP-only cookies work as
 * first-party cookies in production without cross-site cookie blocking.
 */
export const getApiRoot = () => {
  if (typeof window !== "undefined") {
    return "";
  }
  const rawBaseUrl =
    process.env.NEXT_PUBLIC_BASE_URL ||
    process.env.NEXT_BASE_URL ||
    FALLBACK_BACKEND_URL;
  return sanitizeUrl(rawBaseUrl);
};

export const buildApiBaseUrl = (prefix) => `${getApiRoot()}${prefix}`;
