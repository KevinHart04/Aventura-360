import type { RegisterField } from "../../api/auth";
import { FormField } from "./FormField";
import styles from "./RegisterPage.module.css";
import { useRegisterForm } from "./useRegisterForm";

interface FieldConfig {
  name: RegisterField;
  label: string;
  type: "text" | "email" | "password";
  autoComplete: string;
  placeholder: string;
}

const NAME_FIELDS: FieldConfig[] = [
  {
    name: "first_name",
    label: "Nombre",
    type: "text",
    autoComplete: "given-name",
    placeholder: "Juan",
  },
  {
    name: "last_name",
    label: "Apellido",
    type: "text",
    autoComplete: "family-name",
    placeholder: "Pérez",
  },
];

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
    autoComplete: "new-password",
    placeholder: "••••••••",
  },
];

export function RegisterForm() {
  const { values, errors, status, setField, submit } = useRegisterForm();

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

  if (status === "success") {
    return (
      <p className={styles.success} role="status">
        Te registraste exitosamente, redirigiendo al inicio
      </p>
    );
  }

  return (
    <form className={styles.form} onSubmit={submit}>
      <div className={styles.nameRow}>{NAME_FIELDS.map(renderField)}</div>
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
        {status === "submitting" ? "Creando cuenta…" : "Crear cuenta"}
      </button>
    </form>
  );
}
