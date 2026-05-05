import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import {
  createChat,
  deleteChat,
  getChatMessages,
  inferByPatientId,
  listChats,
  saveChatMessage,
  uploadXray,
} from "../api/api";

const THINKING_STEPS = [
  "Analyzing X-ray...",
  "Detecting region of interest (ROI)...",
  "Localizing lesion with bounding boxes...",
  "Generating diagnostic report...",
];

const randomDelay = () => 800 + Math.floor(Math.random() * 700);
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const normalizeMessage = (message) => {
  if (message.type === "result") {
    try {
      const parsed = JSON.parse(message.content || "{}");
      return {
        ...message,
        result: parsed,
        streaming: false,
      };
    } catch (_error) {
      return message;
    }
  }
  return message;
};

export const useChat = () => {
  const [chats, setChats] = useState([]);
  const [activeChatId, setActiveChatId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [loadingChats, setLoadingChats] = useState(true);
  const [isInferring, setIsInferring] = useState(false);
  const initialized = useRef(false);

  const refreshChats = useCallback(async () => {
    const data = await listChats();
    setChats(data);
    return data;
  }, []);

  const createNewChat = useCallback(async (title = "New Chat") => {
    const chatTitle = title?.trim() || "New Chat";
    const chat = await createChat(chatTitle);
    setChats((prev) => [chat, ...prev]);
    setActiveChatId(chat.id);
    return chat;
  }, []);

  const removeChat = useCallback(
    async (chatId) => {
      await deleteChat(chatId);
      const nextChats = chats.filter((chat) => chat.id !== chatId);
      setChats(nextChats);
      if (activeChatId === chatId) {
        if (nextChats.length > 0) {
          setActiveChatId(nextChats[0].id);
        } else {
          const newChat = await createNewChat();
          setActiveChatId(newChat.id);
        }
      }
    },
    [activeChatId, chats, createNewChat]
  );

  useEffect(() => {
    if (initialized.current) return;
    initialized.current = true;

    const run = async () => {
      try {
        const data = await refreshChats();
        if (data.length === 0) {
          const chat = await createNewChat();
          setActiveChatId(chat.id);
        } else {
          setActiveChatId(data[0].id);
        }
      } catch (error) {
        console.error(error);
        toast.error("Failed to load chats");
      } finally {
        setLoadingChats(false);
      }
    };

    run();
  }, [createNewChat, refreshChats]);

  useEffect(() => {
    if (!activeChatId) return;
    const run = async () => {
      try {
        const data = await getChatMessages(activeChatId);
        setMessages(data.map(normalizeMessage));
      } catch (error) {
        console.error(error);
        toast.error("Failed to load messages");
      }
    };
    run();
  }, [activeChatId]);

  const sendXray = useCallback(
    async (file) => {
      if (!activeChatId || isInferring) return;
      setIsInferring(true);

      const uploadingId = `uploading-${Date.now()}`;
      const thinkingId = `thinking-${Date.now()}`;

      try {
        setMessages((prev) => [
          ...prev,
          {
            id: uploadingId,
            role: "user",
            type: "uploading",
            content: file.name,
            created_at: new Date().toISOString(),
          },
        ]);

        const uploaded = await uploadXray(file);

        const userMessage = {
          id: uploadingId,
          role: "user",
          type: "image",
          image_url: uploaded.originalUrl,
          content: file.name,
          created_at: new Date().toISOString(),
        };
        setMessages((prev) =>
          prev.map((msg) => (msg.id === uploadingId ? userMessage : msg))
        );
        await saveChatMessage(activeChatId, {
          role: "user",
          type: "image",
          content: file.name,
          imageUrl: uploaded.originalUrl,
        });

        setMessages((prev) => [
          ...prev,
          {
            id: thinkingId,
            role: "assistant",
            type: "thinking",
            steps: THINKING_STEPS,
            activeStep: 0,
            created_at: new Date().toISOString(),
          },
        ]);

        for (let i = 0; i < THINKING_STEPS.length; i += 1) {
          await wait(randomDelay());
          setMessages((prev) =>
            prev.map((msg) =>
              msg.id === thinkingId
                ? {
                    ...msg,
                    activeStep: i,
                  }
                : msg
            )
          );
        }

        const infer = await inferByPatientId(uploaded.patientId);
        setMessages((prev) => prev.filter((msg) => msg.id !== thinkingId));

        if (!infer.matched) {
          const notFound = {
            id: `local-assistant-${Date.now()}`,
            role: "assistant",
            type: "text",
            content: "Patient not found in database.",
            created_at: new Date().toISOString(),
          };
          setMessages((prev) => [...prev, notFound]);
          await saveChatMessage(activeChatId, {
            role: "assistant",
            type: "text",
            content: notFound.content,
          });
          toast.warning("Patient not found");
          return;
        }

        const resultPayload = {
          roiUrl: infer.roiUrl,
          bbUrl: infer.bbUrl,
          caption: infer.caption,
          captionOriginal: infer.captionOriginal || null,
        };

        const resultMessage = {
          id: `local-result-${Date.now()}`,
          role: "assistant",
          type: "result",
          result: resultPayload,
          streaming: true,
          created_at: new Date().toISOString(),
        };

        setMessages((prev) => [...prev, resultMessage]);

        await saveChatMessage(activeChatId, {
          role: "assistant",
          type: "result",
          content: JSON.stringify(resultPayload),
          imageUrl: infer.roiUrl,
        });

        setTimeout(() => {
          setMessages((prev) =>
            prev.map((msg) =>
              msg.id === resultMessage.id ? { ...msg, streaming: false } : msg
            )
          );
        }, Math.max(2200, resultPayload.caption.length * 22));
      } catch (error) {
        console.error(error);
        setMessages((prev) =>
          prev.filter((msg) => msg.id !== thinkingId && msg.id !== uploadingId)
        );
        toast.error("Inference failed");
      } finally {
        setIsInferring(false);
      }
    },
    [activeChatId, isInferring]
  );

  return {
    chats,
    activeChatId,
    messages,
    loadingChats,
    isInferring,
    setActiveChatId,
    createNewChat,
    removeChat,
    sendXray,
  };
};
