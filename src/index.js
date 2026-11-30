import React from "react";
import ReactDOM from "react-dom/client";
import "./index.css";
import "./styles/app-system.css";
import "./styles/feature-theme.css";
import "./styles/native-shell.css";
import "./features/growth/Growth.css";
import App from "./App";
import { BrowserRouter } from "react-router-dom";

const root = ReactDOM.createRoot(document.getElementById("root"));
root.render(
  <React.StrictMode>
    <BrowserRouter
      future={{
        v7_startTransition: true,
        v7_relativeSplatPath: true,
      }}
    >
      <App />
    </BrowserRouter>
  </React.StrictMode>
);
