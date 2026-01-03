import React from 'react';

const ChatList = ({ chats, activeChatId, onSelect, currentUserId }) => {
  return (
    <div className="w-full md:w-80 border-r border-gray-200 bg-white rounded-lg md:rounded-l-lg md:rounded-r-none overflow-y-auto h-[70vh]">
      {chats.length === 0 ? (
        <div className="p-6 text-gray-500 text-center">
          <p className="mb-2">No conversations yet</p>
          <p className="text-sm text-gray-400">Start a conversation from a tailor profile or order page</p>
        </div>
      ) : (
        chats.map((chat) => {
          const other = chat.participants?.find((p) => {
            const pId = typeof p === 'object' ? p._id : p;
            const userId = currentUserId || chat.currentUserId;
            return pId && userId && pId.toString() !== userId.toString();
          });
          const isActive = activeChatId === chat._id;
          
          // Handle unreadCount - can be Map or object
          let unread = 0;
          if (chat.unreadCount) {
            if (chat.unreadCount instanceof Map) {
              unread = chat.unreadCount.get(currentUserId || chat.currentUserId) || 0;
            } else if (typeof chat.unreadCount === 'object') {
              const userId = currentUserId || chat.currentUserId;
              unread = chat.unreadCount[userId] || chat.unreadCount[userId?.toString()] || 0;
            }
          }
          return (
            <button
              key={chat._id}
              onClick={() => onSelect(chat)}
              className={`w-full text-left px-4 py-3 border-b border-gray-100 hover:bg-white ${
                isActive ? 'bg-white' : ''
              }`}
            >
              <div className="flex items-center justify-between">
                <div className="font-medium text-gray-900">{other?.name || 'Conversation'}</div>
                {unread > 0 && (
                  <span className="inline-flex items-center justify-center text-xs font-semibold px-2 py-1 bg-gray-200 text-black rounded-full">
                    {unread}
                  </span>
                )}
              </div>
              <div className="text-sm text-gray-500 truncate">
                {chat.lastMessage?.content || 'No messages yet'}
              </div>
              <div className="text-xs text-gray-400">
                {chat.lastMessage?.sentAt ? new Date(chat.lastMessage.sentAt).toLocaleString() : ''}
              </div>
            </button>
          );
        })
      )}
    </div>
  );
};

export default ChatList;
