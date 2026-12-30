export const API_URL =
  import.meta.env.VITE_API_URL ?? "http://localhost:8000/api";

export interface RegisterPayload {
  first_name: string;
  last_name: string;
  email: string;
  password: string;
}

export type RegisterField = keyof RegisterPayload;

const ERROR_KEYS = [
  "first_name",
  "last_name",
  "email",
  "password",
  "non_field_errors",
] as const;

export type RegisterErrors = Partial<
  Record<(typeof ERROR_KEYS)[number], string[]>
>;

export type RegisterResult =
  { ok: true } | { ok: false; errors: RegisterErrors };

export interface LoginPayload {
  email: string;
  password: string;
}

export type LoginField = keyof LoginPayload;

export type LoginErrors = Partial<
  Record<LoginField | "non_field_errors", string[]>
>;

export type LoginResult = { ok: true } | { ok: false; errors: LoginErrors };

const NETWORK_ERROR: RegisterErrors = {
  non_field_errors: ["No pudimos conectar con el servidor. Probá de nuevo."],
};

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isStringArray(value: unknown): value is string[] {
  return (
    Array.isArray(value) && value.every((item) => typeof item === "string")
  );
}

function parseErrors(body: unknown): RegisterErrors {
  const errors: RegisterErrors = {};
  if (!isRecord(body)) {
    return { non_field_errors: ["No se pudo crear la cuenta."] };
  }
  for (const key of ERROR_KEYS) {
    const value = body[key];
    if (isStringArray(value)) {
      errors[key] = value;
    }
  }
  return Object.keys(errors).length > 0
    ? errors
    : { non_field_errors: ["No se pudo crear la cuenta."] };
}

async function fetchCsrfToken(): Promise<string> {
  const response = await fetch(`${API_URL}/auth/csrf/`, {
    credentials: "include",
  });
  const body: unknown = await response.json();
  if (!isRecord(body) || typeof body.csrfToken !== "string") {
    throw new Error("Respuesta de CSRF inválida");
  }
  return body.csrfToken;
}

export async function registerAccount(
  payload: RegisterPayload,
): Promise<RegisterResult> {
  try {
    const csrfToken = await fetchCsrfToken();
    const response = await fetch(`${API_URL}/auth/register/`, {
      method: "POST",
      credentials: "include",
      headers: {
        "Content-Type": "application/json",
        "X-CSRFToken": csrfToken,
      },
      body: JSON.stringify(payload),
    });
    if (response.ok) {
      return { ok: true };
    }
    const body: unknown = await response.json().catch(() => null);
    return { ok: false, errors: parseErrors(body) };
  } catch {
    return { ok: false, errors: NETWORK_ERROR };
  }
}

const LOGIN_ERROR_KEYS = ["email", "password", "non_field_errors"] as const;

function parseLoginErrors(body: unknown): LoginErrors {
  const errors: LoginErrors = {};
  if (!isRecord(body)) {
    return { non_field_errors: ["No se pudo iniciar sesión."] };
  }
  for (const key of LOGIN_ERROR_KEYS) {
    const value = body[key];
    if (isStringArray(value)) {
      errors[key] = value;
    }
  }
  return Object.keys(errors).length > 0
    ? errors
    : { non_field_errors: ["No se pudo iniciar sesión."] };
}

export async function loginAccount(
  payload: LoginPayload,
): Promise<LoginResult> {
  try {
    const csrfToken = await fetchCsrfToken();
    const response = await fetch(`${API_URL}/auth/login/`, {
      method: "POST",
      credentials: "include",
      headers: {
        "Content-Type": "application/json",
        "X-CSRFToken": csrfToken,
      },
      body: JSON.stringify(payload),
    });
    if (response.ok) {
      return { ok: true };
    }
    const body: unknown = await response.json().catch(() => null);
    return { ok: false, errors: parseLoginErrors(body) };
  } catch {
    return { ok: false, errors: NETWORK_ERROR };
  }
}

export interface PasswordResetRequestPayload {
  email: string;
}

