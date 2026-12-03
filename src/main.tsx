import React from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import "./style.css";
import CursorGlow from "./CursorGlow";
createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <App />
    <CursorGlow />
  </React.StrictMode>,
);

if (import.meta.env.PROD && "serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker
      .register("/sw.js", { updateViaCache: "none" })
      .then((registration) => {
        window.addEventListener("online", () => {
          void registration.update().catch(() => {});
        });
      })
      .catch((error) =>
        console.warn("Growly offline setup unavailable", error),
      );
  });
}
