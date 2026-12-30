import { useState } from "react";
import {
  requestPasswordReset,
  type PasswordResetRequestErrors,
} from "../../../api/auth";

type Status = "idle" | "submitting" | "success";

export function usePasswordResetRequestForm() {
  const [email, setEmail] = useState("");
  const [errors, setErrors] = useState<PasswordResetRequestErrors>({});
  const [status, setStatus] = useState<Status>("idle");

  async function send() {
    if (status === "submitting") return;

    setErrors({});
    setStatus("submitting");

    const result = await requestPasswordReset({ email });

    if (result.ok) {
      setStatus("success");
    } else {
      setErrors(result.errors);
      setStatus("idle");
    }
  }

  function setField() {
    return (value: string) => {
      setEmail(value);
    };
  }

  function submit(event: React.SyntheticEvent<HTMLFormElement>) {
    event.preventDefault();
    void send();
  }

  return {
    email,
    errors,
    status,
    setField,
    submit,
  };
}
