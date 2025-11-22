/* eslint-disable @typescript-eslint/no-explicit-any */
import { io, Socket } from 'socket.io-client';
import { EventEmitter } from 'events';
import type { MessageTypeEnum } from '@/store/chatStore';


interface MessageType{
  type: 'text' | 'image' | 'video' | 'file';
}

export const  MessageStatus = {
  SENT: 'SENT',
  DELIVERED: 'DELIVERED',
  READ: 'READ',
  DELETED: 'DELETED',
  UNREAD: 'UNREAD',
  ARCHIVED: 'ARCHIVED',
  PINNED: 'PINNED',
  EDITED: 'EDITED'
};


export interface Message {
  id: string;
  content: string;
  status: keyof typeof MessageStatus;
  type: keyof typeof MessageTypeEnum;
  caption?: string;
  replyToMessageId?: string;
  forwardedFromMessageId?: string;
  deletedAt?: string;
  editedAt?: string;
  user: User;
  roomId: string; //RoomId is ChatId
  userId: string;
  createdAt: Date;
  updatedAt: Date;
  attachments?: Array<{
    url: string;
    type: MessageType;
    fileName?: string | null;
    mimeType?: string | null;
    size?: number | null;
  }>;
  reactions?: Array<{
    userId: string;
    reaction: string;
  }>;
  metadata?: any;
}



export interface User {
  id: string;
  name: string;
  email: string;
  avatar: string | null;
  status: 'ONLINE' | 'OFFLINE' | 'AWAY' | 'BUSY';
  lastSeen?: string | null;
  isVerified: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Participant {
  id: string;
  roomId: string;
  userId: string;
  role: 'MEMBER' | 'ADMIN' | 'OWNER';
  joinedAt: string;
  isMuted: boolean;
  muteUntil: string | null;
  customTitle: string | null;
  lastReadMessageId: string | null;
  lastReadAt: string | null;
  deletedAt: string | null;
  user: User;
}

export interface Chat {
  id: string;
  name: string;
  description: string | null;
  type: 'DIRECT' | 'GROUP';
  createdAt: string;
  updatedAt: string;
  createdById: string;
  lastMessageAt: string | null;
  participants: Participant[];
  lastMessage?: Message;
  unreadCount?: number;
}

export interface CallData {
  id: string;
  caller: any;
  recipient: any;
  type: 'audio' | 'video';
  status: 'ringing' | 'accepted' | 'rejected' | 'ended';
  startTime?: Date;
  endTime?: Date;
}

class WebSocketManager extends EventEmitter {
  private socket: Socket | null = null;
  private reconnectAttempts = 0;
  private maxReconnectAttempts = 3;
  private reconnectTimeout: any | null = null;

  connect() {
    if (this.socket?.connected) return;
    this.socket = io(import.meta.env.VITE_WS_URL || 'http://localhost:3000', {
      withCredentials: true, // ✅ Send cookies
      transports: ['websocket'],
      reconnection: false,
    });

    this.setupEventListeners();
  }

