"use client";

import { useState, useMemo, useEffect, useSyncExternalStore } from "react";
import Link from "next/link";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import AdminLogin from "../AdminLogin";
import {
  readAdminSession,
  writeAdminSession,
  clearAdminSession,
  subscribeAdminSession,
} from "../adminSession";
import {
  createAdminCategory,
  updateAdminCategory,
  deleteAdminCategory,
} from "@/src/api/admin";
import { getCategories } from "@/src/api/category";
import { extractErrorMessage } from "@/src/store/authstore";
import {
  ArrowLeft,
  Layers,
  RefreshCw,
  LogOut,
  Plus,
  Pencil,
  Trash2,
  Check,
  X,
  Loader2,
} from "lucide-react";

const emptySubscribe = () => () => {};

function formatDate(val) {
  if (!val) return "—";
  const d = new Date(val);
  if (isNaN(d.getTime())) return String(val);
  return d.toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

function normalizeCategories(categoriesResponse) {
  if (!categoriesResponse) return [];
  let raw = categoriesResponse;
  if (typeof categoriesResponse === "object" && !Array.isArray(categoriesResponse)) {
    if (Array.isArray(categoriesResponse.data)) raw = categoriesResponse.data;
    else if (Array.isArray(categoriesResponse.categories)) raw = categoriesResponse.categories;
    else if (categoriesResponse.data && typeof categoriesResponse.data === "object") {
      if (Array.isArray(categoriesResponse.data.categories)) {
        raw = categoriesResponse.data.categories;
      } else if (Array.isArray(categoriesResponse.data.items)) {
        raw = categoriesResponse.data.items;
      }
    }
  }
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((c) => Boolean(c && typeof c === "object"))
    .map((c) => ({
      id: String(c.id || c._id || c.name),
      name: String(c.name || c.title || "").trim(),
      createdAt: c.createdAt || null,
    }));
}

function AdminCategoriesView({ token, admin, onLogout }) {
  const queryClient = useQueryClient();

  const [newCategoryName, setNewCategoryName] = useState("");
  const [editingId, setEditingId] = useState(null);
  const [editingName, setEditingName] = useState("");
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [actionLoading, setActionLoading] = useState(false);
  const [successMsg, setSuccessMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  // Fetch all categories: GET /api/v1/category
  const {
    data: categoriesResponse,
    isLoading,
    isFetching,
    isError,
    error,
    refetch,
  } = useQuery({
    queryKey: ["adminCategories"],
    queryFn: getCategories,
    retry: false,
  });

  const categories = useMemo(
    () => normalizeCategories(categoriesResponse),
    [categoriesResponse]
  );

  const adminDisplayName = admin?.name || admin?.email || "Administrator";

  const syncAfterMutation = async () => {
    await Promise.all([
      refetch(),
      queryClient.invalidateQueries({ queryKey: ["categories"] }),
      queryClient.invalidateQueries({ queryKey: ["adminDashboard"] }),
    ]);
  };

  // Add Category -> POST /api/v1/admin/categories
  const handleAddCategory = async (e) => {
    e.preventDefault();
    setErrorMsg("");
    setSuccessMsg("");

    const trimmed = newCategoryName.trim();
    if (!trimmed) {
      setErrorMsg("Please enter a category name.");
      return;
    }

    setActionLoading(true);
    try {
      const res = await createAdminCategory({ name: trimmed }, token);
      setNewCategoryName("");
      setSuccessMsg(res?.message || "Category added successfully.");
      await syncAfterMutation();
    } catch (err) {
      setErrorMsg(extractErrorMessage(err));
    } finally {
      setActionLoading(false);
    }
  };

  const handleStartEdit = (cat) => {
    setErrorMsg("");
    setSuccessMsg("");
    setConfirmDeleteId(null);
    setEditingId(cat.id);
    setEditingName(cat.name);
  };

  // Update Category -> PUT /api/v1/admin/categories/:id
  const handleUpdateCategory = async (id) => {
    setErrorMsg("");
    setSuccessMsg("");

    const trimmed = editingName.trim();
    if (!trimmed) {
      setErrorMsg("Category name cannot be empty.");
      return;
    }

    setActionLoading(true);
    try {
      const res = await updateAdminCategory(id, { name: trimmed }, token);
      setEditingId(null);
      setEditingName("");
      setSuccessMsg(res?.message || "Category updated successfully.");
      await syncAfterMutation();
    } catch (err) {
      setErrorMsg(extractErrorMessage(err));
    } finally {
      setActionLoading(false);
    }
  };

  // Delete Category -> DELETE /api/v1/admin/categories/:id
  const handleDeleteCategory = async (id) => {
    setErrorMsg("");
    setSuccessMsg("");

    setActionLoading(true);
    try {
      const res = await deleteAdminCategory(id, token);
      setConfirmDeleteId(null);
      if (editingId === id) {
        setEditingId(null);
        setEditingName("");
      }
      setSuccessMsg(res?.message || "Category deleted successfully.");
      await syncAfterMutation();
    } catch (err) {
      setErrorMsg(extractErrorMessage(err));
    } finally {
      setActionLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF7F2] text-[#1C1917]">
      {/* Top Bar */}
      <header className="sticky top-0 z-40 w-full bg-[#FAF7F2]/90 backdrop-blur-md border-b border-[#E5DDD0]/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-18 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Link
              href="/mainauth"
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white hover:bg-[#F4EFE6] border border-[#E5DDD0] !text-stone-700 text-xs sm:text-sm font-semibold shadow-2xs transition-colors no-underline"
            >
              <ArrowLeft className="w-4 h-4 text-[#EA580C]" />
              <span className="hidden sm:inline">Dashboard</span>
            </Link>
            <div>
              <h1 className="text-lg sm:text-xl font-bold font-[family-name:var(--font-playfair)] text-[#1C1917] leading-tight">
                Category Management
              </h1>
              <p className="text-xs text-stone-500 truncate max-w-[180px] sm:max-w-xs">
                {adminDisplayName}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-2.5">
            <button
              type="button"
              onClick={() => refetch()}
              disabled={isFetching}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white hover:bg-[#F4EFE6] border border-[#E5DDD0] text-stone-700 text-xs sm:text-sm font-semibold shadow-2xs transition-colors cursor-pointer disabled:opacity-60"
            >
              <RefreshCw
                className={`w-4 h-4 text-[#EA580C] ${isFetching ? "animate-spin" : ""}`}
              />
              <span>Fetch All Categories</span>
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

      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-6">
        <section className="bg-white rounded-3xl border border-[#E5DDD0] p-6 sm:p-8 shadow-[0_4px_20px_rgba(0,0,0,0.03)] space-y-6">
          <div className="flex items-center justify-between gap-4 pb-4 border-b border-[#E5DDD0]/70">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-orange-50 border border-orange-100 flex items-center justify-center text-[#EA580C]">
                <Layers className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-lg sm:text-xl font-bold text-[#1C1917] font-[family-name:var(--font-playfair)]">
                  All Categories
                </h2>
                <p className="text-xs text-stone-500">
                  Add, update, and delete work categories.
                </p>
              </div>
            </div>

            <span className="px-3 py-1 rounded-full text-xs font-semibold bg-[#FAF7F2] border border-[#E5DDD0] text-stone-600">
              {categories.length} {categories.length === 1 ? "category" : "categories"}
            </span>
          </div>

          {/* Success & Error Messages */}
          {successMsg && (
            <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm flex items-center justify-between gap-3">
              <span className="font-medium">{successMsg}</span>
              <button
                type="button"
                onClick={() => setSuccessMsg("")}
                className="text-emerald-600 hover:text-emerald-800 cursor-pointer text-xs font-bold"
              >
                ✕
              </button>
            </div>
          )}

          {(errorMsg || isError) && (
            <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-600 text-sm flex items-center justify-between gap-3">
              <span className="font-medium">
                {errorMsg || extractErrorMessage(error)}
              </span>
              {errorMsg && (
                <button
                  type="button"
                  onClick={() => setErrorMsg("")}
                  className="text-red-500 hover:text-red-700 cursor-pointer text-xs font-bold"
                >
                  ✕
                </button>
              )}
            </div>
          )}

          {/* Add Category Form */}
          <form
            onSubmit={handleAddCategory}
            className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 p-4 rounded-2xl bg-[#FAF7F2] border border-[#E5DDD0]"
          >
            <input
              type="text"
              value={newCategoryName}
              onChange={(e) => setNewCategoryName(e.target.value)}
              placeholder="Enter new category name (e.g. Graphic Design)"
              disabled={actionLoading}
              className="flex-1 px-4 py-2.5 rounded-xl border border-[#E5DDD0] bg-white text-stone-900 text-sm focus:outline-none focus:border-[#EA580C] focus:ring-2 focus:ring-orange-500/15 placeholder:text-stone-400"
            />
            <button
              type="submit"
              disabled={actionLoading}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#1e2329] hover:bg-slate-900 text-white text-xs sm:text-sm font-semibold shadow-xs transition-colors cursor-pointer disabled:opacity-60"
            >
              {actionLoading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Plus className="w-4 h-4 text-orange-400" />
              )}
              <span>Add Category</span>
            </button>
          </form>

          {/* Categories Table */}
          {isLoading ? (
            <div className="py-12 flex items-center justify-center gap-2.5 text-stone-500 text-sm">
              <Loader2 className="w-5 h-5 animate-spin text-[#EA580C]" />
              <span>Fetching categories...</span>
            </div>
          ) : categories.length === 0 ? (
            <div className="py-10 text-center text-sm text-stone-500 bg-[#FAF7F2]/60 rounded-2xl border border-dashed border-[#E5DDD0]">
              No categories found. Add your first category above.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm text-stone-600">
                <thead className="bg-[#FAF7F2] text-xs font-semibold uppercase text-stone-500 tracking-wider border-b border-[#E5DDD0]">
                  <tr>
                    <th className="py-3 px-4">Name</th>
                    <th className="py-3 px-4">Category ID</th>
                    <th className="py-3 px-4">Created</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5DDD0]/60">
                  {categories.map((cat) => {
                    const isEditing = editingId === cat.id;
                    const isConfirmingDelete = confirmDeleteId === cat.id;

                    return (
                      <tr
                        key={cat.id}
                        className="hover:bg-[#FAF7F2]/50 transition-colors"
                      >
                        <td className="py-3.5 px-4 font-medium text-stone-900 min-w-[200px]">
                          {isEditing ? (
                            <input
                              type="text"
                              value={editingName}
                              onChange={(e) => setEditingName(e.target.value)}
                              disabled={actionLoading}
                              className="w-full max-w-xs px-3 py-1.5 rounded-lg border border-[#EA580C] bg-white text-stone-900 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500/20"
                              autoFocus
                            />
                          ) : (
                            <span>{cat.name}</span>
                          )}
                        </td>

                        <td className="py-3.5 px-4 text-xs font-mono text-stone-500 max-w-[200px] truncate">
                          {cat.id}
                        </td>

                        <td className="py-3.5 px-4 text-xs text-stone-500 whitespace-nowrap">
                          {formatDate(cat.createdAt)}
                        </td>

                        <td className="py-3.5 px-4 text-right whitespace-nowrap">
                          {isEditing ? (
                            <div className="inline-flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => handleUpdateCategory(cat.id)}
                                disabled={actionLoading}
                                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer disabled:opacity-60"
                              >
                                <Check className="w-3.5 h-3.5" />
                                <span>Save</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingId(null);
                                  setEditingName("");
                                }}
                                disabled={actionLoading}
                                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-stone-100 hover:bg-stone-200 text-stone-700 text-xs font-semibold cursor-pointer"
                              >
                                <X className="w-3.5 h-3.5" />
                                <span>Cancel</span>
                              </button>
                            </div>
                          ) : isConfirmingDelete ? (
                            <div className="inline-flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => handleDeleteCategory(cat.id)}
                                disabled={actionLoading}
                                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-semibold cursor-pointer disabled:opacity-60"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                                <span>Confirm</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(null)}
                                disabled={actionLoading}
                                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-stone-100 hover:bg-stone-200 text-stone-700 text-xs font-semibold cursor-pointer"
                              >
                                <span>Cancel</span>
                              </button>
                            </div>
                          ) : (
                            <div className="inline-flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => handleStartEdit(cat)}
                                disabled={actionLoading}
                                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white hover:bg-[#FAF7F2] border border-[#E5DDD0] text-stone-700 text-xs font-semibold cursor-pointer"
                              >
                                <Pencil className="w-3.5 h-3.5 text-[#EA580C]" />
                                <span>Edit</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingId(null);
                                  setConfirmDeleteId(cat.id);
                                }}
                                disabled={actionLoading}
                                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-red-50 hover:bg-red-100 border border-red-200 text-red-600 text-xs font-semibold cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                                <span>Delete</span>
                              </button>
                            </div>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </main>
    </div>
  );
}

export default function MainAuthCategoriesPage() {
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
    <AdminCategoriesView
      token={session.token}
      admin={session.admin}
      onLogout={handleLogout}
    />
  );
}
