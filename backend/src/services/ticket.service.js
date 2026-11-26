import Ticket from "../models/ticket.model.js";
import ApiError from "../utils/ApiError.js";
import eventEmitter from "../events/eventEmitter.js";
import { EVENTS } from "../events/eventTypes.js";

const buildTicketFilter = ({ status, priority, category, search }) => {
  const filter = { isDeleted: false };
  if (status) filter.status = status;
  if (priority) filter.priority = priority;
  if (category) filter.category = category;
  if (search) {
    const escaped = search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    filter.$or = [
      { title: { $regex: escaped, $options: "i" } },
      { ticketCode: { $regex: escaped, $options: "i" } },
    ];
  }
  return filter;
};

export const verifyTicketAccess = async (ticketId, user) => {
  const ticket = await Ticket.findOne({ _id: ticketId, isDeleted: false }).populate(
    "createdBy",
    "name email role"
  );

  if (!ticket) {
    throw new ApiError(404, "Ticket not found");
  }

  if (
    user.role !== "admin" &&
    String(ticket.createdBy._id) !== String(user._id)
  ) {
    throw new ApiError(403, "You are not authorized to access this ticket");
  }

  return ticket;
};

export const createTicket = async (data, userId) => {
  const ticket = await Ticket.create({
    title: data.title,
    description: data.description,
    category: data.category,
    priority: data.priority || "medium",
    createdBy: userId,
    status: "open",
  });

  await ticket.populate("createdBy", "name email role");

  eventEmitter.emit(EVENTS.TICKET_CREATED, {
    ticketId: ticket._id,
    ticketCode: ticket.ticketCode,
    performedBy: userId,
    title: ticket.title,
    category: ticket.category,
    priority: ticket.priority,
  });

  return ticket;
};

export const getMyTickets = async (userId, query) => {
  const { page = 1, limit = 10, sort = "-createdAt" } = query;
  const filter = { ...buildTicketFilter(query), createdBy: userId };

  const skip = (page - 1) * limit;

  const [tickets, total, statsAgg] = await Promise.all([
    Ticket.find(filter)
      .sort(sort)
      .skip(skip)
      .limit(limit)
      .populate("createdBy", "name email")
      .lean(),
    Ticket.countDocuments(filter),
    Ticket.aggregate([
      { $match: { createdBy: userId, isDeleted: false } },
      { $group: { _id: "$status", count: { $sum: 1 } } },
    ]),
  ]);

  const summary = {
    total: 0,
    open: 0,
    in_progress: 0,
    waiting_for_user: 0,
    resolved: 0,
    closed: 0,
  };
  for (const row of statsAgg) {
    summary[row._id] = row.count;
    summary.total += row.count;
  }

  return {
    tickets,
    summary,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit) || 1,
    },
  };
};

export const getTicketById = async (ticketId, user) => {
  return verifyTicketAccess(ticketId, user);
};

export const updateTicket = async (ticketId, userId, updates) => {
  const ticket = await Ticket.findOne({ _id: ticketId, isDeleted: false });
  if (!ticket) {
    throw new ApiError(404, "Ticket not found");
  }

  if (String(ticket.createdBy) !== String(userId)) {
    throw new ApiError(403, "You are not authorized to edit this ticket");
  }

  if (ticket.status !== "open") {
    throw new ApiError(400, "Only open tickets can be edited");
  }

  const oldValue = {};
  const newValue = {};
  for (const key of Object.keys(updates)) {
    if (ticket[key] !== updates[key]) {
      oldValue[key] = ticket[key];
      newValue[key] = updates[key];
      ticket[key] = updates[key];
    }
  }

  await ticket.save();
  await ticket.populate("createdBy", "name email role");

  if (Object.keys(newValue).length > 0) {
    eventEmitter.emit(EVENTS.TICKET_UPDATED, {
      ticketId: ticket._id,
      performedBy: userId,
      title: ticket.title,
      oldValue,
      newValue,
    });
  }

  return ticket;
};

export const deleteTicket = async (ticketId, userId) => {
  const ticket = await Ticket.findOne({ _id: ticketId, isDeleted: false });
  if (!ticket) {
    throw new ApiError(404, "Ticket not found");
  }

  if (String(ticket.createdBy) !== String(userId)) {
    throw new ApiError(403, "You are not authorized to delete this ticket");
  }

  if (ticket.status !== "open") {
    throw new ApiError(400, "Only open tickets can be deleted");
  }

  ticket.isDeleted = true;
  await ticket.save();

  eventEmitter.emit(EVENTS.TICKET_DELETED, {
    ticketId: ticket._id,
    performedBy: userId,
  });

  return { _id: ticket._id };
};

export const getAllTickets = async (query) => {
  const { page = 1, limit = 10, sort = "-createdAt" } = query;
  const filter = buildTicketFilter(query);
  const skip = (page - 1) * limit;

  const [tickets, total] = await Promise.all([
    Ticket.find(filter)
      .sort(sort)
      .skip(skip)
      .limit(limit)
      .populate("createdBy", "name email")
      .lean(),
    Ticket.countDocuments(filter),
  ]);

  return {
    tickets,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit) || 1,
    },
  };
};

