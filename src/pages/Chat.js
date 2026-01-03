import React, { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import Header from '../components/common/Header';
import Sidebar from '../components/common/Sidebar';
import { useAuth } from '../contexts/AuthContext';
import { useSocket } from '../contexts/SocketContext';
import api from '../config/axios';
import ChatList from '../components/chat/ChatList';
import ChatWindow from '../components/chat/ChatWindow';

const Chat = () => {
  const { user } = useAuth();
  const { socket } = useSocket();
  const [searchParams] = useSearchParams();
  const [chats, setChats] = useState([]);
  const [activeChat, setActiveChat] = useState(null);
  const [loading, setLoading] = useState(true);

  const currentUserId = useMemo(() => user?.id, [user]);

  useEffect(() => {
    const loadConversations = async () => {
      setLoading(true);
      try {
        const res = await api.get('/chat/conversations');
        const enriched = (res.data.chats || []).map((c) => ({ ...c, currentUserId }));
        setChats(enriched);
        const targetId = searchParams.get('chatId');
        if (targetId) {
          const found = enriched.find((c) => c._id === targetId);
          setActiveChat(found || enriched[0] || null);
        } else if (enriched.length > 0) {
          setActiveChat(enriched[0]);
        }
      } catch (e) {
        console.error('Failed to load conversations', e);
      } finally {
        setLoading(false);
      }
    };
    if (currentUserId) loadConversations();
  }, [currentUserId, searchParams]);

  useEffect(() => {
    if (!socket || !currentUserId) return;
    const handleReceive = (message) => {
      if (!message || !message.chatId) return;
      
      setChats((prev) => {
        const idx = prev.findIndex((c) => c._id && message.chatId && c._id.toString() === message.chatId.toString());
        if (idx === -1) return prev;
        const copy = [...prev];
        const chat = { ...copy[idx] };
        chat.lastMessage = {
          content: message.content,
          senderId: message.senderId?._id || message.senderId,
          sentAt: message.createdAt || new Date(),
        };
        // bump unread for inactive
        if (!activeChat || !activeChat._id || !chat._id || activeChat._id.toString() !== chat._id.toString()) {
          const key = currentUserId;
          const unreadMap = { ...(chat.unreadCount || {}) };
          // Handle both string and ObjectId keys
          unreadMap[key] = (unreadMap[key] || unreadMap[key?.toString()] || 0) + 1;
          chat.unreadCount = unreadMap;
        }
        copy[idx] = chat;
        // move to top
        copy.sort((a, b) => {
          const dateA = a.lastMessage?.sentAt ? new Date(a.lastMessage.sentAt) : new Date(0);
          const dateB = b.lastMessage?.sentAt ? new Date(b.lastMessage.sentAt) : new Date(0);
          return dateB - dateA;
        });
        return copy;
      });
      
      // If this message is for the active chat, update it too
      if (activeChat && activeChat._id && message.chatId && activeChat._id.toString() === message.chatId.toString()) {
        setActiveChat(prev => {
          if (!prev) return prev;
          return {
            ...prev,
            lastMessage: {
              content: message.content,
              senderId: message.senderId?._id || message.senderId,
              sentAt: message.createdAt || new Date(),
            }
          };
        });
      }
    };
    socket.on('receive-message', handleReceive);
    return () => socket.off('receive-message', handleReceive);
  }, [socket, activeChat, currentUserId]);

  const handleSelectChat = (chat) => {
    // reset unread for current user
    if (chat) {
      const key = currentUserId;
      chat.unreadCount = { ...(chat.unreadCount || {}), [key]: 0 };
    }
    setActiveChat(chat);
  };

  const handleMessageSent = (chatId, message) => {
    setChats((prev) => {
      const idx = prev.findIndex((c) => c._id === chatId);
      if (idx === -1) return prev;
      const copy = [...prev];
      const chat = { ...copy[idx] };
      chat.lastMessage = {
        content: message.content,
        senderId: message.senderId?._id || message.senderId,
        sentAt: message.createdAt || new Date(),
      };
      copy[idx] = chat;
      copy.sort((a, b) => {
        const dateA = a.lastMessage?.sentAt ? new Date(a.lastMessage.sentAt) : new Date(0);
        const dateB = b.lastMessage?.sentAt ? new Date(b.lastMessage.sentAt) : new Date(0);
        return dateB - dateA;
      });
      return copy;
    });
    
    // Update active chat if it's the current one
    if (activeChat && activeChat._id === chatId) {
      setActiveChat(prev => {
        if (!prev) return prev;
        return {
          ...prev,
          lastMessage: {
            content: message.content,
            senderId: message.senderId?._id || message.senderId,
            sentAt: message.createdAt || new Date(),
          }
        };
      });
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-white">
      <Header />
      <div className="flex flex-grow">
        <Sidebar user={user} />
        <main className="flex-grow ml-64 p-6">
          <h1 className="text-3xl font-bold mb-4">Messages</h1>
          {loading ? (
            <div className="card p-6">Loading conversations...</div>
          ) : (
            <div className="card p-0 overflow-hidden">
              <div className="flex flex-col md:flex-row">
                <ChatList chats={chats} activeChatId={activeChat?._id} onSelect={handleSelectChat} currentUserId={currentUserId} />
                <ChatWindow chat={activeChat} onMessageSent={handleMessageSent} />
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
};

export default Chat;
