import { baseApi } from "../../app/api/baseApi";
import { setCredentials, clearCredentials } from "./authSlice";
import type { AuthUser } from "./authSlice";

export interface RegisterBody {
  fullName: string;
  email: string;
  mobile: string;
  password: string;
  confirmPassword: string;
}

export interface LoginBody {
  identifier: string;
  password: string;
}

export interface VerifyEmailOtpBody {
  email: string;
  otp: string;
}

export interface ResendOtpBody {
  email: string;
  channel: "email" | "mobile";
}

interface MessageResponse {
  success: boolean;
  message: string;
}

interface SessionResponse {
  success: boolean;
  data: { accessToken: string; user: AuthUser };
}

export interface ForgotPasswordBody {
  email: string;
}

export interface ResetPasswordBody {
  email: string;
  otp: string;
  password: string;
  confirmPassword: string;
}

export const authApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    register: build.mutation<MessageResponse, RegisterBody>({
      query: (body) => ({ url: "/auth/register", method: "POST", body }),
    }),

    login: build.mutation<SessionResponse, LoginBody>({
      query: (body) => ({ url: "/auth/login", method: "POST", body }),
      async onQueryStarted(_arg, { dispatch, queryFulfilled }) {
        try {
          const { data } = await queryFulfilled;
          localStorage.setItem("hasSession", "1");
          dispatch(setCredentials(data.data));
        } catch {
          // the page shows the error
        }
      },
    }),

    refresh: build.mutation<SessionResponse, void>({
      query: () => ({ url: "/auth/refresh-token", method: "POST" }),
      async onQueryStarted(_arg, { dispatch, queryFulfilled }) {
        try {
          const { data } = await queryFulfilled;
          dispatch(setCredentials(data.data));
        } catch {
          localStorage.removeItem("hasSession");
          dispatch(clearCredentials());
        }
      },
    }),

    logout: build.mutation<{ success: boolean }, void>({
      query: () => ({ url: "/auth/logout", method: "POST" }),
      async onQueryStarted(_arg, { dispatch, queryFulfilled }) {
        try {
          await queryFulfilled;
        } finally {
          localStorage.removeItem("hasSession");
          dispatch(clearCredentials());
          dispatch(baseApi.util.resetApiState());
        }
      },
    }),

    verifyEmailOtp: build.mutation<MessageResponse, VerifyEmailOtpBody>({
      query: (body) => ({ url: "/auth/verify-email-otp", method: "POST", body }),
    }),

    verifyMobileOtp: build.mutation<MessageResponse, VerifyEmailOtpBody>({
      query: (body) => ({ url: "/auth/verify-mobile-otp", method: "POST", body }),
    }),

    resendOtp: build.mutation<MessageResponse, ResendOtpBody>({
      query: (body) => ({ url: "/auth/resend-otp", method: "POST", body }),
    }),
    forgotPassword: build.mutation<MessageResponse, ForgotPasswordBody>({
      query: (body) => ({ url: "/auth/forgot-password", method: "POST", body }),
    }),

    resetPassword: build.mutation<MessageResponse, ResetPasswordBody>({
      query: (body) => ({ url: "/auth/reset-password", method: "POST", body }),
    }),
  }),
});

export const {
  useRegisterMutation,
  useLoginMutation,
  useRefreshMutation,
  useLogoutMutation,
  useVerifyEmailOtpMutation,
  useResendOtpMutation,
  useForgotPasswordMutation,
  useResetPasswordMutation,
  useVerifyMobileOtpMutation,
} = authApi;