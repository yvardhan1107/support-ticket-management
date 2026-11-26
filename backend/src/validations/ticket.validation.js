import { z } from "zod";

export const CATEGORIES = ["technical", "billing", "account", "general", "other"];
export const PRIORITIES = ["low", "medium", "high", "urgent"];
export const STATUSES = ["open", "in_progress", "waiting_for_user", "resolved", "closed"];

export const createTicketSchema = z
  .object({
    title: z.string().trim().min(5, "Title must be at least 5 characters").max(150),
    description: z
      .string()
      .trim()
      .min(10, "Description must be at least 10 characters")
      .max(5000),
    category: z.enum(CATEGORIES),
    priority: z.enum(PRIORITIES).default("medium"),
  })
  .strict();

export const updateTicketSchema = z
  .object({
    title: z.string().trim().min(5).max(150).optional(),
    description: z.string().trim().min(10).max(5000).optional(),
    category: z.enum(CATEGORIES).optional(),
    priority: z.enum(PRIORITIES).optional(),
  })
  .strict()
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field must be provided to update",
  });

export const updateStatusSchema = z
  .object({
    status: z.enum(STATUSES),
  })
  .strict();

export const updatePrioritySchema = z
  .object({
    priority: z.enum(PRIORITIES),
  })
  .strict();

export const createCommentSchema = z
  .object({
    message: z
      .string()
      .trim()
      .min(1, "Comment cannot be empty")
      .max(2000, "Comment cannot exceed 2000 characters"),
  })
  .strict();

export const objectIdParamSchema = z.object({
  id: z.string().regex(/^[0-9a-fA-F]{24}$/, "Invalid resource ID"),
});

export const ticketQuerySchema = z.object({
  status: z.enum(STATUSES).optional(),
  priority: z.enum(PRIORITIES).optional(),
  category: z.enum(CATEGORIES).optional(),
  search: z.string().trim().max(100).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(10),
  sort: z
    .enum(["createdAt", "-createdAt", "updatedAt", "-updatedAt", "priority", "-priority"])
    .default("-createdAt"),
});