  private setupEventListeners() {
    if (!this.socket) return;

    this.socket.on('connect', () => {
      this.reconnectAttempts = 0;
      this.emit('connected');
      // Request online users list after connection
      this.getOnlineUsers();
    });
    

    this.socket.on('disconnect', () => {
      this.emit('disconnected');
      this.attemptReconnect();
      console.log('WebSocket disconnected');
    });

    // Handle user status updates
    this.socket.on('user:status', (data: { userId: string; status: 'ONLINE' | 'OFFLINE'; lastSeen?: string }) => {
      this.emit('userStatus', data);
    });

    // Handle online users list
    this.socket.on('user:onlineList', (userIds: string[]) => {
      this.emit('onlineUsers', userIds);
    });

    // Handle new incoming messages
    this.socket.on('message:new', (message: Message) => {
      console.log('[WebSocket] New message received', message);

      this.emit('newMessage', message);
    });

    // Handle message status updates
    this.socket.on('message:status', (data: { messageId: string; status: string; chatId: string }) => {
      this.emit('messageStatus', data);
    });

    // Handle typing status
    this.socket.on('typing', (data: { userId: string; chatId: string; isTyping: boolean }) => {
      this.emit('typing', data);
    });

    // Handle chat updates
    this.socket.on('chat:update', (chat: Chat) => {
      this.emit('chatUpdate', chat);
    });

    this.socket.on('call:incoming', (call: CallData) => {
  this.emit('call:incoming', call);
});

this.socket.on('call:accepted', (call: CallData) => {
  this.emit('call:accepted', call);
});

this.socket.on('call:rejected', (call: CallData) => {
  this.emit('call:rejected', call);
});

this.socket.on('call:ended', (call: CallData) => {
  this.emit('call:ended', call);
});

// Add these event listeners to your setupEventListeners method
this.socket.on('call:sdp', (data: { callId: string; sdp: any }) => {
  console.log('[WebSocket] Received SDP:', data.sdp.type, 'for call:', data.callId);
  this.emit('call:sdp', data);
});

this.socket.on('call:ice-candidate', (data: { callId: string; candidate: any }) => {
  console.log('[WebSocket] Received ICE candidate for call:', data.callId);
  this.emit('call:ice-candidate', data);
});

    this.socket.on('call:status', (call: CallData) => {
      this.emit('callStatus', call);
    });

    this.socket.on('connect_error', (error) => {
      this.emit('error', error);
    });
  }

  private attemptReconnect() {
    if (this.reconnectAttempts >= this.maxReconnectAttempts) {
      console.error('Max reconnection attempts reached');
      return;
    }

    this.reconnectAttempts++;
    const delay = Math.min(1000 * Math.pow(2, this.reconnectAttempts), 10000);

    this.reconnectTimeout = setTimeout(() => {
      console.log(`Reconnection attempt ${this.reconnectAttempts}`);
      this.connect();
    }, delay);
  }

  disconnect() {
    if (this.reconnectTimeout) {
      clearTimeout(this.reconnectTimeout);
    }
    this.socket?.disconnect();
    this.socket = null;
  }
  // New method to get online users
  getOnlineUsers() {
    this.socket?.emit('user:getOnline');
  }

  // ... rest of your WebSocket methods remain unchanged ...
  sendMessage(chatId: string, content: string, type: Message['type'] = 'TEXT', attachments: any[] = []) {
    this.socket?.emit('message:send', { chatId, content, type, attachments });
  }

  setTyping(chatId: string, isTyping: boolean) {
    this.socket?.emit('typing', { chatId, isTyping });
  }

  joinChat(chatId: string) {
    this.socket?.emit('join', { chatId });
  }

  leaveChat(chatId: string) {
    this.socket?.emit('leave', { chatId });
  }

  markAsRead(chatId: string) {
    this.socket?.emit('chat:read', { chatId });
  }

// Call method
 initiateCall(recipientId: string, type: 'audio' | 'video', callId: string) {
  this.socket?.emit('call:initiate', { recipientId, type, callId });
}

acceptCall(callId: string) {
  this.socket?.emit('call:accept', { callId });
}

rejectCall(callId: string) {
  this.socket?.emit('call:reject', { callId });
}

endCall(callId: string) {
  this.socket?.emit('call:end', { callId });
}

joinCallRoom(peerId: string) {
  this.socket?.emit('call:join', { peerId });
}

 // Call signaling methods
sendSDP(callId: string, sdp: RTCSessionDescriptionInit) {
  console.log('[WebSocket] Sending SDP:', sdp.type, 'for call:', callId);
  this.socket?.emit('call:sdp', { callId, sdp });
}

sendIceCandidate(callId: string, candidate: RTCIceCandidateInit) {
  console.log('[WebSocket] Sending ICE candidate for call:', callId);
  this.socket?.emit('call:ice-candidate', { callId, candidate });
}

}

export const wsManager = new WebSocketManager();