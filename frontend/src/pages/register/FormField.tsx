import styles from "./RegisterPage.module.css";

interface FormFieldProps {
  id: string;
  label: string;
  type: "text" | "email" | "password";
  autoComplete: string;
  placeholder: string;
  value: string;
  errors: string[] | undefined;
  onChange: (value: string) => void;
}

export function FormField({
  id,
  label,
  type,
  autoComplete,
  placeholder,
  value,
  errors,
  onChange,
}: FormFieldProps) {
  const errorId = `${id}-error`;
  const hasErrors = errors !== undefined && errors.length > 0;

  return (
    <div className={styles.field}>
      <label className={styles.label} htmlFor={id}>
        {label}
      </label>
      <input
        id={id}
        className={styles.input}
        type={type}
        autoComplete={autoComplete}
        placeholder={placeholder}
        value={value}
        required
        aria-invalid={hasErrors}
        aria-describedby={hasErrors ? errorId : undefined}
        onChange={(event) => {
          onChange(event.target.value);
        }}
      />
      {hasErrors && (
        <p id={errorId} className={styles.fieldError}>
          {errors.join(" ")}
        </p>
      )}
    </div>
  );
}
