// One socket per signed-in tab, shared by notifications and the Base chat (spec §10, §12).
// socket.io-client is loaded only when someone signs in, so visitors never download it.

const SOCKET_URL = (import.meta.env.VITE_API_URL || 'http://localhost:5000/api/v1').replace(
  /\/api\/v1\/?$/,
  '',
);

let socket = null;
let currentToken = null;
let connecting = null;
const subscribers = new Set();

/** Connect (or reuse) the socket for this token. */
export const connectSocket = async (token) => {
  if (!token) return null;
  if (socket && currentToken === token) return socket;
  if (connecting && currentToken === token) return connecting;
  disconnectSocket();
  currentToken = token;
  connecting = import('socket.io-client').then(({ io }) => {
    if (currentToken !== token) return null;
    socket = io(SOCKET_URL, { auth: { token }, transports: ['websocket'] });
    subscribers.forEach((fn) => fn(socket));
    connecting = null;
    return socket;
  });
  return connecting;
};

export const disconnectSocket = () => {
  socket?.close();
  socket = null;
  currentToken = null;
  connecting = null;
};

/** Run `fn(socket)` now if connected and again whenever a new socket is created. */
export const onSocket = (fn) => {
  subscribers.add(fn);
  if (socket) fn(socket);
  return () => subscribers.delete(fn);
};

export const getSocket = () => socket;
