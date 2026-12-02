export const DEFAULT_RESEND_COOLDOWN = 30;

// Matches the backend's OTP_EXPIRY_MINUTES default (app/core/config.py) -
// only used if a login/resend response is ever missing expires_in_seconds,
// which every current OTP-issuing endpoint already returns (see
// otp_verification_service.py's build_otp_response).
export const DEFAULT_OTP_EXPIRY_SECONDS = 300;

export const OTP_LENGTH = 6;

export const FAVICON_PATH = "/Logo.jpg";

export const AUTH_ENDPOINTS = {
  LOGIN: "/auth/email/login",
  VERIFY_OTP: "/auth/email/login/verify-otp",
  RESEND_OTP: "/auth/email/login/resend-otp",
  PROFILE: "/users/profile",
  EFFECTIVE_PERMISSIONS: "/rbac/user-permissions/me/effective",
};
