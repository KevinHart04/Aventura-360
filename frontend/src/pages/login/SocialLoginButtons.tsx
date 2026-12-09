const API_URL = import.meta.env.VITE_API_URL ?? "http://localhost:8000/api";

import styles from "./SocialLoginButtons.module.css";

interface SocialLoginButtonProps {
  provider: "google" | "facebook" | "instagram";
  label: string;
  icon: string;
  color: string;
}

function SocialLoginButton({
  provider,
  label,
  icon,
  color,
}: SocialLoginButtonProps) {
  function handleClick() {
    window.location.href = `${API_URL}/auth/social/${provider}/`;
  }

  return (
    <button
      className={styles.socialButton}
      style={{ backgroundColor: color }}
      onClick={handleClick}
      type="button"
    >
      <img
        className={styles.socialIcon}
        src={icon}
        alt=""
        width={20}
        height={20}
      />
      <span className={styles.socialLabel}>{label}</span>
    </button>
  );
}

const PROVIDERS: SocialLoginButtonProps[] = [
  {
    provider: "google",
    label: "Continuar con Google",
    icon: "https://www.google.com/favicon.ico",
    color: "#4285F4",
  },
  {
    provider: "facebook",
    label: "Continuar con Facebook",
    icon: "https://www.facebook.com/favicon.ico",
    color: "#1877F2",
  },
  {
    provider: "instagram",
    label: "Continuar con Instagram",
    icon: "https://www.instagram.com/favicon.ico",
    color: "#E4405F",
  },
];

export function SocialLoginButtons() {
  return (
    <div className={styles.socialButtonsContainer}>
      {PROVIDERS.map((provider) => (
        <SocialLoginButton key={provider.provider} {...provider} />
      ))}
    </div>
  );
}
