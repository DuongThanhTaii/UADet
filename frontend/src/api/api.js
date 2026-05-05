import axios from "axios";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";

export const http = axios.create({
  baseURL: `${API_URL}/api`,
});

export const uploadXray = async (file) => {
  const formData = new FormData();
  formData.append("image", file, file.name);
  const { data } = await http.post("/upload-xray", formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return data;
};

export const inferByPatientId = async (patientId) => {
  const { data } = await http.post("/infer", { patientId });
  return data;
};

export const createChat = async (title = "New Chat") => {
  const { data } = await http.post("/chats", { title });
  return data;
};

export const listChats = async () => {
  const { data } = await http.get("/chats");
  return data;
};

export const deleteChat = async (chatId) => {
  const { data } = await http.delete(`/chats/${chatId}`);
  return data;
};

export const getChatMessages = async (chatId) => {
  const { data } = await http.get(`/chats/${chatId}/messages`);
  return data;
};

export const saveChatMessage = async (chatId, payload) => {
  const { data } = await http.post(`/chats/${chatId}/messages`, payload);
  return data;
};

export const adminUploadPatient = async (files) => {
  const formData = new FormData();
  files.forEach((file) => {
    const relativePath = file.webkitRelativePath || file.relativePath || file.name;
    formData.append("files", file, relativePath);
  });

  const { data } = await http.post("/admin/upload-patient", formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return data;
};

export const adminGetPatients = async () => {
  const { data } = await http.get("/admin/patients");
  return data;
};

export const adminDeletePatient = async (patientId) => {
  const { data } = await http.delete(`/admin/patients/${patientId}`);
  return data;
};
