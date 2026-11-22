"use client";

import { useState, useEffect, useRef, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import UserNavbar from "@/src/components/User/usernavbar";
import { useAuthStore, extractErrorMessage } from "@/src/store/authstore";
import { updateUserProfile, changeUserPassword } from "@/src/api/user";
import { resetPassword } from "@/src/config/providers";

const emptySubscribe = () => () => {};

export default function SettingsPage() {
  const router = useRouter();
  const mounted = useSyncExternalStore(emptySubscribe, () => true, () => false);

  const { user, token, isAuthenticated, setUser } = useAuthStore();

  // Profile Form States
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [profileFile, setProfileFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState("");
  const [profileLoading, setProfileLoading] = useState(false);
  const [profileSuccess, setProfileSuccess] = useState("");
  const [profileError, setProfileError] = useState("");

  // Password Form States
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [passwordLoading, setPasswordLoading] = useState(false);
  const [passwordSuccess, setPasswordSuccess] = useState("");
  const [passwordError, setPasswordError] = useState("");

  // Email Reset Link State
  const [resetEmailLoading, setResetEmailLoading] = useState(false);
  const [resetEmailSuccess, setResetEmailSuccess] = useState("");
  const [resetEmailError, setResetEmailError] = useState("");

  const fileInputRef = useRef(null);

  // Initial populate from user store
  useEffect(() => {
    if (user) {
      setName(user.name || user.displayName || user.username || "");
      setPhone(user.phone || user.phoneNumber || "");
    }
  }, [user]);

  // Auth Guard
  useEffect(() => {
    const isUserLoggedIn = Boolean(isAuthenticated || token || user);
    if (mounted && !isUserLoggedIn) {
      router.push("/login");
    }
  }, [isAuthenticated, token, user, mounted, router]);

  // Cleanup object URL when previewUrl changes
  useEffect(() => {
    return () => {
      if (previewUrl && previewUrl.startsWith("blob:")) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  // Handle Profile Image Selection
  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setProfileError("Please select a valid image file (PNG, JPG, JPEG, WEBP).");
      return;
    }

    // 5MB limit
    if (file.size > 5 * 1024 * 1024) {
      setProfileError("File size exceeds 5MB limit. Please choose a smaller photo.");
      return;
    }

    setProfileError("");
    setProfileFile(file);
    const objectUrl = URL.createObjectURL(file);
    setPreviewUrl(objectUrl);
  };

  const handleRemovePhotoPreview = () => {
    setProfileFile(null);
    if (previewUrl && previewUrl.startsWith("blob:")) {
      URL.revokeObjectURL(previewUrl);
    }
    setPreviewUrl("");
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  // Profile Form Submit
  const handleProfileSubmit = async (e) => {
    e.preventDefault();
    setProfileError("");
    setProfileSuccess("");

    if (!name.trim()) {
      setProfileError("Name cannot be empty.");
      return;
    }

    setProfileLoading(true);

    try {
      const formData = new FormData();
      formData.append("name", name.trim());
      formData.append("phone", phone.trim());

      // If user selected a new profile image, append it with key "profile"
      if (profileFile) {
        formData.append("profile", profileFile);
      }

      const response = await updateUserProfile(formData);

      // Backend returns { statusCode: 200, message: "User updated successfully", data: updateduser }
      const updatedUser =
        response?.data?.user ||
        response?.data?.profile ||
        response?.data ||
        response?.user ||
        null;

      if (updatedUser) {
        // Merge with existing user data to ensure all keys persist
        const mergedUser = { ...user, ...updatedUser };
        setUser(mergedUser);
      } else {
        // Fallback: update state locally
        setUser({
          ...user,
          name: name.trim(),
          phone: phone.trim(),
          ...(previewUrl ? { profileImage: previewUrl } : {}),
        });
      }

      setProfileSuccess(response?.message || "Profile updated successfully!");
      setProfileFile(null);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    } catch (err) {
      console.error("Profile update error:", err);
      const msg = extractErrorMessage(err) || "Failed to update profile. Please try again.";
      setProfileError(msg);
    } finally {
      setProfileLoading(false);
    }
  };

  // Password Strength Calculation
  const calculatePasswordStrength = (pwd) => {
    if (!pwd) return 0;
    let score = 0;
    if (pwd.length >= 6) score += 1;
    if (pwd.length >= 8) score += 1;
    if (/[A-Z]/.test(pwd)) score += 1;
    if (/[0-9]/.test(pwd)) score += 1;
    if (/[^A-Za-z0-9]/.test(pwd)) score += 1;
    return score;
  };

  const passwordStrengthScore = calculatePasswordStrength(newPassword);

  const getStrengthLabel = (score) => {
    if (score <= 1) return { text: "Weak", color: "bg-red-500", textCol: "text-red-500" };
    if (score <= 3) return { text: "Moderate", color: "bg-amber-500", textCol: "text-amber-500" };
    return { text: "Strong", color: "bg-emerald-500", textCol: "text-emerald-500" };
  };

  // Change Password Submit
  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    setPasswordError("");
    setPasswordSuccess("");

    if (!currentPassword) {
      setPasswordError("Please enter your current password.");
      return;
    }

    if (!newPassword) {
      setPasswordError("Please enter a new password.");
      return;
    }

    if (newPassword.length < 6) {
      setPasswordError("New password must be at least 6 characters long.");
      return;
    }

    if (newPassword !== confirmPassword) {
      setPasswordError("New password and confirm password do not match.");
      return;
    }

    setPasswordLoading(true);

    try {
      const response = await changeUserPassword({
        currentPassword,
        newPassword,
      });

      setPasswordSuccess(
        response?.message || "Password changed successfully! Keep your credentials safe."
      );
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch (err) {
      console.error("Password change error:", err);
      const msg =
        extractErrorMessage(err) ||
        "Failed to change password. Please check your current password and try again.";
      setPasswordError(msg);
    } finally {
      setPasswordLoading(false);
    }
  };

  // Send Password Reset Email link
  const handleSendResetEmail = async () => {
    const emailToReset = user?.email;
    if (!emailToReset) {
      setResetEmailError("No email address associated with this account.");
      return;
    }

    setResetEmailError("");
    setResetEmailSuccess("");
    setResetEmailLoading(true);

    try {
      await resetPassword(emailToReset);
      setResetEmailSuccess(`Password reset instructions sent to ${emailToReset}. Please check your inbox.`);
    } catch (err) {
      console.error("Reset email error:", err);
      setResetEmailError(
        extractErrorMessage(err) || "Failed to send reset email. Please try again later."
      );
    } finally {
      setResetEmailLoading(false);
    }
  };

  if (!mounted) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#FAF7F2]">
        <div className="w-8 h-8 border-3 border-orange-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  const currentDisplayAvatar = previewUrl || user?.profileImage || null;
  const userInitial = (name?.[0] || user?.name?.[0] || user?.email?.[0] || "U").toUpperCase();

  return (
    <div className="min-h-screen bg-[#FAF7F2] text-[#0f172a] flex flex-col font-sans selection:bg-orange-100 selection:text-orange-900">
      {/* Header Navbar */}
      <UserNavbar />

      <main className="flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
        {/* Breadcrumb Navigation */}
        <nav aria-label="Breadcrumb" className="mb-4 flex items-center gap-2 text-xs sm:text-sm text-stone-500">
          <Link href="/dashboard" className="hover:text-orange-600 transition-colors no-underline">
            Dashboard
          </Link>
          <span>/</span>
          <span className="text-stone-900 font-medium">Settings</span>
        </nav>

        {/* Page Title & Intro */}
        <div className="mb-8 sm:mb-10">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h1 className="text-3xl sm:text-4xl font-bold font-[family-name:var(--font-playfair)] tracking-tight text-slate-900">
                Account Settings
              </h1>
              <p className="mt-1.5 text-sm sm:text-base text-stone-600">
                Manage your personal profile, contact information, and account security credentials.
              </p>
            </div>
          </div>
        </div>

        {/* Two-Column Responsive Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-start">
          
          {/* ======================================================== */}
          {/* COLUMN 1: EDIT PROFILE (Name, Phone, Profile Picture) */}
          {/* ======================================================== */}
          <div className="bg-white rounded-3xl border border-[#E5DDD0] shadow-xs p-6 sm:p-8 flex flex-col">
            <div className="flex items-center justify-between pb-6 border-b border-[#E5DDD0]/70">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-orange-50 border border-orange-100 flex items-center justify-center text-orange-600">
                  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                  </svg>
                </div>
                <div>
                  <h2 className="text-lg font-bold text-slate-900">Profile Details</h2>
                  <p className="text-xs text-stone-500">Update your public identity and contact details</p>
                </div>
              </div>
              <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-orange-50 text-orange-700 border border-orange-200">
                Personal Info
              </span>
            </div>

            {/* Profile Alerts */}
            {profileSuccess && (
              <div className="mt-6 p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm flex items-center justify-between gap-3">
                <span className="font-medium">{profileSuccess}</span>
                <button
                  type="button"
                  onClick={() => setProfileSuccess("")}
                  className="text-emerald-600 hover:text-emerald-800 cursor-pointer text-xs font-bold"
                  aria-label="Dismiss message"
                >
                  ✕
                </button>
              </div>
            )}

            {profileError && (
              <div className="mt-6 p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-600 text-sm flex items-center justify-between gap-3">
                <span className="font-medium">{profileError}</span>
                <button
                  type="button"
                  onClick={() => setProfileError("")}
                  className="text-red-500 hover:text-red-700 cursor-pointer text-xs font-bold"
                  aria-label="Dismiss error"
                >
                  ✕
                </button>
              </div>
            )}

            <form onSubmit={handleProfileSubmit} className="mt-6 space-y-6">
              
              {/* Profile Picture Upload Section */}
              <div>
                <label className="block text-xs font-semibold text-stone-700 uppercase tracking-wider mb-2">
                  Profile Picture
                </label>
                
                <div className="flex flex-col sm:flex-row sm:items-center gap-5 p-4 rounded-2xl bg-[#FAF7F2] border border-[#E5DDD0]">
                  {/* Avatar Preview */}
                  <div className="relative group shrink-0 self-center sm:self-auto">
                    <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-full overflow-hidden border-2 border-white shadow-md bg-gradient-to-br from-orange-400 to-amber-600 flex items-center justify-center text-white font-bold text-2xl">
                      {currentDisplayAvatar ? (
                        <img
                          src={currentDisplayAvatar}
                          alt="Profile Preview"
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <span>{userInitial}</span>
                      )}
                    </div>
                    {previewUrl && (
                      <span className="absolute bottom-0 right-0 w-6 h-6 rounded-full bg-orange-600 text-white flex items-center justify-center text-xs shadow-sm border-2 border-white">
                        ✓
                      </span>
                    )}
                  </div>

                  {/* Upload Controls */}
                  <div className="flex-1 text-center sm:text-left">
                    <p className="text-sm font-semibold text-stone-800">
                      {previewUrl ? "New photo selected" : "Upload your profile photo"}
                    </p>
                    <p className="text-xs text-stone-500 mt-0.5">
                      Recommended: square image, JPG, PNG or WebP under 5MB.
                    </p>

                    <div className="mt-3 flex flex-wrap items-center justify-center sm:justify-start gap-2.5">
                      <input
                        type="file"
                        ref={fileInputRef}
                        accept="image/png,image/jpeg,image/jpg,image/webp,image/gif"
                        onChange={handleFileChange}
                        className="hidden"
                        id="profile-upload-input"
                      />
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-white border border-[#E5DDD0] text-xs font-medium text-stone-700 hover:text-orange-600 hover:border-orange-300 transition-colors shadow-xs cursor-pointer"
                      >
                        <svg className="w-3.5 h-3.5 text-stone-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                          <path strokeLinecap="round" strokeLinejoin="round" d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" />
                          <path strokeLinecap="round" strokeLinejoin="round" d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" />
                        </svg>
                        <span>{previewUrl ? "Change Image" : "Choose Image"}</span>
                      </button>

                      {previewUrl && (
                        <button
                          type="button"
                          onClick={handleRemovePhotoPreview}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-red-200 text-xs font-medium text-red-600 hover:bg-red-50 transition-colors shadow-xs cursor-pointer"
                        >
                          <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                          </svg>
                          <span>Discard</span>
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* Full Name Input */}
              <div>
                <label htmlFor="settings-name" className="block text-xs font-semibold text-stone-700 uppercase tracking-wider mb-2">
                  Full Name <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-stone-400">
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                    </svg>
                  </div>
                  <input
                    type="text"
                    id="settings-name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                    placeholder="e.g. John Doe"
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-[#E5DDD0] bg-white text-stone-900 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 transition-all placeholder:text-stone-400 shadow-xs"
                  />
                </div>
              </div>

              {/* Phone Number Input */}
              <div>
                <label htmlFor="settings-phone" className="block text-xs font-semibold text-stone-700 uppercase tracking-wider mb-2">
                  Phone Number
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-stone-400">
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
                    </svg>
                  </div>
                  <input
                    type="tel"
                    id="settings-phone"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="e.g. +1 (555) 234-5678"
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-[#E5DDD0] bg-white text-stone-900 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 transition-all placeholder:text-stone-400 shadow-xs"
                  />
                </div>
              </div>

              {/* Email (Read-Only) */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label htmlFor="settings-email" className="block text-xs font-semibold text-stone-700 uppercase tracking-wider">
                    Email Address
                  </label>
                  <span className="text-[11px] font-medium text-stone-400 flex items-center gap-1">
                    <svg className="w-3 h-3 text-stone-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                    </svg>
                    Primary Account ID
                  </span>
                </div>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-stone-400">
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                    </svg>
                  </div>
                  <input
                    type="email"
                    id="settings-email"
                    value={user?.email || ""}
                    disabled
                    readOnly
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-[#E5DDD0] bg-stone-100/70 text-stone-600 text-sm cursor-not-allowed shadow-xs select-all"
                  />
                </div>
              </div>

              {/* Submit Button */}
              <div className="pt-2">
                <button
                  type="submit"
                  disabled={profileLoading}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl bg-[#1e2329] hover:bg-slate-900 text-white font-medium text-sm shadow-sm hover:shadow transition-all disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer border border-slate-800"
                >
                  {profileLoading ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      <span>Saving Profile...</span>
                    </>
                  ) : (
                    <>
                      <svg className="w-4 h-4 text-orange-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                      </svg>
                      <span>Save Profile Changes</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>

          {/* ======================================================== */}
          {/* COLUMN 2: CHANGE PASSWORD & SECURITY */}
          {/* ======================================================== */}
          <div className="bg-white rounded-3xl border border-[#E5DDD0] shadow-xs p-6 sm:p-8 flex flex-col">
            <div className="flex items-center justify-between pb-6 border-b border-[#E5DDD0]/70">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-amber-50 border border-amber-100 flex items-center justify-center text-amber-600">
                  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                  </svg>
                </div>
                <div>
                  <h2 className="text-lg font-bold text-slate-900">Change Password</h2>
                  <p className="text-xs text-stone-500">Ensure your account is protected with a secure password</p>
                </div>
              </div>
              <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-amber-50 text-amber-800 border border-amber-200">
                Security
              </span>
            </div>

            {/* Password Alerts */}
            {passwordSuccess && (
              <div className="mt-6 p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm flex items-center justify-between gap-3">
                <span className="font-medium">{passwordSuccess}</span>
                <button
                  type="button"
                  onClick={() => setPasswordSuccess("")}
                  className="text-emerald-600 hover:text-emerald-800 cursor-pointer text-xs font-bold"
                  aria-label="Dismiss message"
                >
                  ✕
                </button>
              </div>
            )}

            {passwordError && (
              <div className="mt-6 p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-600 text-sm flex items-center justify-between gap-3">
                <span className="font-medium">{passwordError}</span>
                <button
                  type="button"
                  onClick={() => setPasswordError("")}
                  className="text-red-500 hover:text-red-700 cursor-pointer text-xs font-bold"
                  aria-label="Dismiss error"
                >
                  ✕
                </button>
              </div>
            )}

            <form onSubmit={handlePasswordSubmit} className="mt-6 space-y-5">
              
              {/* Current Password */}
              <div>
                <label htmlFor="settings-current-password" className="block text-xs font-semibold text-stone-700 uppercase tracking-wider mb-2">
                  Current Password <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-stone-400">
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v2H7v2H4a1 1 0 01-1-1v-2.586a1 1 0 01.293-.707l5.964-5.964A6 6 0 1121 9z" />
                    </svg>
                  </div>
                  <input
                    type={showCurrentPassword ? "text" : "password"}
                    id="settings-current-password"
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    required
                    placeholder="Enter your current password"
                    className="w-full pl-10 pr-11 py-2.5 rounded-xl border border-[#E5DDD0] bg-white text-stone-900 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500 transition-all placeholder:text-stone-400 shadow-xs"
                  />
                  <button
                    type="button"
                    onClick={() => setShowCurrentPassword(!showCurrentPassword)}
                    className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-stone-400 hover:text-stone-600 cursor-pointer"
                    tabIndex={-1}
                    aria-label="Toggle password visibility"
                  >
                    {showCurrentPassword ? (
                      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l18 18" />
                      </svg>
                    ) : (
                      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                        <path strokeLinecap="round" strokeLinejoin="round" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                      </svg>
                    )}
                  </button>
                </div>
              </div>

              {/* New Password */}
              <div>
                <label htmlFor="settings-new-password" className="block text-xs font-semibold text-stone-700 uppercase tracking-wider mb-2">
                  New Password <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-stone-400">
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                    </svg>
                  </div>
                  <input
                    type={showNewPassword ? "text" : "password"}
                    id="settings-new-password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    required
                    placeholder="At least 6 characters"
                    className="w-full pl-10 pr-11 py-2.5 rounded-xl border border-[#E5DDD0] bg-white text-stone-900 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500 transition-all placeholder:text-stone-400 shadow-xs"
                  />
                  <button
                    type="button"
                    onClick={() => setShowNewPassword(!showNewPassword)}
                    className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-stone-400 hover:text-stone-600 cursor-pointer"
                    tabIndex={-1}
                    aria-label="Toggle password visibility"
                  >
                    {showNewPassword ? (
                      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l18 18" />
                      </svg>
                    ) : (
                      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                        <path strokeLinecap="round" strokeLinejoin="round" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                      </svg>
                    )}
                  </button>
                </div>

                {/* Password Strength Meter */}
                {newPassword && (
                  <div className="mt-2.5">
                    <div className="flex items-center justify-between text-xs mb-1">
                      <span className="text-stone-500">Strength:</span>
                      <span className={`font-semibold ${getStrengthLabel(passwordStrengthScore).textCol}`}>
                        {getStrengthLabel(passwordStrengthScore).text}
                      </span>
                    </div>
                    <div className="h-1.5 w-full bg-stone-100 rounded-full overflow-hidden flex gap-1">
                      <div
                        className={`h-full transition-all duration-300 ${
                          passwordStrengthScore >= 1
                            ? getStrengthLabel(passwordStrengthScore).color
                            : "bg-transparent"
                        }`}
                        style={{ width: "33%" }}
                      />
                      <div
                        className={`h-full transition-all duration-300 ${
                          passwordStrengthScore >= 3
                            ? getStrengthLabel(passwordStrengthScore).color
                            : "bg-transparent"
                        }`}
                        style={{ width: "33%" }}
                      />
                      <div
                        className={`h-full transition-all duration-300 ${
                          passwordStrengthScore >= 5
                            ? getStrengthLabel(passwordStrengthScore).color
                            : "bg-transparent"
                        }`}
                        style={{ width: "34%" }}
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* Confirm New Password */}
              <div>
                <label htmlFor="settings-confirm-password" className="block text-xs font-semibold text-stone-700 uppercase tracking-wider mb-2">
                  Confirm New Password <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-stone-400">
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                    </svg>
                  </div>
                  <input
                    type={showConfirmPassword ? "text" : "password"}
                    id="settings-confirm-password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    required
                    placeholder="Re-enter your new password"
                    className="w-full pl-10 pr-11 py-2.5 rounded-xl border border-[#E5DDD0] bg-white text-stone-900 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500 transition-all placeholder:text-stone-400 shadow-xs"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-stone-400 hover:text-stone-600 cursor-pointer"
                    tabIndex={-1}
                    aria-label="Toggle password visibility"
                  >
                    {showConfirmPassword ? (
                      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l18 18" />
                      </svg>
                    ) : (
                      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                        <path strokeLinecap="round" strokeLinejoin="round" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                      </svg>
                    )}
                  </button>
                </div>
                {confirmPassword && newPassword && (
                  <p className={`mt-1.5 text-xs flex items-center gap-1 ${
                    confirmPassword === newPassword ? "text-emerald-600" : "text-red-500"
                  }`}>
                    {confirmPassword === newPassword ? "✓ Passwords match" : "✕ Passwords do not match"}
                  </p>
                )}
              </div>

              {/* Submit Button */}
              <div className="pt-2">
                <button
                  type="submit"
                  disabled={passwordLoading}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl bg-[#1e2329] hover:bg-slate-900 text-white font-medium text-sm shadow-sm hover:shadow transition-all disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer border border-slate-800"
                >
                  {passwordLoading ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      <span>Updating Password...</span>
                    </>
                  ) : (
                    <>
                      <svg className="w-4 h-4 text-amber-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                      </svg>
                      <span>Update Password</span>
                    </>
                  )}
                </button>
              </div>
            </form>

          </div>

        </div>
      </main>
    </div>
  );
}
