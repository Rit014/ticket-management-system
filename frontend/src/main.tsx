import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { Provider } from "react-redux";
import { BrowserRouter } from "react-router-dom";
import { store } from "./app/store";
import { authApi } from "./features/auth/authApi";
import App from "./App";
import "./index.css";

async function start() {
  if (localStorage.getItem("hasSession")) {
    await store.dispatch(authApi.endpoints.refresh.initiate());
  }

  createRoot(document.getElementById("root")!).render(
    <StrictMode>
      <Provider store={store}>
        <BrowserRouter>
          <App />
        </BrowserRouter>
      </Provider>
    </StrictMode>,
  );
}

start();
