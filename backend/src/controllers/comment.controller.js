import asyncHandler from "../utils/asyncHandler.js";
import ApiResponse from "../utils/ApiResponse.js";
import * as commentService from "../services/comment.service.js";

export const addComment = asyncHandler(async (req, res) => {
  const comment = await commentService.addComment(
    req.params.id,
    req.user,
    req.body.message
  );
  res
    .status(201)
    .json(new ApiResponse(201, { comment }, "Comment added successfully"));
});

export const getTicketComments = asyncHandler(async (req, res) => {
  const comments = await commentService.getTicketComments(req.params.id, req.user);
  res
    .status(200)
    .json(new ApiResponse(200, { comments }, "Comments fetched successfully"));
});