export const updateTicketStatus = async (ticketId, newStatus, adminId) => {
  const ticket = await Ticket.findOne({ _id: ticketId, isDeleted: false });
  if (!ticket) {
    throw new ApiError(404, "Ticket not found");
  }

  const oldStatus = ticket.status;
  if (oldStatus === newStatus) {
    await ticket.populate("createdBy", "name email role");
    return ticket;
  }

  ticket.status = newStatus;
  if (newStatus === "resolved") {
    ticket.resolvedAt = new Date();
  } else if (oldStatus === "resolved") {
    ticket.resolvedAt = null;
  }

  await ticket.save();
  await ticket.populate("createdBy", "name email role");

  eventEmitter.emit(EVENTS.STATUS_CHANGED, {
    ticketId: ticket._id,
    performedBy: adminId,
    ticketOwnerId: ticket.createdBy._id,
    title: ticket.title,
    oldStatus,
    newStatus,
  });

  if (newStatus === "resolved") {
    eventEmitter.emit(EVENTS.TICKET_RESOLVED, {
      ticketId: ticket._id,
      performedBy: adminId,
      ticketOwnerId: ticket.createdBy._id,
      title: ticket.title,
    });
  }

  return ticket;
};

export const updateTicketPriority = async (ticketId, newPriority, adminId) => {
  const ticket = await Ticket.findOne({ _id: ticketId, isDeleted: false });
  if (!ticket) {
    throw new ApiError(404, "Ticket not found");
  }

  const oldPriority = ticket.priority;
  if (oldPriority === newPriority) {
    await ticket.populate("createdBy", "name email role");
    return ticket;
  }

  ticket.priority = newPriority;
  await ticket.save();
  await ticket.populate("createdBy", "name email role");

  eventEmitter.emit(EVENTS.PRIORITY_CHANGED, {
    ticketId: ticket._id,
    performedBy: adminId,
    ticketOwnerId: ticket.createdBy._id,
    title: ticket.title,
    oldPriority,
    newPriority,
  });

  return ticket;
};

export const getAdminDashboardStats = async () => {
  const sevenDaysAgo = new Date();
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 6);
  sevenDaysAgo.setHours(0, 0, 0, 0);

  const [statusAgg, priorityAgg, categoryAgg, createdDaily, resolvedDaily] =
    await Promise.all([
      Ticket.aggregate([
        { $match: { isDeleted: false } },
        { $group: { _id: "$status", count: { $sum: 1 } } },
      ]),
      Ticket.aggregate([
        { $match: { isDeleted: false } },
        { $group: { _id: "$priority", count: { $sum: 1 } } },
      ]),
      Ticket.aggregate([
        { $match: { isDeleted: false } },
        { $group: { _id: "$category", count: { $sum: 1 } } },
      ]),
      Ticket.aggregate([
        { $match: { isDeleted: false, createdAt: { $gte: sevenDaysAgo } } },
        {
          $group: {
            _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt" } },
            count: { $sum: 1 },
          },
        },
      ]),
      Ticket.aggregate([
        {
          $match: {
            isDeleted: false,
            resolvedAt: { $ne: null, $gte: sevenDaysAgo },
          },
        },
        {
          $group: {
            _id: { $dateToString: { format: "%Y-%m-%d", date: "$resolvedAt" } },
            count: { $sum: 1 },
          },
        },
      ]),
    ]);

  const byStatus = {
    open: 0,
    in_progress: 0,
    waiting_for_user: 0,
    resolved: 0,
    closed: 0,
  };
  let totalTickets = 0;
  for (const item of statusAgg) {
    byStatus[item._id] = item.count;
    totalTickets += item.count;
  }

  const byPriority = { low: 0, medium: 0, high: 0, urgent: 0 };
  for (const item of priorityAgg) {
    byPriority[item._id] = item.count;
  }

  const byCategory = {};
  for (const item of categoryAgg) {
    byCategory[item._id] = item.count;
  }

  const createdMap = Object.fromEntries(createdDaily.map((d) => [d._id, d.count]));
  const resolvedMap = Object.fromEntries(resolvedDaily.map((d) => [d._id, d.count]));

  const weeklyActivity = [];
  for (let i = 0; i < 7; i++) {
    const d = new Date(sevenDaysAgo);
    d.setDate(sevenDaysAgo.getDate() + i);
    const dateKey = d.toISOString().slice(0, 10);
    const label = d.toLocaleDateString("en-US", { weekday: "short" });
    weeklyActivity.push({
      date: dateKey,
      day: label,
      created: createdMap[dateKey] || 0,
      resolved: resolvedMap[dateKey] || 0,
    });
  }

  return {
    totalTickets,
    byStatus,
    byPriority,
    byCategory,
    weeklyActivity,
  };
};
