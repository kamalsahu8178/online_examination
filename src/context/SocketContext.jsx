import React, { createContext, useContext, useEffect, useState } from 'react';
import { mockSocket } from '../mock/mockSocket';
import { useAuth } from './AuthContext';

const SocketContext = createContext(null);

export const SocketProvider = ({ children }) => {
  const { user } = useAuth();
  const [socket, setSocket] = useState(null);
  const [connected, setConnected] = useState(false);
  const [notifications, setNotifications] = useState([]);

  useEffect(() => {
    const handleConnect = () => {
      setConnected(true);
      if (user?._id && user?.role === 'student') {
        mockSocket.emit('join:student_room', user._id);
      }
    };

    const handleDisconnect = () => {
      setConnected(false);
    };

    const handlePublished = (data) => {
      addToast({
        title: 'New Examination Published!',
        message: `${data.title} (${data.course}) has been scheduled.`,
        type: 'info'
      });
    };

    const handleResultsReleased = (data) => {
      addToast({
        title: 'Results Published!',
        message: `Results for ${data.title} are now released and available for review.`,
        type: 'success'
      });
    };

    mockSocket.on('connect', handleConnect);
    mockSocket.on('disconnect', handleDisconnect);
    mockSocket.on('exam:published', handlePublished);
    mockSocket.on('exam:results_released', handleResultsReleased);

    mockSocket.connect();
    setSocket(mockSocket);

    return () => {
      mockSocket.off('connect', handleConnect);
      mockSocket.off('disconnect', handleDisconnect);
      mockSocket.off('exam:published', handlePublished);
      mockSocket.off('exam:results_released', handleResultsReleased);
      mockSocket.disconnect();
    };
  }, [user?._id, user?.role]);

  const addToast = (toast) => {
    const id = Date.now() + Math.random().toString();
    setNotifications((prev) => [...prev, { ...toast, id }]);
    setTimeout(() => {
      setNotifications((prev) => prev.filter((n) => n.id !== id));
    }, 6000);
  };

  const removeToast = (id) => {
    setNotifications((prev) => prev.filter((n) => n.id !== id));
  };

  return (
    <SocketContext.Provider
      value={{
        socket,
        connected,
        notifications,
        addToast,
        removeToast
      }}
    >
      {children}
    </SocketContext.Provider>
  );
};

export const useSocket = () => useContext(SocketContext);
