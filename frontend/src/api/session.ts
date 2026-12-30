import { API_URL, isRecord } from "./auth";

export interface SessionUser {
  id: number;
  email: string;
  first_name: string;
  last_name: string;
  is_staff: boolean;
}

export type SessionResult =
  | { status: "user"; user: SessionUser }
  | { status: "guest" }
  | { status: "error" };

function isSessionUser(value: unknown): value is SessionUser {
  return (
    isRecord(value) &&
    typeof value.id === "number" &&
    typeof value.email === "string" &&
    typeof value.first_name === "string" &&
    typeof value.last_name === "string" &&
    typeof value.is_staff === "boolean"
  );
}

export async function fetchSession(): Promise<SessionResult> {
  try {
    const response = await fetch(`${API_URL}/auth/me/`, {
      credentials: "include",
    });
    if (response.status === 401 || response.status === 403) {
      return { status: "guest" };
    }
    const body: unknown = await response.json();
    return isSessionUser(body)
      ? { status: "user", user: body }
      : { status: "error" };
  } catch {
    return { status: "error" };
  }
}
