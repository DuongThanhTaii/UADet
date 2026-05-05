import { query } from "../db/db.js";

export const createChat = async (title = "New Chat") => {
  const result = await query(
    "INSERT INTO chats (title) VALUES ($1) RETURNING *",
    [title]
  );
  return result.rows[0];
};

export const listChats = async () => {
  const result = await query(
    `SELECT c.*,
      COALESCE((
        SELECT m.content
        FROM messages m
        WHERE m.chat_id = c.id
        ORDER BY m.created_at DESC
        LIMIT 1
      ), '') AS last_message
    FROM chats c
    ORDER BY c.created_at DESC`
  );
  return result.rows;
};

export const deleteChat = async (chatId) => {
  const result = await query("DELETE FROM chats WHERE id = $1 RETURNING *", [chatId]);
  return result.rows[0] || null;
};

export const getChatMessages = async (chatId) => {
  const result = await query(
    "SELECT * FROM messages WHERE chat_id = $1 ORDER BY created_at ASC",
    [chatId]
  );
  return result.rows;
};

export const createMessage = async ({
  chatId,
  role,
  type,
  content = null,
  imageUrl = null,
}) => {
  const result = await query(
    `INSERT INTO messages (chat_id, role, type, content, image_url)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING *`,
    [chatId, role, type, content, imageUrl]
  );
  return result.rows[0];
};
