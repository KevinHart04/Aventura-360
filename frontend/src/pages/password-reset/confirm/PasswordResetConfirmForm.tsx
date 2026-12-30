import { FormField } from "../../register/FormField";
import {
  usePasswordResetConfirmForm,
  type PasswordResetConfirmErrors,
} from "./usePasswordResetConfirmForm";
import styles from "./PasswordResetConfirmForm.module.css";

function InvalidTokenView() {
  return (
    <div className={styles.error}>
      <h2 className={styles.errorTitle}>Enlace inválido o expirado</h2>
      <p className={styles.errorText}>
        Este enlace de recuperación no es válido o ha expirado. Los enlaces de
        recuperación expiran a la hora de ser creados y solo se pueden usar una
        vez.
      </p>
      <p className={styles.errorText}>
        Por favor, solicita un nuevo enlace de recuperación.
      </p>
      <a className={styles.requestButton} href="/recuperar">
        Solicitar nuevo enlace
      </a>
    </div>
  );
}

function SuccessView() {
  return (
    <div className={styles.success}>
      <h2 className={styles.successTitle}>¡Contraseña actualizada!</h2>
      <p className={styles.successText}>
        Tu contraseña se ha restablecido correctamente. Ya podés iniciar sesión
        con tu nueva contraseña.
      </p>
      <a className={styles.loginButton} href="/login">
        Iniciar sesión
      </a>
    </div>
  );
}

function PasswordFields({
  password,
  setPassword,
  passwordConfirm,
  setPasswordConfirm,
  errors,
}: {
  password: string;
  setPassword: (value: string) => void;
  passwordConfirm: string;
  setPasswordConfirm: (value: string) => void;
  errors: PasswordResetConfirmErrors;
}) {
  return (
    <>
      <FormField
        label="Nueva contraseña"
        id="password"
        type="password"
        value={password}
        onChange={setPassword}
        errors={errors.password}
        autoComplete="new-password"
        placeholder="••••••••"
      />

      <FormField
        label="Confirmar contraseña"
        id="password_confirm"
        type="password"
        value={passwordConfirm}
        onChange={setPasswordConfirm}
        errors={errors.password_confirm}
        autoComplete="new-password"
        placeholder="••••••••"
      />
    </>
  );
}

function ErrorMessages({ errors }: { errors: PasswordResetConfirmErrors }) {
  return (
    <>
      {errors.non_field_errors && (
        <div className={styles.error} role="alert">
          {errors.non_field_errors.join(", ")}
        </div>
      )}

      {errors.token && (
        <div className={styles.error} role="alert">
          {errors.token.join(", ")}
        </div>
      )}
    </>
  );
}

function LoginLink() {
  return (
    <p className={styles.loginLink}>
      ¿Recordaste tu contraseña? <a href="/login">Iniciá sesión</a>
    </p>
  );
}

export function PasswordResetConfirmForm() {
  const { password, passwordConfirm, errors, status, setField, submit } =
    usePasswordResetConfirmForm();

  if (status === "invalid_token") {
    return <InvalidTokenView />;
  }

  if (status === "success") {
    return <SuccessView />;
  }

  return (
    <form className={styles.form} onSubmit={submit} noValidate>
      <h2 className={styles.title}>Nueva contraseña</h2>
      <p className={styles.subtitle}>
        Ingresá tu nueva contraseña. Debe tener al menos 8 caracteres y no ser
        demasiado común.
      </p>

      <PasswordFields
        password={password}
        setPassword={setField("password")}
        passwordConfirm={passwordConfirm}
        setPasswordConfirm={setField("password_confirm")}
        errors={errors}
      />

      <ErrorMessages errors={errors} />

      <button
        className={styles.submitButton}
        type="submit"
        disabled={status === "submitting"}
      >
        {status === "submitting" ? "Actualizando..." : "Actualizar contraseña"}
      </button>

      <LoginLink />
    </form>
  );
}
