import * as React from "react";
import { createRoot } from "react-dom/client";
import { ModalProvider } from "../src";
import "../src/style.css";
import "./demo.css";
import { App } from "./App";

createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <ModalProvider>
      <App />
    </ModalProvider>
  </React.StrictMode>,
);
