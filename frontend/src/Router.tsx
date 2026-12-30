import { SiteLayout } from "./layout/SiteLayout";
import { CatalogPage } from "./pages/catalog/CatalogPage";
import { HomePage } from "./pages/home/HomePage";
import { LoginPage } from "./pages/login/LoginPage";
import { ProductsPanelPage } from "./pages/panel/ProductsPanelPage";
import { RegisterPage } from "./pages/register/RegisterPage";
import { AdminOnly } from "./session/AdminOnly";

export function Router() {
  if (window.location.pathname === "/registro") {
    return <RegisterPage />;
  }
  if (window.location.pathname === "/login") {
    return <LoginPage />;
  }
  if (window.location.pathname === "/catalogo") {
    return (
      <SiteLayout>
        <CatalogPage />
      </SiteLayout>
    );
  }
  if (window.location.pathname === "/panel/productos") {
    return (
      <AdminOnly>
        <ProductsPanelPage />
      </AdminOnly>
    );
  }
  return (
    <SiteLayout overPhoto>
      <HomePage />
    </SiteLayout>
  );
}
