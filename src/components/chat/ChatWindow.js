import React, { useEffect, useMemo, useRef, useState } from 'react';
import api from '../../config/axios';
import { useSocket } from '../../contexts/SocketContext';

const ChatWindow = ({ chat, onMessageSent }) => {
  const { socket } = useSocket();
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [typing, setTyping] = useState(false);
  const typingTimeout = useRef(null);
  const bottomRef = useRef(null);

  const otherParticipant = useMemo(() => {
    if (!chat || !chat.participants) return null;
    const currentUserId = chat.currentUserId;
    return chat.participants.find((p) => {
      const pId = typeof p === 'object' ? p._id : p;
      const userId = currentUserId;
      return pId && userId && pId.toString() !== userId.toString();
    });
  }, [chat]);

  const scrollToBottom = () => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  useEffect(() => {
    if (!chat || !chat._id) return;
    const fetchMessages = async () => {
      try {
        const res = await api.get(`/chat/conversations/${chat._id}/messages`);
        if (res.data && res.data.success !== false) {
          setMessages(res.data.messages || []);
        } else {
          console.error('Invalid response format:', res.data);
          setMessages([]);
        }
      } catch (e) {
        console.error('Load messages failed', e);
        const errorMessage = e.response?.data?.message || 'Failed to load messages';
        console.error(errorMessage);
        setMessages([]);
        // Optionally show a user-friendly error
        if (e.response?.status !== 403 && e.response?.status !== 404) {
          // Only show errors for server errors, not permission errors
        }
      }
    };
    fetchMessages();
  }, [chat]);

  useEffect(() => {
    if (!socket || !chat) return;

    const handleReceive = (message) => {
      if (message && message.chatId && chat._id && message.chatId.toString() === chat._id.toString()) {
        setMessages((prev) => {
          // Check if message already exists
          const exists = prev.some(m => m._id && message._id && m._id.toString() === message._id.toString());
          if (exists) return prev;
          return [...prev, message];
        });
        scrollToBottom();
      }
    };

    const handleTyping = (data) => {
      if (data && data.chatId && chat._id && data.chatId.toString() === chat._id.toString()) {
        setTyping(true);
        if (typingTimeout.current) {
          clearTimeout(typingTimeout.current);
        }
        typingTimeout.current = setTimeout(() => setTyping(false), 1500);
      }
    };

    socket.on('receive-message', handleReceive);
    socket.on('user-typing', handleTyping);
    
    return () => {
      socket.off('receive-message', handleReceive);
      socket.off('user-typing', handleTyping);
      if (typingTimeout.current) {
        clearTimeout(typingTimeout.current);
      }
    };
  }, [socket, chat]);

  const handleSend = async () => {
    const content = input.trim();
    if (!content || !chat || loading) return;
    setLoading(true);
    try {
      const res = await api.post('/chat/messages', {
        chatId: chat._id,
        content
      });
      
      if (res.data && res.data.message) {
        setMessages((prev) => [...prev, res.data.message]);
        onMessageSent?.(chat._id, res.data.message);
        setInput('');
        scrollToBottom();
      } else {
        console.error('Invalid response format:', res.data);
      }
    } catch (e) {
      console.error('Send message failed', e);
      if (e.response?.data?.message) {
        alert(e.response.data.message);
      } else {
        alert('Failed to send message. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
      return;
    }
    if (socket && otherParticipant && chat) {
      const participantId = typeof otherParticipant === 'object' ? otherParticipant._id : otherParticipant;
      if (participantId && chat._id) {
        socket.emit('typing', { receiverId: participantId, chatId: chat._id });
      }
    }
  };

  const handleInputChange = (e) => {
    setInput(e.target.value);
    // Emit typing indicator
    if (socket && otherParticipant && chat && e.target.value.trim()) {
      const participantId = typeof otherParticipant === 'object' ? otherParticipant._id : otherParticipant;
      if (participantId && chat._id) {
        socket.emit('typing', { receiverId: participantId, chatId: chat._id });
      }
    }
  };

  if (!chat) {
    return (
      <div className="flex-1 bg-white rounded-lg h-[70vh] flex items-center justify-center text-gray-500">
        <div className="text-center">
          <p className="text-lg mb-2">No conversation selected</p>
          <p className="text-sm">Select a conversation from the list to start chatting</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 bg-white rounded-lg h-[70vh] flex flex-col">
      <div className="px-4 py-3 border-b border-gray-200 font-semibold flex items-center justify-between">
        <span>{otherParticipant?.name || otherParticipant?.email || 'Conversation'}</span>
        {otherParticipant?.role && (
          <span className="text-xs text-gray-500 font-normal capitalize">{otherParticipant.role}</span>
        )}
      </div>
      <div className="flex-1 overflow-y-auto p-4 space-y-3">
        {messages.length === 0 ? (
          <div className="flex items-center justify-center h-full text-gray-500">
            <div className="text-center">
              <p className="mb-2">No messages yet</p>
              <p className="text-sm">Start the conversation!</p>
            </div>
          </div>
        ) : (
          messages.map((m) => {
            const senderId = m.senderId?._id || m.senderId;
            const currentUserId = chat.currentUserId;
            const mine = senderId && currentUserId && senderId.toString() === currentUserId.toString();
            return (
              <div key={m._id || m.createdAt} className={`flex ${mine ? 'justify-end' : 'justify-start'}`}>
                <div className={`${mine ? 'bg-black text-white' : 'bg-gray-100 text-gray-900'} px-3 py-2 rounded-lg max-w-[70%] whitespace-pre-wrap`}>
                  <div className="text-sm">{m.content}</div>
                  <div className={`flex items-center gap-2 text-[10px] mt-1 ${mine ? 'text-gray-200' : 'text-gray-500'}`}>
                    <span>{m.createdAt ? new Date(m.createdAt).toLocaleTimeString() : 'Now'}</span>
                    {mine && (
                      <span title={m.isRead ? 'Read' : 'Sent'}>
                        {m.isRead ? '✓✓' : '✓'}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            );
          })
        )}
        {typing && (
          <div className="text-xs text-gray-500">Typing...</div>
        )}
        <div ref={bottomRef} />
      </div>
      <div className="p-3 border-t border-gray-200 flex items-center gap-2">
        <textarea
          className="flex-1 input-field resize-none h-12"
          placeholder="Type a message..."
          value={input}
          onChange={handleInputChange}
          onKeyDown={handleKeyDown}
          rows={1}
          style={{ minHeight: '48px', maxHeight: '120px' }}
        />
        <button onClick={handleSend} disabled={loading || !input.trim()} className="btn-primary">
          Send
        </button>
      </div>
    </div>
  );
};

export default ChatWindow;
