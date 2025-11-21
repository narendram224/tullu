import { useEffect, useState } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { ChatSidebar } from '@/components/ChatSidebar';
import { ChatWindow } from '@/components/ChatWindow';
import { ChatSkeleton } from '@/components/ChatSkeleton';
import { Button } from '@/components/ui/button';
import { ArrowLeft, MessageCircle } from 'lucide-react';
import { useChatStore } from '@/store/chatStore';
import { cn } from '@/lib/utils';

export default function ChatPage() {
  const { fetchChats, loading, activeChat } = useChatStore();
  const { user } = useAuth();
  const [isMobile, setIsMobile] = useState(false);
  const [showChatList, setShowChatList] = useState(true);

  // Detect mobile screen and handle responsive behavior
  useEffect(() => {
    const checkMobile = () => {
      const mobile = window.innerWidth < 768;
      setIsMobile(mobile);
      if (mobile && activeChat) {
        setShowChatList(false);
      }
    };

    checkMobile();
    window.addEventListener('resize', checkMobile);
    
    return () => window.removeEventListener('resize', checkMobile);
  }, [activeChat]);

  useEffect(() => {
    if (user) {
      fetchChats();
    }
  }, [user, fetchChats]);

  // Reset to chat list when active chat is cleared (e.g., on mobile back)
  useEffect(() => {
    if (!activeChat && isMobile) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setShowChatList(true);
    }
  }, [activeChat, isMobile]);

  const handleBackToChats = () => {
    setShowChatList(true);
  };

  const handleSelectChat = () => {
    if (isMobile) {
      setShowChatList(false);
    }
  };

  if (loading && !user) {
    return <ChatSkeleton />;
  }

  return (
    <div className="flex h-screen bg-background">
      {/* Mobile Header - Shows back button when in chat */}
      {isMobile && !showChatList && (
        <div className="absolute top-0 left-0 right-0 z-50 bg-background border-b p-4 flex items-center gap-3 md:hidden">
          <Button
            variant="ghost"
            size="icon"
            onClick={handleBackToChats}
            className="h-8 w-8"
          >
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <span className="font-medium">Back to chats</span>
        </div>
      )}

      {/* Left Sidebar - Chat List */}
      <div className={cn(
        "w-full md:w-80 lg:w-96 border-r bg-background transition-transform duration-300",
        "fixed md:relative inset-0 z-40",
        isMobile && (showChatList ? "translate-x-0" : "-translate-x-full")
      )}>
        <ChatSidebar onSelectChat={handleSelectChat} />
      </div>

      {/* Right Panel - Chat Window */}
      <div className={cn(
        "flex-1 transition-transform duration-300",
        "fixed md:relative inset-0 z-30 bg-background",
        isMobile && (showChatList ? "translate-x-full" : "translate-x-0")
      )}>
        {activeChat ? (
          <ChatWindow />
        ) : (
          // Empty state when no chat is selected (desktop)
          <div className="hidden md:flex flex-col items-center justify-center h-full text-muted-foreground">
            <div className="text-center space-y-4">
              <div className="w-24 h-24 mx-auto bg-muted rounded-full flex items-center justify-center">
                <MessageCircle className="h-12 w-12 text-muted-foreground" />
              </div>
              <div>
                <h3 className="text-lg font-medium">Welcome to Chat</h3>
                <p className="text-sm mt-1">Select a conversation to start messaging</p>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Mobile Overlay - Closes sidebar when clicking on overlay */}
      {isMobile && showChatList && (
        <div 
          className="fixed inset-0 bg-background/80 backdrop-blur-sm z-30 md:hidden"
          onClick={() => setShowChatList(false)}
        />
      )}
    </div>
  );
}