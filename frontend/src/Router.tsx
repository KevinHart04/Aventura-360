import App from "./App";
import { RegisterPage } from "./pages/register/RegisterPage";

export function Router() {
  if (window.location.pathname === "/registro") {
    return <RegisterPage />;
  }
  return <App />;
}
