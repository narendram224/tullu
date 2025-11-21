/* eslint-disable react-refresh/only-export-components */
/* eslint-disable @typescript-eslint/no-unused-vars */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { createContext, useContext, useReducer, useEffect, useCallback } from 'react';
import { wsManager } from '@/service/websocket';
import type { ReactNode } from 'react';
import type { Message, Chat } from '@/service/websocket';
import { chatAPI } from '@/service/char.service';



interface ChatState {
  chats: Chat[];
  activeChat: Chat | null;
  messages: Record<string, Array<Omit<Message, 'status'> & { status: 'sent' | 'delivered' | 'read' | string }>>;
  loading: boolean;
  error: string | null;
  typingUsers: Record<string, string[]>;
  connectionStatus: 'connected' | 'disconnected' | 'connecting';
}

type ChatAction =
  | { type: 'FETCH_CHATS_START' }
  | { type: 'FETCH_CHATS_SUCCESS'; payload: Chat[] }
  | { type: 'FETCH_CHATS_FAILURE'; payload: string }
  | { type: 'SET_ACTIVE_CHAT'; payload: Chat }
  | { type: 'ADD_MESSAGE'; payload: { chatId: string; message: Message } }
  | { type: 'UPDATE_MESSAGE_STATUS'; payload: { messageId: string; status: string } }
  | { type: 'UPDATE_CHAT'; payload: Chat }
  | { type: 'SET_TYPING'; payload: { chatId: string; userId: string; isTyping: boolean } }
  | { type: 'SET_CONNECTION_STATUS'; payload: ChatState['connectionStatus'] }
  | { type: 'CLEAR_ERROR' };

const initialState: ChatState = {
  chats: [],
  activeChat: null,
  messages: {},
  loading: false,
  error: null,
  typingUsers: {},
  connectionStatus: 'connecting',
};

const chatReducer = (state: ChatState, action: ChatAction): ChatState => {
  switch (action.type) {
    case 'FETCH_CHATS_START':
      return { ...state, loading: true, error: null };
    case 'FETCH_CHATS_SUCCESS':
      return { 
        ...state, 
        loading: false, 
        chats: action.payload.map(chat => ({
          ...chat,
          unreadCount: chat.unreadCount || 0
        })) 
      };
    case 'FETCH_CHATS_FAILURE':
      return { ...state, loading: false, error: action.payload };
    case 'SET_ACTIVE_CHAT':
      return { ...state, activeChat: action.payload };
    case 'ADD_MESSAGE': {
      const { chatId, message } = action.payload;
      const chatMessages = state.messages[chatId] || [];
      return {
        ...state,
        messages: {
          ...state.messages,
          [chatId]: [...chatMessages, message],
        },
        chats: state.chats.map(chat =>
          chat.id === chatId ? { ...chat, lastMessage: message } : chat
        ),
      };
    }
    case 'UPDATE_MESSAGE_STATUS':
      return {
        ...state,
        messages: Object.fromEntries(
          Object.entries(state.messages).map(([chatId, messages]) => [
            chatId,
            messages.map(msg =>
              msg.id === action.payload.messageId
                ? { ...msg, status: action.payload.status }
                : msg
            ),
          ])
        ),
      };
    case 'UPDATE_CHAT':
      return {
        ...state,
        chats: state.chats.map(chat =>
          chat.id === action.payload.id ? action.payload : chat
        ),
      };
    case 'SET_TYPING': {
      const { chatId, userId, isTyping } = action.payload;
      const users = state.typingUsers[chatId] || [];
      const updatedUsers = isTyping
        ? [...new Set([...users, userId])]
        : users.filter(id => id !== userId);
      return {
        ...state,
        typingUsers: {
          ...state.typingUsers,
          [chatId]: updatedUsers,
        },
      };
    }
    case 'SET_CONNECTION_STATUS':
      return { ...state, connectionStatus: action.payload };
    case 'CLEAR_ERROR':
      return { ...state, error: null };
    default:
      return state;
  }
};

