import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { PropertyModalProvider } from "./context/PropertyModalContext";

import App from "./App.jsx";
import "./index.css";

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <BrowserRouter>
      <PropertyModalProvider>
          <App />
      </PropertyModalProvider>
      
    </BrowserRouter>
  </StrictMode>
);