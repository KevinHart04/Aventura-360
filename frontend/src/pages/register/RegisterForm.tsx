import { FormField } from "./FormField";
import styles from "./RegisterPage.module.css";

interface FieldConfig {
  name: "first_name" | "last_name" | "email" | "password";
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
  return (
    <form
      className={styles.form}
      onSubmit={(event) => {
        event.preventDefault();
      }}
    >
      <div className={styles.nameRow}>
        {NAME_FIELDS.map((field) => (
          <FormField key={field.name} id={field.name} {...field} />
        ))}
      </div>
      {ACCOUNT_FIELDS.map((field) => (
        <FormField key={field.name} id={field.name} {...field} />
      ))}
      <button className={styles.submit} type="submit">
        Crear cuenta
      </button>
    </form>
  );
}
