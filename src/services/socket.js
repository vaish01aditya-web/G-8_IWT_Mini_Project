import { io } from 'socket.io-client';

const SOCKET_URL = import.meta.env.VITE_API_URL || undefined;

export function createCentralPerkSocket(staffToken = '') {
  return io(SOCKET_URL, {
    auth: staffToken ? { token: staffToken } : {},
    transports: ['websocket', 'polling'],
  });
}
