import { z } from "zod";

export const workspaceSearchQuerySchema = z.object({
  q: z
    .string()
    .trim()
    .min(1, "Search query is required")
    .max(100, "Search query must be 100 characters or less"),
  projectId: z.uuid("Invalid project ID"),
});

export type WorkspaceSearchQuery = z.infer<typeof workspaceSearchQuerySchema>;
