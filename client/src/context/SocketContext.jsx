import { createContext, useContext, useEffect, useState } from 'react';
import { io } from 'socket.io-client';
import toast from 'react-hot-toast';
import { useAuth } from './AuthContext';
import { SOCKET_URL } from '../utils/config';
import { STATUS_LABELS } from '../utils/format';

const SocketContext = createContext({ tick: 0 });
export const useLiveUpdates = () => useContext(SocketContext);

/**
 * Opens one authenticated socket per logged-in user. Pages that show applications
 * depend on `tick`, so they refetch the moment the server pushes a change.
 */
export function SocketProvider({ children }) {
  const { user } = useAuth();
  const [tick, setTick] = useState(0);

  useEffect(() => {
    if (!user) return undefined;
    const socket = io(SOCKET_URL, { auth: { token: localStorage.getItem('token') } });

    socket.on('application:status', ({ jobTitle, status, note }) => {
      toast.success(`${jobTitle}: ${STATUS_LABELS[status]}${note ? ` (${note})` : ''}`, { duration: 6000 });
      setTick((t) => t + 1);
    });
    socket.on('application:new', ({ jobTitle, applicant }) => {
      toast(`${applicant} applied to ${jobTitle}`, { duration: 6000 });
      setTick((t) => t + 1);
    });
    return () => socket.disconnect();
  }, [user]);

  return <SocketContext.Provider value={{ tick }}>{children}</SocketContext.Provider>;
}