export type PasswordResetRequestErrors = Partial<
  Record<"email" | "non_field_errors", string[]>
>;

export type PasswordResetRequestResult =
  { ok: true } | { ok: false; errors: PasswordResetRequestErrors };

export interface PasswordResetConfirmPayload {
  token: string;
  password: string;
  password_confirm: string;
}

export type PasswordResetConfirmErrors = Partial<
  Record<
    "token" | "password" | "password_confirm" | "non_field_errors",
    string[]
  >
>;

export type PasswordResetConfirmResult =
  { ok: true } | { ok: false; errors: PasswordResetConfirmErrors };

const PASSWORD_RESET_REQUEST_NETWORK_ERROR: PasswordResetRequestErrors = {
  non_field_errors: ["No pudimos conectar con el servidor. Probá de nuevo."],
};

const PASSWORD_RESET_CONFIRM_NETWORK_ERROR: PasswordResetConfirmErrors = {
  non_field_errors: ["No pudimos conectar con el servidor. Probá de nuevo."],
};

const PASSWORD_RESET_REQUEST_ERROR_KEYS = [
  "email",
  "non_field_errors",
] as const;

function parsePasswordResetRequestErrors(
  body: unknown,
): PasswordResetRequestErrors {
  const errors: PasswordResetRequestErrors = {};
  if (!isRecord(body)) {
    return { non_field_errors: ["No se pudo solicitar la recuperación."] };
  }
  for (const key of PASSWORD_RESET_REQUEST_ERROR_KEYS) {
    const value = body[key];
    if (isStringArray(value)) {
      errors[key] = value;
    }
  }
  return Object.keys(errors).length > 0
    ? errors
    : { non_field_errors: ["No se pudo solicitar la recuperación."] };
}

export async function requestPasswordReset(
  payload: PasswordResetRequestPayload,
): Promise<PasswordResetRequestResult> {
  try {
    const csrfToken = await fetchCsrfToken();
    const response = await fetch(`${API_URL}/auth/password/reset/`, {
      method: "POST",
      credentials: "include",
      headers: {
        "Content-Type": "application/json",
        "X-CSRFToken": csrfToken,
      },
      body: JSON.stringify(payload),
    });
    if (response.ok) {
      return { ok: true };
    }
    const body: unknown = await response.json().catch(() => null);
    return { ok: false, errors: parsePasswordResetRequestErrors(body) };
  } catch {
    return { ok: false, errors: PASSWORD_RESET_REQUEST_NETWORK_ERROR };
  }
}

const PASSWORD_RESET_CONFIRM_ERROR_KEYS = [
  "token",
  "password",
  "password_confirm",
  "non_field_errors",
] as const;

function parsePasswordResetConfirmErrors(
  body: unknown,
): PasswordResetConfirmErrors {
  const errors: PasswordResetConfirmErrors = {};
  if (!isRecord(body)) {
    return { non_field_errors: ["No se pudo restablecer la contraseña."] };
  }
  for (const key of PASSWORD_RESET_CONFIRM_ERROR_KEYS) {
    const value = body[key];
    if (isStringArray(value)) {
      errors[key] = value;
    }
  }
  return Object.keys(errors).length > 0
    ? errors
    : { non_field_errors: ["No se pudo restablecer la contraseña."] };
}

export async function confirmPasswordReset(
  payload: PasswordResetConfirmPayload,
): Promise<PasswordResetConfirmResult> {
  try {
    const csrfToken = await fetchCsrfToken();
    const response = await fetch(`${API_URL}/auth/password/reset/confirm/`, {
      method: "POST",
      credentials: "include",
      headers: {
        "Content-Type": "application/json",
        "X-CSRFToken": csrfToken,
      },
      body: JSON.stringify(payload),
    });
    if (response.ok) {
      return { ok: true };
    }
    const body: unknown = await response.json().catch(() => null);
    return { ok: false, errors: parsePasswordResetConfirmErrors(body) };
  } catch {
    return { ok: false, errors: PASSWORD_RESET_CONFIRM_NETWORK_ERROR };
  }
}
