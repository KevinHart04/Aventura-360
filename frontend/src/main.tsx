import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import { Router } from "./Router.tsx";

const root = document.getElementById("root");
if (!root) {
  throw new Error("No se encontró el elemento #root");
}

createRoot(root).render(
  <StrictMode>
    <Router />
  </StrictMode>,
);
