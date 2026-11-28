import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "@ouds/web-orange/dist/css/ouds-web.min.css";
import App from "./App.jsx";
import "./styles.css";

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <App />
  </StrictMode>
);
