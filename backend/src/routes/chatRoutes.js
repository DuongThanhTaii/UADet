import express from "express";
import {
  createChatSession,
  listChatSessions,
  loadChatMessages,
  removeChatSession,
  saveChatMessage,
} from "../controllers/chatController.js";

const router = express.Router();

router.post("/chats", createChatSession);
router.get("/chats", listChatSessions);
router.delete("/chats/:id", removeChatSession);
router.get("/chats/:id/messages", loadChatMessages);
router.post("/chats/:id/messages", saveChatMessage);

export default router;
