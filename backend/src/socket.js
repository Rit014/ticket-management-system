import { Server } from "socket.io";
import jwt from "jsonwebtoken";

let io;

export const initSocket = (httpServer) => {
  io = new Server(httpServer, {
    cors: { origin: process.env.CLIENT_URL, credentials: true },
  });

  // Only logged-in users can connect. The user id comes from the verified token.
  io.use((socket, next) => {
    try {
      const token = socket.handshake.auth?.token;
      const payload = jwt.verify(token, process.env.JWT_ACCESS_SECRET);
      socket.data.userId = String(payload.sub);
      next();
    } catch {
      next(new Error("Not authenticated"));
    }
  });

  io.on("connection", (socket) => {
    socket.join(`user:${socket.data.userId}`); // one private room per user
  });

  return io;
};

export const emitToUser = (userId, event, payload) => {
  if (io) io.to(`user:${String(userId)}`).emit(event, payload);
};