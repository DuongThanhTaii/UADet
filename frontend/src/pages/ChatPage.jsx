import { Moon, Sun } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import ChatWindow from "../components/ChatWindow";
import NewChatModal from "../components/NewChatModal";
import Sidebar from "../components/Sidebar";
import UploadBox from "../components/UploadBox";
import { useChat } from "../hooks/useChat";

function ChatPage() {
  const {
    chats,
    activeChatId,
    messages,
    loadingChats,
    isInferring,
    setActiveChatId,
    createNewChat,
    removeChat,
    sendXray,
  } = useChat();

  const [darkMode, setDarkMode] = useState(true);
  const [showNewChatModal, setShowNewChatModal] = useState(false);
  const [newChatName, setNewChatName] = useState("X-ray Session");
  const [creatingChat, setCreatingChat] = useState(false);

  useEffect(() => {
    document.documentElement.classList.toggle("dark", darkMode);
    document.documentElement.classList.toggle("light-theme", !darkMode);
  }, [darkMode]);

  const handleCreateChat = async () => {
    const trimmed = newChatName.trim();
    if (!trimmed) {
      toast.warning("Chat name cannot be empty");
      return;
    }

    try {
      setCreatingChat(true);
      await createNewChat(trimmed);
      setShowNewChatModal(false);
      setNewChatName("X-ray Session");
      toast.success("A new chat has been created");
    } catch (error) {
      console.error(error);
      toast.error("Failed to create new chat");
    } finally {
      setCreatingChat(false);
    }
  };

  return (
    <>
      <div className="flex h-screen text-slate-100">
        <Sidebar
          chats={chats}
          activeChatId={activeChatId}
          onSelectChat={setActiveChatId}
          onNewChat={() => setShowNewChatModal(true)}
          onDeleteChat={async (id) => {
            try {
              await removeChat(id);
              toast.success("Chat deleted");
            } catch (error) {
              console.error(error);
              toast.error("Failed to delete chat");
            }
          }}
          loading={loadingChats}
        />

        <main className="flex min-w-0 flex-1 flex-col">
          <header className="flex items-center justify-between border-b border-edge px-6 py-4">
            <div>
              <h2 className="text-base font-semibold">
                UADET: UNCERTAINTY-AWARE DETECTION SYSTEM
              </h2>
            </div>
            <button
              type="button"
              onClick={() => setDarkMode((prev) => !prev)}
              className="inline-flex items-center gap-2 rounded-xl border border-edge px-3 py-2 text-sm text-slate-300 transition hover:border-accent hover:text-accent"
            >
              {darkMode ? <Sun size={16} /> : <Moon size={16} />}
              {darkMode ? "Light" : "Dark"}
            </button>
          </header>

          <ChatWindow messages={messages} />
          <UploadBox disabled={isInferring} onUpload={sendXray} />
        </main>
      </div>

      <NewChatModal
        open={showNewChatModal}
        value={newChatName}
        onChange={setNewChatName}
        onClose={() => {
          if (creatingChat) return;
          setShowNewChatModal(false);
        }}
        onSubmit={handleCreateChat}
        isSubmitting={creatingChat}
      />
    </>
  );
}

export default ChatPage;
