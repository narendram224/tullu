/* eslint-disable @typescript-eslint/no-explicit-any */
// src/store/chatStore.ts
import { create } from "zustand";
import { devtools, persist } from "zustand/middleware";
import { chatAPI } from "@/service/char.service";
import { wsManager } from "@/service/websocket";
import type { Chat, Message, MessageStatus } from "@/service/websocket";

export enum MessageTypeEnum {
  TEXT = "TEXT",
  IMAGE = "IMAGE",
  VIDEO = "VIDEO",
  AUDIO = "AUDIO",
  FILE = "FILE",
}
interface ChatState {
  chats: Chat[];
  activeChat: Chat | null;
  messages: Record<string, Message[]>;
  loading: boolean;
  error: string | null;
  typingUsers: Record<string, string[]>;
  connectionStatus: "connected" | "disconnected" | "connecting";
  fetchChats: () => Promise<void>;
  selectChat: (chat: Chat) => Promise<void>;
  joinChat: (chatId: string) => void;
  sendMessage: (payload: SendMessagePayload) => Promise<void>;
  markAsRead: (chatId: string) => void;
  setTyping: (chatId: string, isTyping: boolean) => void;
  initialize: () => void;
  cleanup: () => void;
   onlineUsers: Set<string>; // Set of online user IDs
  userStatus: Record<string, { status: 'ONLINE' | 'OFFLINE'; lastSeen?: string }>;
  updateUserStatus: (userId: string, status: 'ONLINE' | 'OFFLINE', lastSeen?: string) => void;
  setOnlineUsers: (userIds: string[]) => void;
  isUserOnline: (userId: string) => boolean;
}

interface SendMessagePayload {
  chatId: string;
  content: {
    content: string;
    type: keyof typeof MessageTypeEnum;
    attachments?: Array<{
      url: string;
      type: keyof typeof MessageTypeEnum;
      fileName?: string | null;
      mimeType?: string | null;
      size?: number | null;
    }>;
  };
}

