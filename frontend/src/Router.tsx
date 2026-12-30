import { SiteLayout } from "./layout/SiteLayout";
import { CatalogPage } from "./pages/catalog/CatalogPage";
import { HomePage } from "./pages/home/HomePage";
import { LoginPage } from "./pages/login/LoginPage";
import { RegisterPage } from "./pages/register/RegisterPage";
import { PasswordResetRequestPage } from "./pages/password-reset/request/PasswordResetRequestPage";
import { PasswordResetConfirmPage } from "./pages/password-reset/confirm/PasswordResetConfirmPage";

export function Router() {
  const pathname = window.location.pathname;

  if (pathname === "/registro") {
    return <RegisterPage />;
  }
  if (pathname === "/login") {
    return <LoginPage />;
  }
  if (pathname === "/recuperar") {
    return <PasswordResetRequestPage />;
  }
  if (pathname.startsWith("/recuperar/")) {
    return <PasswordResetConfirmPage />;
  }
  if (pathname === "/catalogo") {
    return (
      <SiteLayout>
        <CatalogPage />
      </SiteLayout>
    );
  }
  return (
    <SiteLayout overPhoto>
      <HomePage />
    </SiteLayout>
  );
}
