import {
  ADMIN_SESSION_KEY,
  ADMIN_SESSION_EVENT,
  readStoredAdminSession,
  writeStoredAdminSession,
  clearStoredAdminSession,
} from "@/src/api/admin";

export { ADMIN_SESSION_KEY, ADMIN_SESSION_EVENT };

export const readAdminSession = readStoredAdminSession;
export const writeAdminSession = writeStoredAdminSession;
export const clearAdminSession = clearStoredAdminSession;

export function subscribeAdminSession(callback) {
  if (typeof window === "undefined") return () => {};
  const handler = () => callback(readStoredAdminSession());
  window.addEventListener(ADMIN_SESSION_EVENT, handler);
  window.addEventListener("storage", handler);
  return () => {
    window.removeEventListener(ADMIN_SESSION_EVENT, handler);
    window.removeEventListener("storage", handler);
  };
}
