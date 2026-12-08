import { Router } from "express";
import { searchWorkspaceHandler } from "../controllers/search.controller.js";
import { validate } from "../middlewares/validateSchema.middleware.js";
import { workspaceSearchQuerySchema } from "../schemas/search.schema.js";

const router = Router();

router.get(
  "/",
  validate(workspaceSearchQuerySchema, "query"),
  searchWorkspaceHandler,
);

export default router;
