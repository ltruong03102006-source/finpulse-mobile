export type AuthFlowMode = 'login' | 'register';

export type AuthStep = 'form' | 'otp';

export interface RecentAuthUser {
  fullName: string;
  phone: string;
}

export interface LoginPayload {
  phone: string;
}

export interface RegisterPayload {
  fullName: string;
  phone: string;
  agreedTerms: boolean;
}

export interface VerifyOtpPayload {
  phone: string;
  otp: string;
  mode: AuthFlowMode;
  fullName?: string;
}

export interface AuthActionResult {
  ok: boolean;
  error?: string;
  suggestSwitchMode?: AuthFlowMode;
}
