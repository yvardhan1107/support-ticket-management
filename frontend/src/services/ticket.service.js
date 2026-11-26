import api from "./api";

export const createTicket = (data) => api.post("/tickets", data);
export const getMyTickets = (params) => api.get("/tickets", { params });
export const getTicketById = (id) => api.get(`/tickets/${id}`);
export const updateTicket = (id, data) => api.patch(`/tickets/${id}`, data);
export const deleteTicket = (id) => api.delete(`/tickets/${id}`);
export const getTicketActivities = (id) => api.get(`/tickets/${id}/activity`);
export const getTicketComments = (id) => api.get(`/tickets/${id}/comments`);
export const addTicketComment = (id, message) =>
  api.post(`/tickets/${id}/comments`, { message });
