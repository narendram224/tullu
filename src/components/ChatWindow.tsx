/* eslint-disable @typescript-eslint/no-explicit-any */
import { useState, useRef, useEffect, useCallback } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { useCallStore } from '@/store/callStore';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Skeleton } from '@/components/ui/skeleton';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { Badge } from '@/components/ui/badge';
import {
  Phone,
  Video,
  Search,
  Paperclip,
  Camera,
  Mic,
  Send,
  Smile,
  Check,
  CheckCheck,
  Clock,
  File,
  Image as ImageIcon,
  Video as VideoIcon,
  Music,
  Download,
  MessageCircle,
  Ellipsis,
  CornerDownLeft,
  PhoneOff,
} from 'lucide-react';
import { format, isToday, isYesterday } from 'date-fns';
import { cn } from '@/lib/utils';
import { MessageTypeEnum, useChatStore } from '@/store/chatStore';
import { MessageStatus, wsManager } from '@/service/websocket';

// Call Components
import { IncomingCallModal } from './IncomingCallModal';
import { ActiveCallModal } from './ActiveCallModal';

interface MessageGroup {
  date: string;
  messages: any[];
}

export function ChatWindow() {
  const { 
    activeChat, 
    messages, 
    loading, 
    sendMessage, 
    setTyping,
    markAsRead,
    connectionStatus ,
     isUserOnline
  } = useChatStore();
  
  const { user } = useAuth();
  const {
    // Call state
    activeCall,
    callStatus,
    isCallInProgress,
    isIncomingCall,
    localStream,
    remoteStream,
    isMuted,
    isVideoEnabled,
    isScreenSharing,
    
    // Call actions
    initiateCall,
    acceptCall,
    rejectCall,
    endCall,
    toggleMute,
    toggleVideo,
    toggleScreenShare,
    // Peer state
    connectionStatus: peerStatus,
    error: callError,
  } = useCallStore();
  
  const [messageInput, setMessageInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [typingUsers, setTypingUsers] = useState<Set<string>>(new Set());
  const [attachmentLoading, setAttachmentLoading] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const scrollAreaRef = useRef<HTMLDivElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const lastTypingRef = useRef<number>(0);
  const typingTimeoutRef = useRef<any>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const chatMessages = activeChat ? messages[activeChat.id] || [] : [];

  // Group messages by date
  const groupMessagesByDate = (messages: any[]): MessageGroup[] => {
    const groups: { [key: string]: any[] } = {};
    
    messages.forEach(message => {
      const date = new Date(message.createdAt).toDateString();
      if (!groups[date]) {
        groups[date] = [];
      }
      groups[date].push(message);
    });

    return Object.entries(groups).map(([date, messages]) => ({
      date,
      messages: messages.sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime())
    }));
  };

  const messageGroups = groupMessagesByDate(chatMessages);

  // Format date for display
  const formatGroupDate = (dateString: string) => {
    const date = new Date(dateString);
    if (isToday(date)) return 'Today';
    if (isYesterday(date)) return 'Yesterday';
    return format(date, 'MMMM d, yyyy');
  };

  // Handle WebSocket events
  useEffect(() => {
    if (!activeChat) return;

    markAsRead(activeChat.id);

    const onNewMessage = (message: any) => {
      if (message.roomId === activeChat.id) {
        setTimeout(() => {
          scrollToBottom();
        }, 100);
      }
    };

    const onTyping = (data: { userId: string; isTyping: boolean }) => {
      if (data.userId !== user?.id) {
        setTypingUsers(prev => {
          const newSet = new Set(prev);
          if (data.isTyping) {
            newSet.add(data.userId);
          } else {
            newSet.delete(data.userId);
          }
          return newSet;
        });
      }
    };

    wsManager.on('newMessage', onNewMessage);
    wsManager.on('typing', onTyping);

    return () => {
      wsManager.off('newMessage', onNewMessage);
      wsManager.off('typing', onTyping);
      wsManager.leaveChat(activeChat.id);
    };
  }, [activeChat?.id, user?.id, markAsRead]);

  // Handle scroll events
  const handleScroll = (e: React.UIEvent<HTMLDivElement>) => {
    const { scrollTop, scrollHeight, clientHeight } = e.currentTarget;
    setIsScrolled(scrollHeight - scrollTop - clientHeight > 100);
  };

  const scrollToBottom = useCallback(() => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, []);

  useEffect(() => {
    if (!isScrolled) {
      scrollToBottom();
    }
  }, [chatMessages, isScrolled, scrollToBottom]);

  const getParticipant = () => {
    if (!activeChat || !user) return null;
    return activeChat.participants.find(p => p.userId !== user.id)?.user;
  };

  const allParticipants = activeChat?.participants?.map(p => p.user) || [];

  console.log("allParticipants",allParticipants);

  const participant = getParticipant();

  // Typing indicator handler
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setMessageInput(e.target.value);
    
    const now = Date.now();
    if (!isTyping && now - lastTypingRef.current > 2000) {
      setTyping(activeChat!.id, true);
      setIsTyping(true);
    }
    lastTypingRef.current = now;

    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }

    typingTimeoutRef.current = setTimeout(() => {
      setTyping(activeChat!.id, false);
      setIsTyping(false);
    }, 2000);
  };

  const handleSendMessage = async () => {
    if (!messageInput.trim() || !activeChat) return;

    try {
      await sendMessage({
        chatId: activeChat.id, 
        content: {
          content: messageInput, 
          type: MessageTypeEnum.TEXT
        }
      });
      setMessageInput('');
      
      setTyping(activeChat.id, false);
      setIsTyping(false);
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
      }
      
      setTimeout(scrollToBottom, 100);
    } catch (error) {
      console.error('Failed to send message:', error);
    }
  };

  const handleAttachment = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !activeChat) return;

    setAttachmentLoading(true);
    try {
      await sendMessage({
        chatId: activeChat.id, 
        content: {
          content: `File: ${file.name}`, 
          type: MessageTypeEnum.FILE, 
          attachments: [{
            url: URL.createObjectURL(file), 
            type: MessageTypeEnum.FILE, 
            fileName: file.name, 
            mimeType: file.type, 
            size: file.size
          }]
        }
      });
    } catch (error) {
      console.error('Failed to send attachment:', error);
    } finally {
      setAttachmentLoading(false);
      e.target.value = '';
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  // Call functions
  const initiateAudioCall = () => {
    if (participant) {
      initiateCall(participant.id, 'audio');
    }
  };

  const initiateVideoCall = () => {
    if (participant) {
      initiateCall(participant.id, 'video');
    }
  };

  const getMessageStatusIcon = (status: string) => {
    switch (status) {
      case MessageStatus.SENT:
        return <Check className="h-3 w-3 opacity-60" />;
      case MessageStatus.DELIVERED:
        return <CheckCheck className="h-3 w-3 opacity-60" />;
      case MessageStatus.READ:
        return <CheckCheck className="h-3 w-3 text-blue-400" />;
      default:
        return <Clock className="h-3 w-3 opacity-60" />;
    }
  };

  const getFileIcon = (type: string) => {
    switch (type) {
      case MessageTypeEnum.IMAGE:
        return <ImageIcon className="h-4 w-4" />;
      case MessageTypeEnum.VIDEO:
        return <VideoIcon className="h-4 w-4" />;
      case MessageTypeEnum.AUDIO:
        return <Music className="h-4 w-4" />;
      default:
        return <File className="h-4 w-4" />;
    }
  };

  // Call status indicator
 const getCallStatusBadge = () => {
  if (isCallInProgress && activeCall) {
    const statusText = callStatus === 'active' ? 'Active' : 
                      callStatus === 'connecting' ? 'Connecting...' : 
                      callStatus === 'ringing' ? 'Ringing...' : 'Calling...';
    
    return (
      <Badge variant="default" className="bg-wa-green hover:bg-wa-green/90">
        📞 {activeCall.type === 'video' ? 'Video' : 'Audio'} Call • {statusText}
      </Badge>
    );
  }
  
  return null;
};

  if (!activeChat) {
    return (
      <div className="flex-1 flex items-center justify-center bg-gradient-to-br from-slate-50 to-blue-50/30 dark:from-slate-900 dark:to-blue-900/20">
        <div className="text-center space-y-6">
          <div className="relative">
            <div className="w-24 h-24 mx-auto bg-gradient-to-br from-wa-green to-emerald-500 rounded-3xl flex items-center justify-center shadow-lg shadow-wa-green/20">
              <MessageCircle className="h-10 w-10 text-white" />
            </div>
            <div className="absolute -top-2 -right-2 w-6 h-6 bg-primary rounded-full flex items-center justify-center">
              <div className="w-2 h-2 bg-white rounded-full animate-pulse" />
            </div>
          </div>
          <div className="space-y-2">
            <h2 className="text-3xl font-bold bg-gradient-to-r from-slate-800 to-slate-600 dark:from-slate-100 dark:to-slate-300 bg-clip-text text-transparent">
              WhatsApp Clone
            </h2>
            <p className="text-slate-500 dark:text-slate-400 max-w-sm">
              Select a conversation from the sidebar to start messaging
            </p>
          </div>
          <div className="space-y-2">
            <Badge variant="secondary" className="px-3 py-1">
              Chat: {connectionStatus === 'connected' ? '🟢 Connected' : '🔴 Disconnected'}
            </Badge>
            <Badge variant="secondary" className="px-3 py-1">
              Calls: {peerStatus === 'connected' ? '🟢 Connected' : '🔴 Disconnected'}
            </Badge>
          </div>
        </div>
      </div>
    );
  }

  return (
    <>
      <div className="flex flex-col h-full bg-linear-to-b from-white to-slate-50/50 dark:from-slate-900 dark:to-slate-800/50 backdrop-blur-sm relative">
        {/* Enhanced Chat Header */}
        <div className="flex items-center justify-between p-2 lg:p-4 border-b border-slate-200/80 dark:border-slate-700/80 bg-white/80 dark:bg-slate-900/80 backdrop-blur-sm">
          <div className="flex items-center gap-4">
            <div className="relative">
              <Avatar className="h-8 w-8 ring-2 ring-white dark:ring-slate-800 shadow-lg">
                <AvatarImage src={participant?.avatar||""} />
                <AvatarFallback className="bg-linear-to-br from-wa-green to-emerald-500 text-white font-semibold">
                  {participant?.name?.[0]?.toUpperCase()}
                </AvatarFallback>
              </Avatar>
              <div className="flex items-center gap-2">
  <div className={cn(
    "w-2 h-2 rounded-full",
    isUserOnline(participant?.id || '') ? "bg-emerald-500" : "bg-slate-400"
  )} />
  <p className="text-sm text-slate-500 dark:text-slate-400">
    {isUserOnline(participant?.id || '') 
      ? 'Online'
      : participant?.lastSeen 
        ? `Last seen ${format(new Date(participant.lastSeen), 'hh:mm a')}`
        : 'Offline'
    }
  </p>
</div>
              {participant?.status === 'ONLINE' && <div className="absolute -bottom-1 -right-1 w-4 h-4 bg-emerald-500 rounded-full ring-2 ring-white dark:ring-slate-900" />}
            </div>
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <h3 className="font-semibold text-slate-900 dark:text-slate-100 text-lg">
                  {participant?.name}
                </h3>
                {getCallStatusBadge()}
              </div>
             
              <div className="flex items-center gap-2">
                {/* <div className={cn(
                  "w-2 h-2 rounded-full animate-pulse",
                  typingUsers.size > 0 ? "bg-amber-500" : "bg-emerald-500"
                )} /> */}
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  {typingUsers.size > 0 
                    ? `${Array.from(typingUsers).map(id => 
                        activeChat.participants.find(p => p.userId === id)?.user?.name || 'Someone'
                      ).join(', ')} ${typingUsers.size > 1 ? 'are' : 'is'} typing...`
                    : participant?.lastSeen 
                      ? `Last seen ${format(participant.lastSeen, 'hh:mm a')}`
                      : ''}
                </p>
              </div>
            </div>
          </div>
          
          <div className="flex items-center gap-1">

        <div className="*:data-[slot=avatar]:ring-background flex -space-x-2 *:data-[slot=avatar]:ring-2 ">
          
         {allParticipants.map((participant) => (
  <Tooltip key={participant.id}>
    <TooltipTrigger asChild>
      <div className="relative">
        <Avatar className="h-6 w-6 ring-2 ring-white dark:ring-slate-800 shadow-sm">
          <AvatarImage src={participant?.avatar || ''} alt={participant?.name} />
          <AvatarFallback className="bg-linear-to-br from-wa-green to-sky-500 text-white font-semibold">
            {participant.name[0].toUpperCase()}
          </AvatarFallback>
        </Avatar>
        {isUserOnline(participant.id) && (
          <div className="absolute top-0 -left-1 w-2 h-2 bg-emerald-500 rounded-full ring-2 ring-white dark:ring-slate-900" />
        )}
      </div>
    </TooltipTrigger>
    <TooltipContent>
      <div className="text-center">
        <p>{participant.name}</p>
        <p className="text-xs text-slate-500">
          {isUserOnline(participant.id) ? 'Online' : 'Offline'}
        </p>
      </div>
    </TooltipContent>
  </Tooltip>
))}
       
      </div>
            {/* Call buttons - disabled during active calls */}
            <Tooltip>
              <TooltipTrigger asChild>
                <Button 
                  variant="ghost" 
                  size="icon" 
                  onClick={initiateAudioCall}
                  disabled={isCallInProgress || isIncomingCall}
                  className={cn(
                    "h-10 w-10 cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors",
                    (isCallInProgress || isIncomingCall) && "opacity-50 cursor-not-allowed"
                  )}
                >
                  <Phone className="h-5 w-5 text-slate-600 dark:text-slate-400" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>
                {isCallInProgress ? 'Call in progress' : 'Voice Call'}
              </TooltipContent>
            </Tooltip>
            
            <Tooltip>
              <TooltipTrigger asChild>
                <Button 
                  variant="ghost" 
                  size="icon" 
                  onClick={initiateVideoCall}
                  disabled={isCallInProgress || isIncomingCall}
                  className={cn(
                    "h-10 w-10 cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors",
                    (isCallInProgress || isIncomingCall) && "opacity-50 cursor-not-allowed"
                  )}
                >
                  <Video className="h-5 w-5 text-slate-600 dark:text-slate-400" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>
                {isCallInProgress ? 'Call in progress' : 'Video Call'}
              </TooltipContent>
            </Tooltip>
            
            <Tooltip>
              <TooltipTrigger asChild>
                <Button 
                  variant="ghost" 
                  size="icon"
                  className="h-10 w-10 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                >
                  <Search className="h-5 w-5 text-slate-600 dark:text-slate-400" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>Search in conversation</TooltipContent>
            </Tooltip>
            
            <Tooltip>
              <TooltipTrigger asChild>
                <Button 
                  variant="ghost" 
                  size="icon"
                  className="h-10 w-10 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                >
                  <Ellipsis className="h-5 w-5 text-slate-600 dark:text-slate-400" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>More options</TooltipContent>
            </Tooltip>
          </div>
        </div>

        {/* Messages Area */}
        <ScrollArea 
          className="flex-1 px-4 lg:px-6 py-4 h-[calc(100vh-200px)] "
          ref={scrollAreaRef}
          onScroll={handleScroll}
        >
          <div className="space-y-6 max-w-4xl mx-auto">
            {loading ? (
              <div className="space-y-8">
                {[...Array(8)].map((_, i) => (
                  <div key={i} className={cn("flex gap-3 animate-pulse", i % 2 === 0 ? "justify-start" : "justify-end")}>
                    {i % 2 === 0 && <Skeleton className="h-10 w-10 rounded-full bg-slate-200 dark:bg-slate-700" />}
                    <div className={cn("space-y-2 max-w-xs", i % 2 === 0 ? "items-start" : "items-end")}>
                      <Skeleton className={cn("h-16 rounded-2xl", i % 2 === 0 ? "bg-slate-200 dark:bg-slate-700" : "bg-primary/20")} />
                    </div>
                    {i % 2 !== 0 && <Skeleton className="h-10 w-10 rounded-full bg-slate-200 dark:bg-slate-700" />}
                  </div>
                ))}
              </div>
            ) : chatMessages.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-96 text-center space-y-6">
                <div className="relative">
                  <div className="w-20 h-20 bg-linear-to-br from-wa-green/10 to-emerald-500/10 rounded-2xl flex items-center justify-center">
                    <MessageCircle className="h-8 w-8 text-wa-green" />
                  </div>
                </div>
                <div className="space-y-2">
                  <p className="text-lg font-semibold text-slate-900 dark:text-slate-100">
                    No messages yet
                  </p>
                  <p className="text-slate-500 dark:text-slate-400 text-sm">
                    Send a message to start the conversation
                  </p>
                </div>
                {/* Quick call buttons for empty state */}
                {participant && (
                  <div className="flex gap-2 pt-4">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={initiateAudioCall}
                      disabled={isCallInProgress}
                      className="flex items-center gap-2"
                    >
                      <Phone className="h-4 w-4" />
                      Audio Call
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={initiateVideoCall}
                      disabled={isCallInProgress}
                      className="flex items-center gap-2"
                    >
                      <Video className="h-4 w-4" />
                      Video Call
                    </Button>
                  </div>
                )}
              </div>
            ) : (
              messageGroups.map((group) => (
                <div key={group.date} className="space-y-4">
                  {/* Date Separator */}
                  <div className="flex justify-center">
                    <Badge 
                      variant="secondary" 
                      className="px-3 py-1 text-xs font-medium bg-slate-100/80 dark:bg-slate-800/80 backdrop-blur-sm"
                    >
                      {formatGroupDate(group.date)}
                    </Badge>
                  </div>
                  
                  {/* Messages */}
                  {group.messages.map((message) => {
                    const isOwn = message.userId === user?.id;
                    const isFile = message.type !== MessageTypeEnum.TEXT;
                    
                    return (
                      <div
                        key={message.id}
                        className={cn(
                          "flex gap-3 group hover:opacity-100 transition-opacity",
                          isOwn ? "justify-end" : "justify-start"
                        )}
                      >
                        {!isOwn && (
                          <Avatar className="h-8 w-8 flex-shrink-0 ring-1 ring-slate-200 dark:ring-slate-700">
                            <AvatarImage src={participant?.avatar||""} />
                            <AvatarFallback className="text-xs bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400">
                              {participant?.name?.[0]}
                            </AvatarFallback>
                          </Avatar>
                        )}
                        
                        <div className={cn(
                          "flex flex-col gap-1 max-w-xs lg:max-w-md",
                          isOwn ? "items-end" : "items-start"
                        )}>
                          <div 
                            className={cn(
                              "relative px-4 py-3 rounded-3xl shadow-sm transition-all duration-200",
                              "group-hover:shadow-md",
                              isOwn
                                ? "bg-primary text-white rounded-br-md"
                                : "bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-bl-md"
                            )}
                          >
                            {isFile ? (
                              <div className="flex items-center gap-3 p-2">
                                <div className={cn(
                                  "p-2 rounded-lg",
                                  isOwn ? "bg-white/20" : "bg-primary/10"
                                )}>
                                  {getFileIcon(message.type)}
                                </div>
                                <div className="flex-1 min-w-0">
                                  <p className={cn(
                                    "text-sm font-medium truncate",
                                    isOwn ? "text-white" : "text-slate-900 dark:text-slate-100"
                                  )}>
                                    {message.metadata?.fileName || 'File'}
                                  </p>
                                  <p className={cn(
                                    "text-xs mt-1",
                                    isOwn ? "text-white/70" : "text-slate-500 dark:text-slate-400"
                                  )}>
                                    {message.metadata?.size ? `${(message.metadata.size / 1024).toFixed(1)} KB` : 'Unknown size'}
                                  </p>
                                </div>
                                <Button 
                                  variant="ghost" 
                                  size="sm" 
                                  className={cn(
                                    "h-8 w-8 p-0 hover:scale-110 transition-transform",
                                    isOwn ? "text-white/80 hover:bg-white/20" : "text-slate-500 hover:bg-slate-100"
                                  )}
                                >
                                  <Download className="h-3 w-3" />
                                </Button>
                              </div>
                            ) : (
                              <p className={cn(
                                "text-sm leading-relaxed",
                                isOwn ? "text-white" : "text-slate-900 dark:text-slate-100"
                              )}>
                                {message.content}
                              </p>
                            )}
                          </div>
                          
                          <div className={cn(
                            "flex items-center gap-2 px-1 text-xs",
                            isOwn ? "flex-row-reverse" : "flex-row"
                          )}>
                            <span className={cn(
                              "text-xs",
                              isOwn ? "text-wa-green/70" : "text-slate-500 dark:text-slate-400"
                            )}>
                              {format(message.createdAt, 'HH:mm')}
                            </span>
                            {isOwn && (
                              <div className="flex items-center">
                                {getMessageStatusIcon(message.status)}
                              </div>
                            )}
                          </div>
                        </div>

                        {isOwn && (
                          <Avatar className="h-8 w-8 flex-shrink-0 ring-1 ring-slate-200 dark:ring-slate-700">
                            <AvatarImage src={user?.avatar} />
                            <AvatarFallback className="text-xs bg-primary/10 text-wa-green">
                              {user?.name?.[0]}
                            </AvatarFallback>
                          </Avatar>
                        )}
                      </div>
                    );
                  })}
                </div>
              ))
            )}
            <div ref={messagesEndRef} />
          </div>
        </ScrollArea>

        {/* Enhanced Message Input */}
        <div className="p-4 lg:p-6 border-t border-slate-200/80 dark:border-slate-700/80 bg-white/80 dark:bg-slate-900/80 backdrop-blur-sm">
          <div className="max-w-4xl mx-auto">
            {/* Typing Indicator */}
            {typingUsers.size > 0 && (
              <div className="flex items-center gap-2 mb-4 px-4 py-2 bg-slate-100 dark:bg-slate-800 rounded-full w-fit">
                <div className="flex space-x-1">
                  <div className="w-2 h-2 bg-primary rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                  <div className="w-2 h-2 bg-primary rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                  <div className="w-2 h-2 bg-primary rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                </div>
                <span className="text-xs text-slate-600 dark:text-slate-400">
                  {typingUsers.size > 1 ? 'Several people are' : `${Array.from(typingUsers).map(id => 
                    activeChat.participants.find(p => p.userId === id)?.user?.name || 'Someone'
                  ).join(', ')} is`} typing...
                </span>
              </div>
            )}

            <div className="flex items-end gap-3">
              {/* Action Buttons */}
              <div className="flex items-center gap-1">
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button 
                      variant="ghost" 
                      size="icon"
                      onClick={() => fileInputRef.current?.click()}
                      disabled={attachmentLoading}
                      className="h-10 w-10 text-slate-500 hover:text-wa-green hover:bg-primary/10 transition-all"
                    >
                      <Paperclip className="h-5 w-5" />
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent>Attach file</TooltipContent>
                </Tooltip>

                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button 
                      variant="ghost" 
                      size="icon"
                      className="h-10 w-10 text-slate-500 hover:text-wa-green hover:bg-primary/10 transition-all"
                    >
                      <Camera className="h-5 w-5" />
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent>Camera</TooltipContent>
                </Tooltip>
              </div>

              {/* Message Input */}
              <div className="flex-1 relative">
                <div className="relative">
                  <Input
                    placeholder="Type a message..."
                    className="pr-24 pl-4 py-6 rounded-2xl border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 focus:ring-2 focus:ring-wa-green/20 focus:border-wa-green transition-all shadow-sm"
                    value={messageInput}
                    onChange={handleInputChange}
                    onKeyDown={handleKeyPress}
                    disabled={attachmentLoading}
                  />
                  
                  <div className="absolute right-2 top-1/2 transform -translate-y-1/2 flex items-center gap-1">
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Button 
                          variant="ghost" 
                          size="icon"
                          className="h-8 w-8 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 transition-colors"
                        >
                          <Smile className="h-4 w-4" />
                        </Button>
                      </TooltipTrigger>
                      <TooltipContent>Emoji</TooltipContent>
                    </Tooltip>

                    {messageInput.trim() && (
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Button 
                            size="icon"
                            onClick={handleSendMessage}
                            disabled={!messageInput.trim()}
                            className="h-8 w-8 bg-primary hover:bg-primary/90 text-white transition-all hover:scale-105 shadow-md"
                          >
                            <Send className="h-4 w-4" />
                          </Button>
                        </TooltipTrigger>
                        <TooltipContent>
                          <div className="flex items-center gap-1">
                            Send <CornerDownLeft className="h-3 w-3" />
                          </div>
                        </TooltipContent>
                      </Tooltip>
                    )}
                  </div>
                </div>
                
                {/* Character hint */}
                {messageInput.length > 0 && (
                  <div className="absolute -bottom-6 left-0">
                    <p className="text-xs text-slate-500">
                      Press Enter to send • Shift+Enter for new line
                    </p>
                  </div>
                )}
              </div>

              {/* Send/Voice Button */}
              {!messageInput.trim() && (
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button 
                      size="icon"
                      className="h-12 w-12 bg-primary hover:bg-primary/90 text-white rounded-full transition-all hover:scale-105 shadow-lg"
                    >
                      <Mic className="h-5 w-5" />
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent>Voice message</TooltipContent>
                </Tooltip>
              )}
            </div>
          </div>
        </div>

        {/* Hidden File Input */}
        <input
          ref={fileInputRef}
          type="file"
          className="hidden"
          onChange={handleAttachment}
          accept="image/*,video/*,audio/*,.pdf,.doc,.docx,.txt"
          multiple
        />
      </div>

      {/* Call Modals */}
      <IncomingCallModal
        isOpen={isIncomingCall}
        call={activeCall}
        onAccept={acceptCall}
        onReject={rejectCall}
      />

     <ActiveCallModal
  isOpen={isCallInProgress}
  call={activeCall}
  localStream={localStream}
  remoteStream={remoteStream}
  isMuted={isMuted}
  isVideoEnabled={isVideoEnabled}
  isScreenSharing={isScreenSharing}
  callStatus={callStatus} // Add this line
  onEndCall={endCall}
  onToggleMute={toggleMute}
  onToggleVideo={toggleVideo}
  onToggleScreenShare={toggleScreenShare}
/>

      {/* Call Error Toast */}
      {callError && (
        <div className="fixed top-4 right-4 bg-red-500 text-white px-4 py-2 rounded-lg shadow-lg z-50">
          <div className="flex items-center gap-2">
            <PhoneOff className="h-4 w-4" />
            <span>{callError}</span>
            <button 
              onClick={() => useCallStore.getState().setError(null)}
              className="ml-2 hover:bg-red-600 rounded p-1"
            >
              ×
            </button>
          </div>
        </div>
      )}
    </>
  );
}