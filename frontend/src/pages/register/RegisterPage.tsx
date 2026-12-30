import { useEffect } from "react";
import heroImage from "../../assets/aventura360-hero.png";
import logoImage from "../../assets/aventura360-logo.png";
import arrowIcon from "../../assets/icon-arrow-left.svg";
import { RegisterForm } from "./RegisterForm";
import { SocialLoginButtons } from "../login/SocialLoginButtons";
import styles from "./RegisterPage.module.css";

const API_URL = import.meta.env.VITE_API_URL ?? "http://localhost:8000/api";

export function RegisterPage() {
  useEffect(() => {
    async function checkAuth() {
      try {
        const res = await fetch(`${API_URL}/auth/me/`, {
          credentials: "include",
        });
        if (res.ok) {
          window.location.replace("/");
        }
      } catch {
        // Si falla, no hay sesión o error de red, mostramos el registro
      }
    }
    void checkAuth();
  }, []);

  return (
    <div className={styles.page}>
      <aside className={styles.hero}>
        <img className={styles.heroImage} src={heroImage} alt="" />
        <div className={styles.heroOverlay} />
        <div className={styles.heroContent}>
          <img
            className={styles.logo}
            src={logoImage}
            alt="Aventura 360"
            width={192}
            height={192}
          />
          <p className={styles.tagline}>
            Llegá más alto. Equipate con los mejores expertos de la montaña.
          </p>
        </div>
      </aside>
      <main className={styles.panel}>
        <a className={styles.backLink} href="/">
          Volver al inicio
          <img src={arrowIcon} alt="" width={16} height={16} />
        </a>
        <div className={styles.content}>
          <h1 className={styles.title}>Unite a la aventura.</h1>
          <p className={styles.subtitle}>
            Creá tu cuenta para gestionar pedidos y guardar tus favoritos.
          </p>
          <RegisterForm />
          <SocialLoginButtons />
          <p className={styles.loginPrompt}>
            ¿Ya tenés una cuenta?{" "}
            <a className={styles.loginLink} href="/login">
              Iniciá sesión acá
            </a>
          </p>
        </div>
      </main>
    </div>
  );
}
