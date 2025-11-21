/* eslint-disable @typescript-eslint/no-explicit-any */
import { useState } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Skeleton } from '@/components/ui/skeleton';
import { Badge } from '@/components/ui/badge';
import {
  Search,
  Settings,
  Users,
  MessageCircle,
} from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { cn } from '@/lib/utils';
import type { Chat, User as UserType } from '@/service/websocket';
import { useChatStore } from '@/store/chatStore';

interface ChatSidebarProps {
  onSelectChat?: (chat: any) => void;
}

interface ChatWithName extends Omit<Chat, 'participants'> {
  participants: Array<{
    id: string;
    user: UserType & { name: string; email: string };
  }>;
  name: string;
  lastMessageAt: string | null;
  updatedAt: string;
}

export function ChatSidebar({ onSelectChat }: ChatSidebarProps) {
  const { chats, loading, selectChat, activeChat } = useChatStore();
  const { user } = useAuth();
  const [searchQuery, setSearchQuery] = useState('');

  const filteredChats = chats.filter(chat => {
    const searchLower = searchQuery.toLowerCase();
    return (
      chat.name?.toLowerCase().includes(searchLower) ||
      chat.participants.some(p => 
        p.user?.name?.toLowerCase().includes(searchLower) ||
        p.user?.email?.toLowerCase().includes(searchLower)
      )
    );
  });

  const handleChatSelect = (chat: ChatWithName) => {
    selectChat(chat);
    onSelectChat?.(chat);
  };

  const getChatTitle = (chat: ChatWithName) => {
    if (chat.type === 'GROUP') {
      return chat.name || 'Group Chat';
    } 
    if (chat.type === "DIRECT") {
       return chat.name || 'Direct Chat';
    }
    const otherParticipant = chat.participants.find(p => p.user.id !== user?.id);
    return otherParticipant?.user.name || 'Unknown';
  };

  const getChatSubtitle = (chat: ChatWithName) => {
    if (chat.type === 'GROUP') {
      return `${chat.participants.length} members`;
    }
    if (chat.type === "DIRECT") {
      return `${chat.participants.length} members`;
    }
    const otherParticipant = chat.participants.find(p => p.user.id !== user?.id);
    return otherParticipant?.user.email || '';
  };

  const getChatAvatar = (chat: ChatWithName) => {
    if (chat.type === 'GROUP') {
      return null;
    }
    const otherParticipant = chat.participants.find(p => p.user.id !== user?.id);
    return otherParticipant?.user.avatar || null;
  };

  const getChatStatus = (chat: ChatWithName) => {
    if (chat.type === 'GROUP') return null;
    const otherParticipant = chat.participants.find(p => p.user.id !== user?.id);
    return otherParticipant?.user.status || 'OFFLINE';
  };

  const formatLastSeen = (dateString: string | null | undefined) => {
    if (!dateString) return '';
    try {
      const date = new Date(dateString);
      return formatDistanceToNow(date, { addSuffix: true });
    } catch  {
      return '';
    }
  };

  if (loading && chats.length === 0) {
    return (
      <div className="flex flex-col h-full">
        {/* Header Skeleton */}
        <div className="p-4 border-b">
          <Skeleton className="h-10 w-full mb-4" />
          <div className="flex gap-2">
            <Skeleton className="h-10 w-10 rounded-full" />
            <Skeleton className="h-10 w-10 rounded-full" />
            <Skeleton className="h-10 w-10 rounded-full" />
          </div>
        </div>
        {/* Chat List Skeleton */}
        <ScrollArea className="flex-1">
          {[...Array(8)].map((_, i) => (
            <div key={i} className="p-4 flex items-center gap-3 border-b">
              <Skeleton className="h-12 w-12 rounded-full" />
              <div className="flex-1 space-y-2">
                <Skeleton className="h-4 w-32" />
                <Skeleton className="h-3 w-48" />
              </div>
            </div>
          ))}
        </ScrollArea>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full bg-background">
      {/* Header */}
      <div className="p-4 border-b bg-muted/50">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <Avatar className="h-10 w-10 md:h-12 md:w-12">
              <AvatarImage src={user?.avatar || ''} />
              <AvatarFallback className="text-sm md:text-base">
                {(user?.name?.[0] || 'U').toUpperCase()}
              </AvatarFallback>
            </Avatar>
            <div className="flex-1 min-w-0">
              <p className="font-medium text-sm md:text-base truncate">
                {user?.name || 'User'}
              </p>
              <p className="text-xs text-muted-foreground truncate">
                {user?.email}
              </p>
            </div>
          </div>
          <div className="flex gap-1 md:gap-2">
            <Button 
              variant="ghost" 
              size="icon" 
              title="New Chat"
              className="h-8 w-8 md:h-10 md:w-10"
            >
              <MessageCircle className="h-4 w-4 md:h-5 md:w-5" />
            </Button>
            <Button 
              variant="ghost" 
              size="icon" 
              title="New Group"
              className="h-8 w-8 md:h-10 md:w-10"
            >
              <Users className="h-4 w-4 md:h-5 md:w-5" />
            </Button>
            <Button 
              variant="ghost" 
              size="icon" 
              title="Settings"
              className="h-8 w-8 md:h-10 md:w-10"
            >
              <Settings className="h-4 w-4 md:h-5 md:w-5" />
            </Button>
          </div>
        </div>
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search or start new chat"
            className="pl-10 bg-muted h-9 md:h-10 text-sm"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
      </div>

      {/* Chat List */}
      <ScrollArea className="flex-1">
        {filteredChats.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full p-4 md:p-8 text-center text-muted-foreground">
            <MessageCircle className="h-8 w-8 md:h-12 md:w-12 mb-3 md:mb-4 opacity-50" />
            <p className="text-base md:text-lg font-medium">No chats found</p>
            <p className="text-xs md:text-sm mt-1">Start a new conversation</p>
          </div>
        ) : (
          filteredChats.map((chat) => {
            const isActive = activeChat?.id === chat.id;
            const status = getChatStatus(chat);
            const lastSeen = formatLastSeen(chat.lastMessage?.createdAt?.toString() || chat.updatedAt);

            return (
              <div
                key={chat.id}
                className={cn(
                  'p-3 flex items-center gap-3 border-b cursor-pointer hover:bg-muted/50 transition-colors group',
                  isActive && 'bg-primary/10 border-primary/20'
                )}
                onClick={() => handleChatSelect(chat)}
              >
                <div className="relative flex-shrink-0">
                  {chat.type === 'GROUP' ? (
                    <div className="h-10 w-10 md:h-12 md:w-12 rounded-full bg-primary/10 flex items-center justify-center">
                      <Users className="h-4 w-4 md:h-5 md:w-5 text-primary" />
                    </div>
                  ) : (
                    <Avatar className="h-10 w-10 md:h-12 md:w-12">
                      <AvatarImage src={getChatAvatar(chat) || ''} />
                      <AvatarFallback className="bg-muted text-sm md:text-base">
                        {getChatTitle(chat)[0]?.toUpperCase()}
                      </AvatarFallback>
                    </Avatar>
                  )}
                  {status && status === 'ONLINE' && (
                    <div className="absolute bottom-0 right-0 h-2 w-2 md:h-3 md:w-3 rounded-full bg-green-500 border-2 border-background" />
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-medium text-sm md:text-base truncate flex items-center gap-1">
                      <span className="truncate">{getChatTitle(chat)}</span>
                      {chat.type === 'GROUP' ? (
                        <Badge variant="default" className="text-xs scale-90">
                          Group
                        </Badge>
                      ) : (
                        <Badge variant="outline" className="text-xs scale-90">
                          Private
                        </Badge>
                      )}
                    </h3>
                    <span className="text-xs text-muted-foreground whitespace-nowrap flex-shrink-0">
                      {lastSeen}
                    </span>
                  </div>
                  <p className="text-xs md:text-sm text-muted-foreground truncate mt-0.5">
                    {getChatSubtitle(chat)}
                  </p>
                  {chat.lastMessage && (
                    <p className="text-xs text-muted-foreground truncate mt-1">
                      {chat.lastMessage.content || 'Media message'}
                    </p>
                  )}
                </div>
              </div>
            );
          })
        )}
      </ScrollArea>
    </div>
  );
}