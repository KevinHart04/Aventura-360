import { useState, useEffect } from "react";
import {
  confirmPasswordReset,
  type PasswordResetConfirmErrors,
} from "../../../api/auth";

export type { PasswordResetConfirmErrors };

type Status = "idle" | "submitting" | "success" | "invalid_token";

export function usePasswordResetConfirmForm() {
  const [password, setPassword] = useState("");
  const [passwordConfirm, setPasswordConfirm] = useState("");
  const [errors, setErrors] = useState<PasswordResetConfirmErrors>({});
  const [status, setStatus] = useState<Status>("idle");

  useEffect(() => {
    const pathname = window.location.pathname;
    const tokenMatch = /^\/recuperar\/([^/]+)$/.exec(pathname);
    if (!tokenMatch) {
      setStatus("invalid_token");
    }
  }, []);

  async function send() {
    const pathname = window.location.pathname;
    const tokenMatch = /^\/recuperar\/([^/]+)$/.exec(pathname);
    const token = tokenMatch ? tokenMatch[1] : null;

    if (!token || status === "submitting") return;

    setErrors({});
    setStatus("submitting");

    const result = await confirmPasswordReset({
      token,
      password,
      password_confirm: passwordConfirm,
    });

    if (result.ok) {
      setStatus("success");
    } else {
      setErrors(result.errors);
      if (result.errors.token) {
        setStatus("invalid_token");
      } else {
        setStatus("idle");
      }
    }
  }

  function setField(field: "password" | "password_confirm") {
    return (value: string) => {
      if (field === "password") {
        setPassword(value);
      } else {
        setPasswordConfirm(value);
      }
    };
  }

  function submit(event: React.SyntheticEvent<HTMLFormElement>) {
    event.preventDefault();
    void send();
  }

  return {
    password,
    passwordConfirm,
    errors,
    status,
    setField,
    submit,
  };
}
