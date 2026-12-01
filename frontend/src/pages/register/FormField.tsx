import styles from "./RegisterPage.module.css";

interface FormFieldProps {
  id: string;
  label: string;
  type: "text" | "email" | "password";
  autoComplete: string;
  placeholder: string;
}

export function FormField({
  id,
  label,
  type,
  autoComplete,
  placeholder,
}: FormFieldProps) {
  return (
    <div className={styles.field}>
      <label className={styles.label} htmlFor={id}>
        {label}
      </label>
      <input
        id={id}
        name={id}
        className={styles.input}
        type={type}
        autoComplete={autoComplete}
        placeholder={placeholder}
        required
      />
    </div>
  );
}
