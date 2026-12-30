import { useState } from "react";
import type { SubmitEvent } from "react";

import { loginAccount } from "../../api/auth";
import type { LoginErrors, LoginField, LoginPayload } from "../../api/auth";

type Status = "idle" | "submitting" | "success";

const EMPTY_FORM: LoginPayload = {
  email: "",
  password: "",
};

export function useLoginForm() {
  const [values, setValues] = useState<LoginPayload>(EMPTY_FORM);
  const [errors, setErrors] = useState<LoginErrors>({});
  const [status, setStatus] = useState<Status>("idle");

  function setField(field: LoginField, value: string) {
    setValues((current) => ({ ...current, [field]: value }));
  }

  async function send() {
    setStatus("submitting");
    setErrors({});
    const result = await loginAccount(values);
    if (result.ok) {
      setStatus("success");
      window.location.replace("/");
      return;
    }
    setErrors(result.errors);
    setStatus("idle");
  }

  function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    void send();
  }

  return { values, errors, status, setField, submit };
}
