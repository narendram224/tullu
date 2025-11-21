/* eslint-disable @typescript-eslint/no-explicit-any */
import { api } from "./api";

export const chatAPI = {
  getChats: () => api.get('/rooms'),
  getMessages:  (chatId: string, params?: { page?: number; limit?: number }) =>api.get(`/rooms/${chatId}/messages`, { params }),
 
  sendMessage: async (chatId: string, data: any) =>{
    const result=  await api.post(`/rooms/${chatId}/messages`, data);
    const modifiedData = {
      ...result?.data,
      chatId:result.data.roomId,
    };
    return modifiedData;
  },
  createChat: (userId: string) => api.post('/rooms', { userId }),
  markAsRead: (chatId: string) => api.put(`/rooms/${chatId}/read`),
};