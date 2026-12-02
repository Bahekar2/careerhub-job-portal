export const API_URL = import.meta.env.VITE_API_URL || '/api';
// Socket.IO lives on the API origin (without the /api suffix). Empty string = same origin (dev proxy).
export const SOCKET_URL = API_URL.startsWith('http') ? API_URL.replace(/\/api\/?$/, '') : undefined;
