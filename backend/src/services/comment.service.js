import Comment from "../models/comment.model.js";
import eventEmitter from "../events/eventEmitter.js";
import { EVENTS } from "../events/eventTypes.js";
import { verifyTicketAccess } from "./ticket.service.js";

export const addComment = async (ticketId, user, message) => {
  const ticket = await verifyTicketAccess(ticketId, user);

  const comment = await Comment.create({
    ticketId: ticket._id,
    userId: user._id,
    message,
  });

  await comment.populate("userId", "name email role");

  eventEmitter.emit(EVENTS.COMMENT_ADDED, {
    ticketId: ticket._id,
    performedBy: user._id,
    performerRole: user.role,
    ticketOwnerId: ticket.createdBy._id,
    title: ticket.title,
  });

  return comment;
};

export const getTicketComments = async (ticketId, user) => {
  await verifyTicketAccess(ticketId, user);

  return Comment.find({ ticketId })
    .sort({ createdAt: 1 })
    .populate("userId", "name email role")
    .lean();
};
