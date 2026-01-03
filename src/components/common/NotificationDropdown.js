import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../../config/axios';
import { useSocket } from '../../contexts/SocketContext';
import { formatDistanceToNow } from 'date-fns';
import { FiBell } from 'react-icons/fi';
import toast from 'react-hot-toast';

const NotificationDropdown = ({ onClose }) => {
  const navigate = useNavigate();
  const { socket } = useSocket();
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchNotifications();
  }, []);

  // Listen for real-time notifications
  useEffect(() => {
    if (!socket) return;

    const handleNewNotification = (notification) => {
      setNotifications(prev => [notification, ...prev]);
      setUnreadCount(prev => prev + 1);
      
      // Show toast notification
      toast.success(notification.title || 'New notification', {
        duration: 5000,
        icon: '🔔',
      });
      
      // Refresh notifications list
      fetchNotifications();
    };

    socket.on('new-notification', handleNewNotification);
    
    return () => {
      socket.off('new-notification', handleNewNotification);
    };
  }, [socket]);

  const fetchNotifications = async () => {
    try {
      const response = await api.get('/notifications?limit=10');
      setNotifications(response.data.notifications || []);
      setUnreadCount(response.data.unreadCount || 0);
    } catch (error) {
      console.error('Failed to fetch notifications:', error);
    } finally {
      setLoading(false);
    }
  };

  const markAsRead = async (id) => {
    try {
      await api.put(`/notifications/${id}/read`);
      setNotifications(notifications.map(n => 
        n._id === id ? { ...n, isRead: true } : n
      ));
      setUnreadCount(prev => Math.max(0, prev - 1));
    } catch (error) {
      console.error('Failed to mark notification as read:', error);
    }
  };

  const handleNotificationClick = async (notification) => {
    if (!notification.isRead) {
      await markAsRead(notification._id);
    }
    if (notification.link) {
      navigate(notification.link);
    }
    onClose();
  };

  return (
    <div className="absolute right-0 mt-2 w-80 bg-white rounded-lg shadow-xl border-2 border-black z-50">
      <div className="p-4 border-b-2 border-black">
        <h3 className="text-lg font-semibold text-black">Notifications</h3>
      </div>
      <div className="max-h-96 overflow-y-auto">
        {loading ? (
          <div className="p-4 text-center text-black">Loading...</div>
        ) : notifications.length === 0 ? (
          <div className="p-4 text-center text-gray-600">
            <FiBell className="mx-auto mb-2 text-black" size={32} />
            <p>No notifications</p>
          </div>
        ) : (
          <ul className="divide-y divide-black">
            {notifications.map((notification) => (
              <li
                key={notification._id}
                className={`p-4 hover:bg-gray-100 cursor-pointer border-b border-black ${
                  !notification.isRead ? 'bg-white' : ''
                }`}
                onClick={() => handleNotificationClick(notification)}
              >
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <p className={`text-sm font-medium ${!notification.isRead ? 'text-black' : 'text-gray-700'}`}>
                      {notification.title}
                    </p>
                    <p className="text-xs text-gray-600 mt-1">{notification.message}</p>
                    <p className="text-xs text-gray-500 mt-1">
                      {formatDistanceToNow(new Date(notification.createdAt), { addSuffix: true })}
                    </p>
                  </div>
                  {!notification.isRead && (
                    <span className="ml-2 h-2 w-2 bg-black rounded-full"></span>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
      {notifications.length > 0 && (
        <div className="p-4 border-t-2 border-black">
          <button className="text-sm text-black hover:underline w-full text-center">
            View All
          </button>
        </div>
      )}
    </div>
  );
};

export default NotificationDropdown;


