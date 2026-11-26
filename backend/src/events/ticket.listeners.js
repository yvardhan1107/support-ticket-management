import eventEmitter from "./eventEmitter.js";
import { EVENTS } from "./eventTypes.js";
import Activity from "../models/activity.model.js";
import Notification from "../models/notification.model.js";
import User from "../models/user.model.js";

let isRegistered = false;

const notifyAdmins = async ({ ticketId, message, type }) => {
  const admins = await User.find({ role: "admin" }).select("_id").lean();
  if (!admins.length) return;
  await Notification.insertMany(
    admins.map((admin) => ({
      recipient: admin._id,
      ticketId,
      message,
      type,
      isRead: false,
    }))
  );
};

export const registerTicketListeners = () => {
  if (isRegistered) return;
  isRegistered = true;

  eventEmitter.on(EVENTS.TICKET_CREATED, async (data) => {
    try {
      await Activity.create({
        ticketId: data.ticketId,
        performedBy: data.performedBy,
        eventType: "TICKET_CREATED",
        message: "A new support ticket was created",
        newValue: {
          title: data.title,
          category: data.category,
          priority: data.priority,
        },
      });

      await notifyAdmins({
        ticketId: data.ticketId,
        message: `New ticket (${data.ticketCode || ""}): ${data.title}`,
        type: "TICKET_CREATED",
      });
    } catch (error) {
      console.error("TICKET_CREATED listener failed:", error.message);
    }
  });

  eventEmitter.on(EVENTS.TICKET_UPDATED, async (data) => {
    try {
      await Activity.create({
        ticketId: data.ticketId,
        performedBy: data.performedBy,
        eventType: "TICKET_UPDATED",
        message: "Ticket details were updated",
        oldValue: data.oldValue,
        newValue: data.newValue,
      });

      await notifyAdmins({
        ticketId: data.ticketId,
        message: `Ticket updated: ${data.title}`,
        type: "TICKET_UPDATED",
      });
    } catch (error) {
      console.error("TICKET_UPDATED listener failed:", error.message);
    }
  });

  eventEmitter.on(EVENTS.STATUS_CHANGED, async (data) => {
    try {
      await Activity.create({
        ticketId: data.ticketId,
        performedBy: data.performedBy,
        eventType: "STATUS_CHANGED",
        message: `Status changed from ${data.oldStatus} to ${data.newStatus}`,
        oldValue: data.oldStatus,
        newValue: data.newStatus,
      });

      // Avoid duplicate notification when resolving; TICKET_RESOLVED handles it
      if (data.newStatus !== "resolved" && data.ticketOwnerId) {
        await Notification.create({
          recipient: data.ticketOwnerId,
          ticketId: data.ticketId,
          message: `Your ticket "${data.title}" status changed to ${data.newStatus}`,
          type: "STATUS_CHANGED",
          isRead: false,
        });
      }
    } catch (error) {
      console.error("STATUS_CHANGED listener failed:", error.message);
    }
  });

  eventEmitter.on(EVENTS.PRIORITY_CHANGED, async (data) => {
    try {
      await Activity.create({
        ticketId: data.ticketId,
        performedBy: data.performedBy,
        eventType: "PRIORITY_CHANGED",
        message: `Priority changed from ${data.oldPriority} to ${data.newPriority}`,
        oldValue: data.oldPriority,
        newValue: data.newPriority,
      });

      if (data.ticketOwnerId) {
        await Notification.create({
          recipient: data.ticketOwnerId,
          ticketId: data.ticketId,
          message: `Your ticket "${data.title}" priority changed to ${data.newPriority}`,
          type: "PRIORITY_CHANGED",
          isRead: false,
        });
      }
    } catch (error) {
      console.error("PRIORITY_CHANGED listener failed:", error.message);
    }
  });

  eventEmitter.on(EVENTS.COMMENT_ADDED, async (data) => {
    try {
      await Activity.create({
        ticketId: data.ticketId,
        performedBy: data.performedBy,
        eventType: "COMMENT_ADDED",
        message: `${data.performerRole === "admin" ? "Admin" : "User"} added a comment`,
      });

      if (data.performerRole === "admin") {
        if (data.ticketOwnerId && String(data.ticketOwnerId) !== String(data.performedBy)) {
          await Notification.create({
            recipient: data.ticketOwnerId,
            ticketId: data.ticketId,
            message: `Support responded to your ticket "${data.title}"`,
            type: "COMMENT_ADDED",
            isRead: false,
          });
        }
      } else {
        await notifyAdmins({
          ticketId: data.ticketId,
          message: `New comment on ticket "${data.title}"`,
          type: "COMMENT_ADDED",
        });
      }
    } catch (error) {
      console.error("COMMENT_ADDED listener failed:", error.message);
    }
  });

  eventEmitter.on(EVENTS.TICKET_RESOLVED, async (data) => {
    try {
      await Activity.create({
        ticketId: data.ticketId,
        performedBy: data.performedBy,
        eventType: "TICKET_RESOLVED",
        message: "Ticket was marked as resolved",
      });

      if (data.ticketOwnerId) {
        await Notification.create({
          recipient: data.ticketOwnerId,
          ticketId: data.ticketId,
          message: `Your ticket "${data.title}" has been resolved`,
          type: "TICKET_RESOLVED",
          isRead: false,
        });
      }
    } catch (error) {
      console.error("TICKET_RESOLVED listener failed:", error.message);
    }
  });

  eventEmitter.on(EVENTS.TICKET_DELETED, async (data) => {
    try {
      await Activity.create({
        ticketId: data.ticketId,
        performedBy: data.performedBy,
        eventType: "TICKET_DELETED",
        message: "Ticket was deleted by the user",
      });
    } catch (error) {
      console.error("TICKET_DELETED listener failed:", error.message);
    }
  });
};
