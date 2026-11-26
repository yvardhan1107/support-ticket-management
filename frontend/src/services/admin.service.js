import api from "./api";

export const getDashboardStats = () => api.get("/admin/dashboard/stats");
export const getAllTickets = (params) => api.get("/admin/tickets", { params });
export const getAdminTicketById = (id) => api.get(`/admin/tickets/${id}`);
export const updateTicketStatus = (id, status) =>
  api.patch(`/admin/tickets/${id}/status`, { status });
export const updateTicketPriority = (id, priority) =>
  api.patch(`/admin/tickets/${id}/priority`, { priority });
