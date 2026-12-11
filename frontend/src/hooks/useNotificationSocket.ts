import { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { io } from "socket.io-client";
import { baseApi } from "../app/api/baseApi";
import type { RootState } from "../app/store";

// Opens one live connection while the user is logged in.
// When the server pushes a notification, the bell and ticket data refresh.
export function useNotificationSocket() {
  const dispatch = useDispatch();
  const token = useSelector((s: RootState) => s.auth.accessToken);

  useEffect(() => {
    if (!token) return;

   const socket = io(import.meta.env.VITE_SOCKET_URL || undefined, { auth: { token } });

    socket.on("notification:new", () => {
      dispatch(baseApi.util.invalidateTags(["Notification", "Ticket"]));
    });

    return () => {
      socket.disconnect();
    };
  }, [token, dispatch]);
}