export const useChatStore = create<ChatState>()(
  devtools(
    persist(
      (set, get) => {

      

        // WebSocket event handlers
        const handleNewMessage = (message: Message) => {
          const { roomId, id: messageId } = message;
          
          console.log("[Store] New message received", message);

          set((state) => {
            const existingMessages = state.messages[roomId] || [];

            // Check if message already exists to prevent duplicates
            const messageExists = existingMessages.some(
              (msg) => msg.id === messageId
            );

            if (messageExists) {
              console.log("[Store] Message already exists, skipping duplicate");
              return state;
            }

            return {
              messages: {
                ...state.messages,
                [roomId]: [...existingMessages, message],
              },
              chats: state.chats.map((chat) =>
                chat.id === roomId
                  ? { ...chat, lastMessage: message }
                  : chat
              ),
            };
          });
        };
        const handleMessageStatusUpdate = (update: {
          messageId: string;
          status: keyof typeof MessageStatus;
          chatId: string;
        }) => {
          set((state) => ({
            messages: {
              ...state.messages,
              [update.chatId]: state.messages[update.chatId]?.map((msg) =>
                msg.id === update.messageId
                  ? { ...msg, status: update.status }
                  : msg
              ),
            },
          }));
        };

        const handleTypingStatus = (data: {
          chatId: string;
          userId: string;
          isTyping: boolean;
        }) => {
          set((state) => {
            const currentTypingUsers = state.typingUsers[data.chatId] || [];
            let newTypingUsers = [...currentTypingUsers];

            if (data.isTyping) {
              if (!currentTypingUsers.includes(data.userId)) {
                newTypingUsers = [...currentTypingUsers, data.userId];
              }
            } else {
              newTypingUsers = currentTypingUsers.filter(
                (id) => id !== data.userId
              );
            }

            return {
              typingUsers: {
                ...state.typingUsers,
                [data.chatId]: newTypingUsers,
              },
            };
          });
        };

        return {
          chats: [],
          activeChat: null,
          messages: {},
          loading: false,
          error: null,
          typingUsers: {},
          connectionStatus: "connecting",

          fetchChats: async () => {
            set({ loading: true, error: null });
            try {
              const response = await chatAPI.getChats();
              console.log("[Response]",response);
              
              set({
                loading: false,
                chats: response.data.map((chat: Chat) => ({
                  ...chat,
                  unreadCount: chat.unreadCount || 0,
                })),
              });
            } catch (error: any) {
              set({ loading: false, error: error.message });
            }
          },

          selectChat: async (chat: Chat) => {
            set({ activeChat: chat });
            try {
              // Join the chat room
              wsManager.joinChat(chat.id);

              // Fetch messages
              const response = await chatAPI.getMessages(chat.id);
              const modifiedData = response?.data?.items
                ?.map((item: any) => ({
                  ...item,
                  chatId: item?.roomId || chat.id,
                }))
                .sort(
                  (a: any, b: any) =>
                    new Date(a.createdAt).getTime() -
                    new Date(b.createdAt).getTime()
                );

              set((state) => ({
                messages: {
                  ...state.messages,
                  [chat.id]: modifiedData,
                },
              }));

              // Mark as read
              get().markAsRead(chat.id);
            } catch (error) {
              console.error("Failed to fetch messages:", error);
            }
          },

          joinChat: (chatId: string) => {
            wsManager.joinChat(chatId);
          },

          sendMessage: async (payload: SendMessagePayload) => {
            try {
              //  await chatAPI.sendMessage(payload.chatId, payload.content);
              wsManager.sendMessage(
                payload.chatId,
                payload.content.content,
                payload.content.type,
                payload.content.attachments
              );
            } catch (error) {
              console.error("Failed to send message:", error);
            }
          },

          markAsRead: (chatId: string) => {
            wsManager.markAsRead(chatId);
            chatAPI.markAsRead(chatId).catch(console.error);
            set((state) => ({
              chats: state.chats.map((chat) =>
                chat.id === chatId ? { ...chat, unreadCount: 0 } : chat
              ),
            }));
          },

          setTyping: (chatId: string, isTyping: boolean) => {
            wsManager.setTyping(chatId, isTyping);
          },

          onlineUsers: new Set<string>(),
        userStatus: {},
           updateUserStatus: (userId: string, status: 'ONLINE' | 'OFFLINE', lastSeen?: string) => {
          set((state) => {
            const newOnlineUsers = new Set(state.onlineUsers);
            
            if (status === 'ONLINE') {
              newOnlineUsers.add(userId);
            } else {
              newOnlineUsers.delete(userId);
            }

            return {
              onlineUsers: newOnlineUsers,
              userStatus: {
                ...state.userStatus,
                [userId]: { status, lastSeen }
              }
            };
          });
        },


           setOnlineUsers: (userIds: string[]) => {
          set({ onlineUsers: new Set(userIds) });
        },

        isUserOnline: (userId: string) => {
          return get().onlineUsers.has(userId);
        },

          initialize: () => {
            // Connect to WebSocket first
            wsManager.connect();

            // Setup WebSocket listeners
            const onNewMessage = (message: Message) => {
              console.log("[Store] New message received", message);
              set((state) => {
                console.log("state.messages", state.messages);
                const chatId = message.roomId;
                const chatMessages = state.messages[chatId] || [];

                // Check for duplicates
                const messageExists = chatMessages.some(
                  (msg) => msg.id === message.id
                );

                if (messageExists) {
                  console.log(
                    "[Store] Message already exists in initialize, skipping"
                  );
                  return state;
                }

                return {
                  messages: {
                    ...state.messages,
                    [chatId]: [...chatMessages, message] as Message[],
                  },
                };
              });
            };

            const onMessageStatus = (update: {
              messageId: string;
              status: keyof typeof MessageStatus;
              chatId: string;
            }) => {
              set((state) => {
                const chatMessages = state.messages[update.chatId] || [];
                return {
                  messages: {
                    ...state.messages,
                    [update.chatId]: chatMessages.map((msg) =>
                      msg.id === update.messageId
                        ? { ...msg, status: update.status }
                        : msg
                    ) as Message[],
                  },
                };
              });
            };

            const onTyping = (data: {
              userId: string;
              chatId: string;
              isTyping: boolean;
            }) => {
              set((state) => {
                const typingUsers = { ...state.typingUsers };
                if (data.isTyping) {
                  typingUsers[data.chatId] = [
                    ...(typingUsers[data.chatId] || []),
                    data.userId,
                  ];
                } else {
                  typingUsers[data.chatId] = (
                    typingUsers[data.chatId] || []
                  ).filter((id) => id !== data.userId);
                }
                return { typingUsers };
              });
            };
            const onOnlineUsers = (userIds: string[]) => {
            get().setOnlineUsers(userIds);
          };

            const onUserStatus = (data: { userId: string; status: 'ONLINE' | 'OFFLINE'; lastSeen?: string }) => {
            get().updateUserStatus(data.userId, data.status, data.lastSeen);
          };

            wsManager.on("newMessage", onNewMessage);
            wsManager.on("messageStatus", onMessageStatus);
            wsManager.on("typing", onTyping);
             wsManager.on('userStatus', onUserStatus);
          wsManager.on('onlineUsers', onOnlineUsers);
            wsManager.on("chatUpdate", (chat: Chat) => {
              set((state) => ({
                chats: state.chats.map((c) =>
                  c.id === chat.id ? { ...c, lastMessage: chat.lastMessage } : c
                ),
              }));
            });

            wsManager.on("connect", () => {
              set({ connectionStatus: "connected" });
              // Re-fetch chats when reconnected
              get().fetchChats();
            });

            wsManager.on("disconnect", () => {
              set({ connectionStatus: "disconnected" });
            });

            // Join all active chats
            const joinActiveChats = () => {
              get().chats.forEach((chat) => {
                wsManager.joinChat(chat.id);
              });
            };

            // Initial fetch of chats
            get().fetchChats().then(joinActiveChats);
          },
          cleanup: () => {
            // Cleanup WebSocket listeners
            wsManager.off("newMessage", handleNewMessage);
            wsManager.off("messageStatus", handleMessageStatusUpdate);
            wsManager.off("typing", handleTypingStatus);
            wsManager.off("chatUpdate", () => {});
            wsManager.off("connect", () => {});
            wsManager.off("disconnect", () => {});
            wsManager.disconnect();
          },
        };
      },
      {
        name: "chat-storage",
        partialize: (state) => ({
          // Only persist these parts of the state
          chats: state.chats,
          messages: state.messages,
        }),
      }
    )
  )
);
