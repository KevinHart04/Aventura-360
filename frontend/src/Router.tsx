import { CatalogPage } from "./pages/catalog/CatalogPage";
import { HomePage } from "./pages/home/HomePage";
import { LoginPage } from "./pages/login/LoginPage";
import { RegisterPage } from "./pages/register/RegisterPage";

export function Router() {
  if (window.location.pathname === "/registro") {
    return <RegisterPage />;
  }
  if (window.location.pathname === "/login") {
    return <LoginPage />;
  }
  if (window.location.pathname === "/catalogo") {
    return <CatalogPage />;
  }
  return <HomePage />;
}
