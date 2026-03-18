import axios from "axios";

// NOTE: When running on a physical mobile device, replace 'localhost' 
// with your computer's local IP address (e.g., 192.168.x.x)
const BASE_URL = "http://192.168.10.229:3000/api";

export const apiClient = axios.create({
  baseURL: BASE_URL,
  headers: { "Content-Type": "application/json" },
});

export const AuthService = {
  login: (data: any) => apiClient.post("/auth/mobile-login", data).then(r => r.data),
  signup: (data: any) => apiClient.post("/auth/signup", data).then(r => r.data),
  forgotPassword: (employeeId: string) => apiClient.post("/auth/forgot-password", { employeeId }).then(r => r.data),
  resetPassword: (data: any) => apiClient.post("/auth/reset-password", data).then(r => r.data),
};

export const TrackerService = {
  getEntries: (userId: string, date: string) => apiClient.get(`/daily-tracker?userId=${userId}&date=${date}`).then(r => r.data),
  saveEntry: (data: any) => apiClient.post("/daily-tracker", data).then(r => r.data),
  deleteEntry: (id: string) => apiClient.delete(`/daily-tracker?id=${id}`).then(r => r.data),
};

export const TaskService = {
  getTasks: (projectId?: string) => {
    const url = projectId ? `/tasks?projectId=${projectId}` : "/tasks";
    return apiClient.get(url).then(r => r.data);
  },
  updateTaskStatus: (taskId: string, status: string) => apiClient.patch(`/tasks/${taskId}`, { status }).then(r => r.data),
};

export const ChatService = {
  getMessages: (channelId: string) => apiClient.get(`/chat/messages?channelId=${channelId}`).then(r => r.data),
  sendMessage: (data: any) => apiClient.post("/chat/messages", data).then(r => r.data),
};
