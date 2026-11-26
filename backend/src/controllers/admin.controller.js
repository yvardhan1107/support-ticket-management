import asyncHandler from "../utils/asyncHandler.js";
import ApiResponse from "../utils/ApiResponse.js";
import * as ticketService from "../services/ticket.service.js";

export const getAllTickets = asyncHandler(async (req, res) => {
  const result = await ticketService.getAllTickets(
    req.validatedQuery || req.query
  );
  res
    .status(200)
    .json(new ApiResponse(200, result, "All tickets fetched successfully"));
});

export const getTicketById = asyncHandler(async (req, res) => {
  const ticket = await ticketService.getTicketById(req.params.id, req.user);
  res
    .status(200)
    .json(new ApiResponse(200, { ticket }, "Ticket fetched successfully"));
});

export const updateTicketStatus = asyncHandler(async (req, res) => {
  const ticket = await ticketService.updateTicketStatus(
    req.params.id,
    req.body.status,
    req.user._id
  );
  res
    .status(200)
    .json(new ApiResponse(200, { ticket }, "Ticket status updated successfully"));
});

export const updateTicketPriority = asyncHandler(async (req, res) => {
  const ticket = await ticketService.updateTicketPriority(
    req.params.id,
    req.body.priority,
    req.user._id
  );
  res
    .status(200)
    .json(new ApiResponse(200, { ticket }, "Ticket priority updated successfully"));
});

export const getDashboardStats = asyncHandler(async (req, res) => {
  const stats = await ticketService.getAdminDashboardStats();
  res
    .status(200)
    .json(new ApiResponse(200, stats, "Dashboard statistics fetched successfully"));
});