interface ChatContextType extends ChatState {
  fetchChats: () => Promise<void>;
  selectChat: (chat: Chat) => Promise<void>;
  sendMessage: (content: string, type?: Message['type'], metadata?: any) => void;
  markAsRead: (chatId: string) => void;
  clearError: () => void;
}

const ChatContext = createContext<ChatContextType | undefined>(undefined);

export const ChatProvider = ({ children }: { children: ReactNode }) => {
  const [state, dispatch] = useReducer(chatReducer, initialState);

    const setupWebSocketListeners = () => {
    wsManager.on('connected', () => {
      dispatch({ type: 'SET_CONNECTION_STATUS', payload: 'connected' });
    });

    wsManager.on('disconnected', () => {
      dispatch({ type: 'SET_CONNECTION_STATUS', payload: 'disconnected' });
    });

    wsManager.on('newMessage', (message: Message) => {
      dispatch({ type: 'ADD_MESSAGE', payload: { chatId: message.chatId, message } });
    });

    wsManager.on('messageStatus', ({ messageId, status }) => {
      dispatch({ type: 'UPDATE_MESSAGE_STATUS', payload: { messageId, status } });
    });

    wsManager.on('chatUpdate', (chat: Chat) => {
      dispatch({ type: 'UPDATE_CHAT', payload: chat });
    });

    wsManager.on('error', (error) => {
      dispatch({ type: 'FETCH_CHATS_FAILURE', payload: error.message });
    });
  };
  useEffect(() => {
    setupWebSocketListeners();
    return () => {
      wsManager.disconnect();
    };
  }, []);



  const fetchChats = useCallback(async () => {
    try {
      dispatch({ type: 'FETCH_CHATS_START' });
      const response = await chatAPI.getChats();
      dispatch({ type: 'FETCH_CHATS_SUCCESS', payload: response.data });
    } catch (error: any) {
      dispatch({ type: 'FETCH_CHATS_FAILURE', payload: error.message });
    }
  }, []);

    const markAsRead = useCallback((chatId: string) => {
    wsManager.markAsRead(chatId);
    chatAPI.markAsRead(chatId).catch(console.error);
    
    // Update the unread count in the state
    setState(state => ({
      ...state,
      chats: state.chats.map(chat => 
        chat.id === chatId 
          ? { ...chat, unreadCount: 0 } 
          : chat
      )
    }));
  }, []);

  const selectChat = useCallback(async (chat: Chat) => {
    dispatch({ type: 'SET_ACTIVE_CHAT', payload: chat });
    
    // Load messages for chat
    try {
      const response = await chatAPI.getMessages(chat.id);
      dispatch({
        type: 'FETCH_CHATS_SUCCESS',
        payload: state.chats, // Keep existing chats
      });
      // In real implementation, you'd load messages here
    } catch (error) {
      console.error('Failed to load messages:', error);
    }
    

    // Mark as read
    if (chat.unreadCount > 0) {
      markAsRead(chat.id);
    }
  }, [state.chats]);

  const sendMessage = useCallback((content: string, type: Message['type'] = 'text', metadata?: any) => {
    if (!state.activeChat) return;
    
    wsManager.sendMessage(state.activeChat.id, content, type, metadata);
    
    // Optimistic update
    const tempMessage: Message = {
      id: `temp-${Date.now()}`,
      chatId: state.activeChat.id,
      senderId: 'current-user',
      content,
      type,
      timestamp: new Date(),
      status: 'sent',
      metadata,
    };
    
    dispatch({ type: 'ADD_MESSAGE', payload: { chatId: state.activeChat.id, message: tempMessage } });
  }, [state.activeChat]);



  const clearError = useCallback(() => {
    dispatch({ type: 'CLEAR_ERROR' });
  }, []);

  return (
    <ChatContext.Provider
      value={{
        ...state,
        fetchChats,
        selectChat,
        sendMessage,
        markAsRead,
        clearError,
      }}
    >
      {children}
    </ChatContext.Provider>
  );
};

export const useChat = () => {
  const context = useContext(ChatContext);
  if (context === undefined) {
    throw new Error('useChat must be used within a ChatProvider');
  }
  return context;
};