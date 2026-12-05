"use client";

import { useMemo } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { getAdminDashboard } from "@/src/api/admin";
import { extractErrorMessage } from "@/src/store/authstore";
import {
  Shield,
  RefreshCw,
  LogOut,
  Users,
  Briefcase,
  FileText,
  Layers,
  Activity,
  AlertCircle,
  Loader2,
} from "lucide-react";

function formatLabel(key) {
  return String(key)
    .replace(/([A-Z])/g, " $1")
    .replace(/[_-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

function formatCellValue(val) {
  if (val === null || val === undefined) return "—";
  if (typeof val === "boolean") return val ? "Yes" : "No";
  if (typeof val === "number") return val.toLocaleString();
  if (typeof val === "string") {
    if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(val)) {
      const d = new Date(val);
      if (!isNaN(d.getTime())) {
        return d.toLocaleDateString("en-US", {
          year: "numeric",
          month: "short",
          day: "numeric",
        });
      }
    }
    return val;
  }
  if (typeof val === "object") {
    return val.name || val.title || val.email || val.label || val.id || JSON.stringify(val);
  }
  return String(val);
}

function pickStatIcon(key) {
  const lower = String(key).toLowerCase();
  if (lower.includes("user") || lower.includes("worker") || lower.includes("client")) {
    return Users;
  }
  if (lower.includes("work") || lower.includes("job") || lower.includes("project")) {
    return Briefcase;
  }
  if (lower.includes("application") || lower.includes("bid")) {
    return FileText;
  }
  if (lower.includes("categor")) {
    return Layers;
  }
  return Activity;
}

export default function AdminDashboard({ token, admin, onLogout }) {
  const {
    data: dashboardResponse,
    isLoading,
    isFetching,
    isError,
    error,
    refetch,
  } = useQuery({
    queryKey: ["adminDashboard"],
    queryFn: () => getAdminDashboard(token),
    retry: false,
  });

  const { statsEntries, tableSections, adminInfo } = useMemo(() => {
    const raw = dashboardResponse?.data ?? dashboardResponse ?? {};
    const info = raw?.admin || raw?.profile || admin || null;

    const stats = [];
    const tables = [];

    const collectEntries = (obj, prefix = "") => {
      if (!obj || typeof obj !== "object" || Array.isArray(obj)) return;

      for (const [key, value] of Object.entries(obj)) {
        if (["admin", "profile", "message", "statusCode", "success"].includes(key)) {
          continue;
        }

        if (Array.isArray(value)) {
          tables.push({
            key,
            title: formatLabel(prefix ? `${prefix} ${key}` : key),
            rows: value,
          });
        } else if (value !== null && typeof value === "object") {
          collectEntries(
            value,
            ["stats", "counts", "overview", "summary", "metrics"].includes(
              key.toLowerCase()
            )
              ? ""
              : key
          );
        } else if (typeof value === "number" || typeof value === "string") {
          stats.push({
            key: prefix ? `${prefix}_${key}` : key,
            label: formatLabel(prefix ? `${prefix} ${key}` : key),
            value,
          });
        }
      }
    };

    collectEntries(raw);

    return {
      statsEntries: stats,
      tableSections: tables,
      adminInfo: info,
    };
  }, [dashboardResponse, admin]);

  const adminDisplayName = adminInfo?.name || adminInfo?.email || "Administrator";

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF7F2] text-[#1C1917]">
      {/* Top Bar */}
      <header className="sticky top-0 z-40 w-full bg-[#FAF7F2]/90 backdrop-blur-md border-b border-[#E5DDD0]/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-18 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-orange-50 border border-orange-200 text-[#EA580C] flex items-center justify-center">
              <Shield className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-lg sm:text-xl font-bold font-[family-name:var(--font-playfair)] text-[#1C1917] leading-tight">
                Admin Dashboard
              </h1>
              <p className="text-xs text-stone-500 truncate max-w-[180px] sm:max-w-xs">
                {adminDisplayName}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-2.5">
            <Link
              href="/mainauth/categories"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white hover:bg-[#F4EFE6] border border-[#E5DDD0] !text-stone-700 text-xs sm:text-sm font-semibold shadow-2xs transition-colors no-underline"
            >
              <Layers className="w-4 h-4 text-[#EA580C]" />
              <span>Categories</span>
            </Link>

            <button
              type="button"
              onClick={() => refetch()}
              disabled={isFetching}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white hover:bg-[#F4EFE6] border border-[#E5DDD0] text-stone-700 text-xs sm:text-sm font-semibold shadow-2xs transition-colors cursor-pointer disabled:opacity-60"
            >
              <RefreshCw
                className={`w-4 h-4 text-[#EA580C] ${isFetching ? "animate-spin" : ""}`}
              />
              <span className="hidden sm:inline">Refresh</span>
            </button>

            <button
              type="button"
              onClick={onLogout}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#1e2329] hover:bg-slate-900 text-white text-xs sm:text-sm font-semibold shadow-xs transition-colors cursor-pointer"
            >
              <LogOut className="w-4 h-4 text-orange-400" />
              <span className="hidden sm:inline">Logout</span>
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-8">
        {/* Error State */}
        {isError && (
          <div className="p-4 rounded-2xl bg-red-50 border border-red-200 text-red-700 text-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <AlertCircle className="w-5 h-5 text-red-500 shrink-0" />
              <span className="font-medium">{extractErrorMessage(error)}</span>
            </div>
            <div className="flex items-center gap-2 self-start sm:self-auto">
              <button
                type="button"
                onClick={() => refetch()}
                className="px-4 py-1.5 rounded-xl bg-white border border-red-200 text-red-700 hover:bg-red-100 text-xs font-semibold cursor-pointer"
              >
                Retry
              </button>
              {(error?.response?.status === 401 || error?.response?.status === 403) && (
                <button
                  type="button"
                  onClick={onLogout}
                  className="px-4 py-1.5 rounded-xl bg-[#1e2329] text-white hover:bg-slate-900 text-xs font-semibold cursor-pointer"
                >
                  Sign In Again
                </button>
              )}
            </div>
          </div>
        )}

        {/* Loading State */}
        {isLoading ? (
          <div className="py-20 flex flex-col items-center justify-center gap-3 text-stone-500">
            <Loader2 className="w-8 h-8 animate-spin text-[#EA580C]" />
            <p className="text-sm font-medium">Loading admin dashboard...</p>
          </div>
        ) : (
          <>
            {/* Metrics Grid */}
            {statsEntries.length > 0 && (
              <section>
                <h2 className="text-lg font-bold text-stone-900 mb-4 font-[family-name:var(--font-playfair)]">
                  Overview Metrics
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                  {statsEntries.map((stat) => {
                    const Icon = pickStatIcon(stat.key);
                    return (
                      <div
                        key={stat.key}
                        className="bg-white rounded-2xl border border-[#E5DDD0] p-5 shadow-[0_4px_20px_rgba(0,0,0,0.03)] flex flex-col justify-between"
                      >
                        <div className="flex items-center justify-between mb-3">
                          <span className="text-xs font-semibold uppercase tracking-wider text-stone-500">
                            {stat.label}
                          </span>
                          <div className="p-2 rounded-xl bg-orange-50 border border-orange-100 text-[#EA580C]">
                            <Icon className="w-4 h-4" />
                          </div>
                        </div>
                        <div className="text-2xl sm:text-3xl font-bold text-[#1C1917] font-[family-name:var(--font-jakarta)]">
                          {typeof stat.value === "number"
                            ? stat.value.toLocaleString()
                            : stat.value}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            )}

            {/* Dynamic Table Sections */}
            {tableSections.map((section) => {
              const firstObj = section.rows.find(
                (r) => r && typeof r === "object" && !Array.isArray(r)
              );
              const columns = firstObj
                ? Object.keys(firstObj)
                    .filter((col) => !["password", "refreshToken", "token"].includes(col))
                    .slice(0, 6)
                : [];

              return (
                <section
                  key={section.key}
                  className="bg-white rounded-3xl border border-[#E5DDD0] p-6 sm:p-7 shadow-[0_4px_20px_rgba(0,0,0,0.03)]"
                >
                  <div className="flex items-center justify-between mb-5">
                    <h2 className="text-lg sm:text-xl font-bold text-[#1C1917] font-[family-name:var(--font-playfair)]">
                      {section.title}
                    </h2>
                    <span className="px-3 py-1 rounded-full text-xs font-semibold bg-[#FAF7F2] border border-[#E5DDD0] text-stone-600">
                      {section.rows.length} {section.rows.length === 1 ? "item" : "items"}
                    </span>
                  </div>

                  {section.rows.length === 0 ? (
                    <div className="py-8 text-center text-sm text-stone-500 bg-[#FAF7F2]/60 rounded-2xl border border-dashed border-[#E5DDD0]">
                      No records found.
                    </div>
                  ) : columns.length > 0 ? (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-sm text-stone-600">
                        <thead className="bg-[#FAF7F2] text-xs font-semibold uppercase text-stone-500 tracking-wider border-b border-[#E5DDD0]">
                          <tr>
                            {columns.map((col) => (
                              <th key={col} className="py-3 px-4 whitespace-nowrap">
                                {formatLabel(col)}
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#E5DDD0]/60">
                          {section.rows.map((row, idx) => (
                            <tr
                              key={row?.id || row?._id || idx}
                              className="hover:bg-[#FAF7F2]/50 transition-colors"
                            >
                              {columns.map((col) => (
                                <td
                                  key={col}
                                  className="py-3.5 px-4 text-xs sm:text-sm text-stone-800 max-w-[240px] truncate"
                                >
                                  {formatCellValue(row?.[col])}
                                </td>
                              ))}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  ) : (
                    <div className="flex flex-wrap gap-2">
                      {section.rows.map((item, idx) => (
                        <span
                          key={idx}
                          className="px-3 py-1.5 rounded-xl bg-[#FAF7F2] border border-[#E5DDD0] text-xs font-medium text-stone-800"
                        >
                          {formatCellValue(item)}
                        </span>
                      ))}
                    </div>
                  )}
                </section>
              );
            })}

            {/* Empty fallback if dashboard returned empty object */}
            {!isError && statsEntries.length === 0 && tableSections.length === 0 && (
              <div className="bg-white rounded-3xl border border-[#E5DDD0] p-10 text-center">
                <p className="text-base font-semibold text-stone-800">
                  Connected to Admin Dashboard
                </p>
                <p className="mt-1 text-sm text-stone-500">
                  No metrics or records were returned from the dashboard endpoint yet.
                </p>
              </div>
            )}
          </>
        )}
      </main>
    </div>
  );
}
