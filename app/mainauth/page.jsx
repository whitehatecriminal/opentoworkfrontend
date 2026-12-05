"use client";

import { useState, useEffect, useSyncExternalStore } from "react";
import AdminLogin from "./AdminLogin";
import AdminDashboard from "./AdminDashboard";
import {
  readAdminSession,
  writeAdminSession,
  clearAdminSession,
  subscribeAdminSession,
} from "./adminSession";

const emptySubscribe = () => () => {};

export default function MainAuthPage() {
  const mounted = useSyncExternalStore(emptySubscribe, () => true, () => false);
  const [session, setSession] = useState(readAdminSession);

  useEffect(() => {
    return subscribeAdminSession(setSession);
  }, []);

  const handleLoginSuccess = ({ token, refreshToken, admin }) => {
    setSession(writeAdminSession({ token, refreshToken, admin }));
  };

  const handleLogout = () => {
    setSession(clearAdminSession());
  };

  if (!mounted) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#FAF7F2]">
        <div className="w-8 h-8 border-3 border-orange-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!session.authenticated) {
    return <AdminLogin onLoginSuccess={handleLoginSuccess} />;
  }

  return (
    <AdminDashboard
      token={session.token}
      admin={session.admin}
      onLogout={handleLogout}
    />
  );
}
