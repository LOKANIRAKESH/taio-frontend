import React, { useEffect, useState } from 'react';
import { FiBell } from 'react-icons/fi';
import api from '../../config/axios';
import { useSocket } from '../../contexts/SocketContext';

const NotificationButton = ({ onClick, isOpen }) => {
  const { socket } = useSocket();
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    fetchUnreadCount();
    
    // Refresh count when dropdown closes
    if (!isOpen) {
      const interval = setInterval(fetchUnreadCount, 5000);
      return () => clearInterval(interval);
    }
  }, [isOpen]);

  // Listen for real-time notifications
  useEffect(() => {
    if (!socket) return;

    const handleNewNotification = () => {
      fetchUnreadCount();
    };

    socket.on('new-notification', handleNewNotification);
    socket.on('new-order', handleNewNotification);
    
    return () => {
      socket.off('new-notification', handleNewNotification);
      socket.off('new-order', handleNewNotification);
    };
  }, [socket]);

  const fetchUnreadCount = async () => {
    try {
      const response = await api.get('/notifications?limit=1');
      setUnreadCount(response.data.unreadCount || 0);
    } catch (error) {
      console.error('Failed to fetch unread count:', error);
    }
  };

  return (
    <button
      onClick={onClick}
      className="relative text-black hover:underline"
    >
      <FiBell className="text-xl" />
      {unreadCount > 0 && (
        <span className="absolute -top-1 -right-1 bg-black text-white text-xs rounded-full h-5 w-5 flex items-center justify-center border border-white">
          {unreadCount > 9 ? '9+' : unreadCount}
        </span>
      )}
    </button>
  );
};

export default NotificationButton;

