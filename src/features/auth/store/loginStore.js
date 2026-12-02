import { create } from "zustand";
import { extractErrorMessage } from "../../../utils/formatters.js";
import { DEFAULT_OTP_EXPIRY_SECONDS, DEFAULT_RESEND_COOLDOWN } from "../constants/authConstants.js";
import { ROLES } from "../../../constants/permissions.js";

const STAFF_ROLES = new Set(Object.values(ROLES));
import {
  loginWithEmail,
  resendLoginOtp,
  resolveLoginSession,
  verifyLoginOtp,
} from "../services/authService.js";
import { useAuthStore } from "./authStore.js";

export const useLoginStore = create((set, get) => ({
  email: "",
  password: "",
  showPassword: false,
  rememberMe: false,
  showForgotPassword: false,
  generatedCaptcha: "",
  captchaInput: "",
  captchaKey: 0,
  loading: false,
  error: "",
  otpStage: false,
  otp: "",
  otpVerifying: false,
  resendCooldown: 0,
  // Bug fix: nothing on this screen previously tracked or displayed how
  // much longer the OTP stays valid - the backend has always returned
  // expires_in_seconds alongside cooldown_seconds on every OTP-issuing
  // response (build_otp_response, otp_verification_service.py), it just
  // wasn't read. otpExpiresIn counts down the same way resendCooldown
  // already does; otpExpired flips once it hits 0 so the UI can show a
  // clear "this code has expired" state instead of letting the user keep
  // typing into a code the backend will reject anyway.
  otpExpiresIn: 0,
  otpExpired: false,

  setEmail: (email) => set({ email }),
  setPassword: (password) => set({ password }),
  setShowPassword: (showPassword) => set({ showPassword }),
  setRememberMe: (rememberMe) => set({ rememberMe }),
  setShowForgotPassword: (showForgotPassword) => set({ showForgotPassword }),
  setGeneratedCaptcha: (generatedCaptcha) => set({ generatedCaptcha }),
  setCaptchaInput: (captchaInput) => set({ captchaInput }),
  setOtp: (otp) => set({ otp }),
  setError: (error) => set({ error }),
  resetCaptcha: () => set({ captchaInput: "", captchaKey: get().captchaKey + 1 }),
  tickResendCooldown: () =>
    set((s) => ({ resendCooldown: Math.max(0, s.resendCooldown - 1) })),

  tickOtpExpiry: () =>
    set((s) => {
      const next = Math.max(0, s.otpExpiresIn - 1);
      return { otpExpiresIn: next, otpExpired: next === 0 };
    }),

  backToPassword: () =>
    set({ otpStage: false, otp: "", error: "", otpExpiresIn: 0, otpExpired: false }),

  completeSession: async (data) => {
    // Tokens must be in sessionStorage before profile/permissions API calls -
    // the axios interceptor reads from there (same order as original AdminLogin).
    if (data.access_token) {
      sessionStorage.setItem("access_token", data.access_token);
    }
    if (data.refresh_token) {
      sessionStorage.setItem("refresh_token", data.refresh_token);
    }

    const session = await resolveLoginSession(data);
    useAuthStore.getState().login({
      accessToken: session.accessToken,
      refreshToken: session.refreshToken,
      user: session.user,
      permissions: session.permissions,
    });
    return session;
  },

  submitLogin: async () => {
    const { email, password } = get();
    set({ loading: true, error: "" });
    try {
      const response = await loginWithEmail(email, password);

      if (response.data?.otp_required) {
        set({
          otpStage: true,
          resendCooldown: response.data.cooldown_seconds ?? DEFAULT_RESEND_COOLDOWN,
          otpExpiresIn: response.data.expires_in_seconds ?? DEFAULT_OTP_EXPIRY_SECONDS,
          otpExpired: false,
          loading: false,
        });
        return { otpRequired: true };
      }

      if (response.status === 200 && response.data?.access_token) {
        const role = String(response.data.role ?? "").toLowerCase();
        // /auth/email/login is shared with the customer apps and silently
        // JIT-registers any unrecognized email as a brand-new customer
        // account (role "user") instead of rejecting it - correct there,
        // but on the admin panel that means a typo'd email/wrong password
        // shows no error at all, it just logs into a freshly-created
        // customer account. Staff accounts are never self-registered, so
        // any non-staff role here means the credentials didn't match a
        // real admin/employee account.
        if (!STAFF_ROLES.has(role)) {
          sessionStorage.removeItem("access_token");
          sessionStorage.removeItem("refresh_token");
          set({ error: "Invalid email or password.", loading: false });
          get().resetCaptcha();
          return { success: false };
        }
        await get().completeSession(response.data);
        set({ loading: false });
        return { success: true };
      }

      set({ error: "Login failed. Please try again.", loading: false });
      get().resetCaptcha();
      return { success: false };
    } catch (err) {
      set({ error: extractErrorMessage(err), loading: false });
      get().resetCaptcha();
      return { success: false };
    }
  },

  submitOtp: async () => {
    const { email, otp, otpExpired } = get();
    if (otpExpired) {
      set({ error: "This code has expired. Request a new one to continue." });
      return { success: false };
    }
    set({ otpVerifying: true, error: "" });
    try {
      const response = await verifyLoginOtp(email, otp);
      if (response.data?.access_token) {
        await get().completeSession(response.data);
        set({ otpVerifying: false });
        return { success: true };
      }
      set({ error: "Verification failed. Please try again.", otpVerifying: false });
      return { success: false };
    } catch (err) {
      set({ error: extractErrorMessage(err), otpVerifying: false });
      return { success: false };
    }
  },

  resendOtp: async () => {
    const { email, resendCooldown } = get();
    if (resendCooldown > 0) return;
    set({ error: "" });
    try {
      const response = await resendLoginOtp(email);
      set({
        resendCooldown: response.data?.cooldown_seconds ?? DEFAULT_RESEND_COOLDOWN,
        otpExpiresIn: response.data?.expires_in_seconds ?? DEFAULT_OTP_EXPIRY_SECONDS,
        otpExpired: false,
        otp: "",
      });
    } catch (err) {
      set({ error: extractErrorMessage(err) });
    }
  },
}));
