import type { ReactNode } from "react";

import { SiteFooter } from "./SiteFooter";
import { SiteHeader } from "./SiteHeader";
import styles from "./SiteLayout.module.css";

interface SiteLayoutProps {
  // * En el inicio el menú va transparente, sobre la foto de portada
  overPhoto?: boolean;
  children: ReactNode;
}

export function SiteLayout({ overPhoto = false, children }: SiteLayoutProps) {
  return (
    <div className={styles.layout}>
      <SiteHeader overPhoto={overPhoto} />
      {children}
      <SiteFooter />
    </div>
  );
}
