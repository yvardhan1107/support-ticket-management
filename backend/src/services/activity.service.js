import Activity from "../models/activity.model.js";
import { verifyTicketAccess } from "./ticket.service.js";

export const getTicketActivities = async (ticketId, user) => {
  await verifyTicketAccess(ticketId, user);

  return Activity.find({ ticketId })
    .sort({ createdAt: -1 })
    .populate("performedBy", "name email role")
    .lean();
};
