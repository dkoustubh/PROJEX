import { io, Socket } from "socket.io-client";

let socket: Socket | null = null;

export const getSocket = (userId: string, userName?: string, userDept?: string) => {
  if (socket && (socket as any).userId !== userId) {
    socket.disconnect();
    socket = null;
  }

  if (!socket) {
    const serverUrl = typeof window !== 'undefined' 
      ? `http://${window.location.hostname}:5000` 
      : "http://localhost:5000";
      
    socket = io(serverUrl, {
      query: { userId, userName, userDept },
      transports: ["websocket"]
    });
    (socket as any).userId = userId;
  }
  return socket;
};

export const disconnectSocket = () => {
  if (socket) {
    socket.disconnect();
    socket = null;
  }
};
