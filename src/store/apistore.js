export {
  authApi,
  useAuthStore,
  sendOtp,
  verifyOtp,
  login,
  logout,
  refreshToken,
  setupAuthInterceptors,
  clearAuthError,
  extractErrorMessage,
  signupWithProvider,
  SignupWithauthProvider,
  LoginWithProvider,
  sendResetPasswordLink,
  resetPasswordWithToken,
} from "./authstore";

export {
  workEndpoints,
  getWorks,
  getWorkById,
  applyForWork,
  createWork,
  getUserWorks,
  getAppliedWorks,
  getUserAppliedWorks,
  getTakeWorks,
  getWorkApplications,
  updateWorkApplicationStatus,
  updateWork,
} from "@/src/api/work";

export {
  categoryEndpoints,
  getCategories,
} from "@/src/api/category";

export {
  endpoints as userEndpoints,
  Dashboard,
  updateUserProfile,
  changeUserPassword,
} from "@/src/api/user";
