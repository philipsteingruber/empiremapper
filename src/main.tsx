import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import { ModernMap } from "./map/ModernMap";

const root = document.getElementById("root");
if (!root) {
  throw new Error("Missing #root element in index.html");
}

createRoot(root).render(
  <StrictMode>
    <ModernMap />
  </StrictMode>,
);
