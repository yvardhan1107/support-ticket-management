import { Router } from "express";
import * as ticketController from "../controllers/ticket.controller.js";
import * as commentController from "../controllers/comment.controller.js";
import { isAuthenticated } from "../middlewares/auth.middleware.js";
import { validate } from "../middlewares/validate.middleware.js";
import {
  createCommentSchema,
  createTicketSchema,
  objectIdParamSchema,
  ticketQuerySchema,
  updateTicketSchema,
} from "../validations/ticket.validation.js";

const router = Router();

router.use(isAuthenticated);

router.post("/", validate(createTicketSchema), ticketController.createTicket);
router.get("/", validate(ticketQuerySchema, "query"), ticketController.getMyTickets);
router.get(
  "/:id",
  validate(objectIdParamSchema, "params"),
  ticketController.getTicketById
);
router.patch(
  "/:id",
  validate(objectIdParamSchema, "params"),
  validate(updateTicketSchema),
  ticketController.updateTicket
);
router.delete(
  "/:id",
  validate(objectIdParamSchema, "params"),
  ticketController.deleteTicket
);
router.get(
  "/:id/activity",
  validate(objectIdParamSchema, "params"),
  ticketController.getTicketActivities
);

router.post(
  "/:id/comments",
  validate(objectIdParamSchema, "params"),
  validate(createCommentSchema),
  commentController.addComment
);
router.get(
  "/:id/comments",
  validate(objectIdParamSchema, "params"),
  commentController.getTicketComments
);

export default router;
