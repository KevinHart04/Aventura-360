import { useEffect } from "react";
import type { ReactNode } from "react";

import type { SessionUser } from "../api/session";
import styles from "./RequireSession.module.css";
import { useSession } from "./useSession";

interface RequireSessionProps {
  children: (user: SessionUser) => ReactNode;
}

// * Muestra el contenido solo con sesión iniciada; sin sesión lleva a ingresar
export function RequireSession({ children }: RequireSessionProps) {
  const session = useSession();
  const isGuest = session !== "loading" && session.status === "guest";

  useEffect(() => {
    if (isGuest) {
      // NOTE: replace y no assign, para que el botón Atrás no vuelva acá
      window.location.replace("/login");
    }
  }, [isGuest]);

  if (session === "loading" || session.status === "guest") {
    return (
      <p className={styles.message} role="status">
        Comprobando tu sesión…
      </p>
    );
  }
  if (session.status === "error") {
    return (
      <p className={styles.message} role="alert">
        No pudimos comprobar tu sesión.{" "}
        <a href={window.location.pathname}>Probá de nuevo</a>
      </p>
    );
  }
  return children(session.user);
}
