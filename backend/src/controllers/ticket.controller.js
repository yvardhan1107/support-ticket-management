import asyncHandler from "../utils/asyncHandler.js";
import ApiResponse from "../utils/ApiResponse.js";
import * as ticketService from "../services/ticket.service.js";
import * as activityService from "../services/activity.service.js";

export const createTicket = asyncHandler(async (req, res) => {
  const ticket = await ticketService.createTicket(req.body, req.user._id);
  res
    .status(201)
    .json(new ApiResponse(201, { ticket }, "Ticket created successfully"));
});

export const getMyTickets = asyncHandler(async (req, res) => {
  const result = await ticketService.getMyTickets(
    req.user._id,
    req.validatedQuery || req.query
  );
  res
    .status(200)
    .json(new ApiResponse(200, result, "Tickets fetched successfully"));
});

export const getTicketById = asyncHandler(async (req, res) => {
  const ticket = await ticketService.getTicketById(req.params.id, req.user);
  res
    .status(200)
    .json(new ApiResponse(200, { ticket }, "Ticket fetched successfully"));
});

export const updateTicket = asyncHandler(async (req, res) => {
  const ticket = await ticketService.updateTicket(
    req.params.id,
    req.user._id,
    req.body
  );
  res
    .status(200)
    .json(new ApiResponse(200, { ticket }, "Ticket updated successfully"));
});

export const deleteTicket = asyncHandler(async (req, res) => {
  const result = await ticketService.deleteTicket(req.params.id, req.user._id);
  res
    .status(200)
    .json(new ApiResponse(200, result, "Ticket deleted successfully"));
});

export const getTicketActivities = asyncHandler(async (req, res) => {
  const activities = await activityService.getTicketActivities(
    req.params.id,
    req.user
  );
  res
    .status(200)
    .json(new ApiResponse(200, { activities }, "Activity log fetched successfully"));
});
