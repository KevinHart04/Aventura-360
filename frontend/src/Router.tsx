import App from "./App";
import { LoginPage } from "./pages/login/LoginPage";
import { RegisterPage } from "./pages/register/RegisterPage";

export function Router() {
  if (window.location.pathname === "/registro") {
    return <RegisterPage />;
  }
  if (window.location.pathname === "/login") {
    return <LoginPage />;
  }
  return <App />;
}
