import { Request, Response } from "express";
import {
  ApiError,
  ApiResponse,
  getErrorMessage,
} from "../utils/apiResponse.js";
import type { WorkspaceSearchQuery } from "../schemas/search.schema.js";
import { searchTickets } from "../services/search.service.js";
import { getWorkspaceUser } from "../middlewares/authenticateWorkspaceUser.middleware.js";

export const searchWorkspaceHandler = async (req: Request, res: Response) => {
  try {
    const query = req.validated!.query as WorkspaceSearchQuery;
    const { userId, orgId } = getWorkspaceUser(req);

    const tickets = await searchTickets(orgId, userId, query);

    return new ApiResponse(
      200,
      { tickets },
      "Search results fetched successfully",
    ).send(res);
  } catch (error) {
    if (error instanceof ApiError) {
      return new ApiResponse(error.statusCode, null, error.message).send(res);
    }

    return new ApiError(500, getErrorMessage(error)).send(res);
  }
};
