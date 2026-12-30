import { FormField } from "../../register/FormField";
import { usePasswordResetRequestForm } from "./usePasswordResetRequestForm";
import styles from "./PasswordResetRequestForm.module.css";

function SuccessView() {
  return (
    <div className={styles.success}>
      <h2 className={styles.successTitle}>¡Revisá tu correo!</h2>
      <p className={styles.successText}>
        Si el correo existe en nuestro sistema, recibirás un enlace para
        restablecer tu contraseña en los próximos minutos.
      </p>
      <p className={styles.successText}>
        El enlace expira en 1 hora y solo se puede usar una vez.
      </p>
      <a className={styles.backButton} href="/login">
        Volver al login
      </a>
    </div>
  );
}

export function PasswordResetRequestForm() {
  const { email, errors, status, setField, submit } =
    usePasswordResetRequestForm();

  if (status === "success") {
    return <SuccessView />;
  }

  return (
    <form className={styles.form} onSubmit={submit} noValidate>
      <h2 className={styles.title}>Recuperá tu contraseña</h2>
      <p className={styles.subtitle}>
        Ingresá tu correo electrónico y te enviaremos un enlace para crear una
        nueva contraseña.
      </p>

      <FormField
        label="Correo electrónico"
        id="email"
        type="email"
        value={email}
        onChange={setField()}
        errors={errors.email}
        autoComplete="email"
        placeholder="tu@email.com"
      />

      {errors.non_field_errors && (
        <div className={styles.error} role="alert">
          {errors.non_field_errors.join(", ")}
        </div>
      )}

      <button
        className={styles.submitButton}
        type="submit"
        disabled={status === "submitting"}
      >
        {status === "submitting"
          ? "Enviando..."
          : "Enviar enlace de recuperación"}
      </button>

      <p className={styles.loginLink}>
        ¿Recordaste tu contraseña? <a href="/login">Iniciá sesión</a>
      </p>
    </form>
  );
}
