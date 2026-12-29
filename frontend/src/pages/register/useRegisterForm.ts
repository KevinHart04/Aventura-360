import { useEffect, useState } from "react";
import type { SubmitEvent } from "react";

import { registerAccount } from "../../api/auth";
import type {
  RegisterErrors,
  RegisterField,
  RegisterPayload,
} from "../../api/auth";

type Status = "idle" | "submitting" | "success";

const REDIRECT_DELAY_MS = 2000;

const EMPTY_FORM: RegisterPayload = {
  first_name: "",
  last_name: "",
  email: "",
  password: "",
};

export function useRegisterForm() {
  const [values, setValues] = useState<RegisterPayload>(EMPTY_FORM);
  const [errors, setErrors] = useState<RegisterErrors>({});
  const [status, setStatus] = useState<Status>("idle");

  function setField(field: RegisterField, value: string) {
    setValues((current) => ({ ...current, [field]: value }));
  }

  async function send() {
    setStatus("submitting");
    setErrors({});
    const result = await registerAccount(values);
    if (result.ok) {
      setStatus("success");
      return;
    }
    setErrors(result.errors);
    setStatus("idle");
  }

  function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    void send();
  }

  useEffect(() => {
    if (status !== "success") {
      return;
    }
    const timer = window.setTimeout(() => {
      window.location.assign("/");
    }, REDIRECT_DELAY_MS);
    return () => {
      window.clearTimeout(timer);
    };
  }, [status]);

  return { values, errors, status, setField, submit };
}
