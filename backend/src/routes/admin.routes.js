import { Router } from "express";
import * as adminController from "../controllers/admin.controller.js";
import { isAuthenticated } from "../middlewares/auth.middleware.js";
import { authorizeRoles } from "../middlewares/role.middleware.js";
import { validate } from "../middlewares/validate.middleware.js";
import {
  objectIdParamSchema,
  ticketQuerySchema,
  updatePrioritySchema,
  updateStatusSchema,
} from "../validations/ticket.validation.js";

const router = Router();

router.use(isAuthenticated, authorizeRoles("admin"));

router.get("/dashboard/stats", adminController.getDashboardStats);
router.get("/tickets", validate(ticketQuerySchema, "query"), adminController.getAllTickets);
router.get(
  "/tickets/:id",
  validate(objectIdParamSchema, "params"),
  adminController.getTicketById
);
router.patch(
  "/tickets/:id/status",
  validate(objectIdParamSchema, "params"),
  validate(updateStatusSchema),
  adminController.updateTicketStatus
);
router.patch(
  "/tickets/:id/priority",
  validate(objectIdParamSchema, "params"),
  validate(updatePrioritySchema),
  adminController.updateTicketPriority
);

export default router;
