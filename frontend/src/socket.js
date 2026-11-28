import { io } from "socket.io-client";

const SOCKET_URL =
  import.meta.env.VITE_SOCKET_URL || "http://127.0.0.1:5001";

const socket = io(SOCKET_URL, {
  autoConnect: true,
  reconnection: true
});

export default socket;