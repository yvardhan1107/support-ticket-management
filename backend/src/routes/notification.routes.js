import { Router } from "express";
import * as notificationController from "../controllers/notification.controller.js";
import { isAuthenticated } from "../middlewares/auth.middleware.js";
import { validate } from "../middlewares/validate.middleware.js";
import { objectIdParamSchema } from "../validations/ticket.validation.js";

const router = Router();

router.use(isAuthenticated);

router.get("/", notificationController.getNotifications);
router.patch("/read-all", notificationController.markAllAsRead);
router.patch(
  "/:id/read",
  validate(objectIdParamSchema, "params"),
  notificationController.markAsRead
);

export default router;
