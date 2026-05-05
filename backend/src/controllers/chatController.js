import {
  createChat,
  createMessage,
  deleteChat,
  getChatMessages,
  listChats,
} from "../services/chatService.js";

export const createChatSession = async (req, res) => {
  try {
    const title = req.body?.title?.trim() || "New Chat";
    const chat = await createChat(title);
    res.status(201).json(chat);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Failed to create chat" });
  }
};

export const listChatSessions = async (_req, res) => {
  try {
    const chats = await listChats();
    res.json(chats);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Failed to list chats" });
  }
};

export const removeChatSession = async (req, res) => {
  try {
    const { id } = req.params;
    const deleted = await deleteChat(id);
    if (!deleted) {
      res.status(404).json({ message: "Chat not found" });
      return;
    }
    res.json({ success: true, id });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Failed to delete chat" });
  }
};

export const loadChatMessages = async (req, res) => {
  try {
    const { id } = req.params;
    const messages = await getChatMessages(id);
    res.json(messages);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Failed to load messages" });
  }
};

export const saveChatMessage = async (req, res) => {
  try {
    const { id } = req.params;
    const { role, type, content = null, imageUrl = null } = req.body;

    if (!role || !type) {
      res.status(400).json({ message: "role and type are required" });
      return;
    }

    const message = await createMessage({
      chatId: id,
      role,
      type,
      content,
      imageUrl,
    });

    res.status(201).json(message);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Failed to save message" });
  }
};
