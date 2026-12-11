import { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { io } from "socket.io-client";
import { baseApi } from "../app/api/baseApi";
import type { RootState } from "../app/store";

// In development, the Vite proxy forwards the connection to the backend.
// In production, VITE_API_URL points to the backend (for example on Render).
const SOCKET_URL = import.meta.env.VITE_API_URL || undefined;

export function useNotificationSocket() {
  const dispatch = useDispatch();
  const token = useSelector((s: RootState) => s.auth.accessToken);

  useEffect(() => {
    if (!token) return;

    const socket = io(SOCKET_URL, { auth: { token } });

    socket.on("notification:new", () => {
      dispatch(baseApi.util.invalidateTags(["Notification", "Ticket"]));
    });

    socket.on("connect_error", (err) => console.error("Socket error:", err.message));

    return () => {
      socket.disconnect();
    };
  }, [token, dispatch]);
}