import type { LoginField } from "../../api/auth";
import { FormField } from "../register/FormField";
import styles from "./LoginPage.module.css";
import { useLoginForm } from "./useLoginForm";

interface FieldConfig {
  name: LoginField;
  label: string;
  type: "email" | "password";
  autoComplete: string;
  placeholder: string;
}

const ACCOUNT_FIELDS: FieldConfig[] = [
  {
    name: "email",
    label: "Correo electrónico",
    type: "email",
    autoComplete: "email",
    placeholder: "tu@email.com",
  },
  {
    name: "password",
    label: "Contraseña",
    type: "password",
    autoComplete: "current-password",
    placeholder: "••••••••",
  },
];

export function LoginForm() {
  const { values, errors, status, setField, submit } = useLoginForm();

  if (status === "success") {
    return (
      <p className={styles.success} role="status">
        ¡Bienvenido de vuelta! Ya iniciaste sesión.
      </p>
    );
  }

  const renderField = (field: FieldConfig) => (
    <FormField
      key={field.name}
      id={field.name}
      label={field.label}
      type={field.type}
      autoComplete={field.autoComplete}
      placeholder={field.placeholder}
      value={values[field.name]}
      errors={errors[field.name]}
      onChange={(value) => {
        setField(field.name, value);
      }}
    />
  );

  return (
    <form className={styles.form} onSubmit={submit}>
      {ACCOUNT_FIELDS.map(renderField)}
      {errors.non_field_errors && (
        <p className={styles.formError} role="alert">
          {errors.non_field_errors.join(" ")}
        </p>
      )}
      <button
        className={styles.submit}
        type="submit"
        disabled={status === "submitting"}
      >
        {status === "submitting" ? "Iniciando sesión…" : "Iniciar sesión"}
      </button>
    </form>
  );
}
