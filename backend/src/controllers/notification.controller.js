import asyncHandler from "../utils/asyncHandler.js";
import ApiResponse from "../utils/ApiResponse.js";
import * as notificationService from "../services/notification.service.js";

export const getNotifications = asyncHandler(async (req, res) => {
  const result = await notificationService.getUserNotifications(req.user._id);
  res
    .status(200)
    .json(new ApiResponse(200, result, "Notifications fetched successfully"));
});

export const markAsRead = asyncHandler(async (req, res) => {
  const notification = await notificationService.markNotificationAsRead(
    req.params.id,
    req.user._id
  );
  res
    .status(200)
    .json(new ApiResponse(200, { notification }, "Notification marked as read"));
});

export const markAllAsRead = asyncHandler(async (req, res) => {
  const result = await notificationService.markAllNotificationsAsRead(req.user._id);
  res
    .status(200)
    .json(new ApiResponse(200, result, "All notifications marked as read"));
});
