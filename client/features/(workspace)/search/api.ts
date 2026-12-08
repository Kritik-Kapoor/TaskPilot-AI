import { apiFetch } from "@/lib/utils/apiClient";
import type { WorkspaceSearchResponse } from "./types";

export const workspaceSearchQueryKey = (query: string, projectId?: string) =>
  ["workspace-search", projectId ?? null, query] as const;

export const searchWorkspace = (
  query: string,
  projectId: string,
  signal?: AbortSignal,
) => {
  const params = new URLSearchParams({ q: query });
  params.set("projectId", projectId);

  return apiFetch<WorkspaceSearchResponse>(`/search?${params.toString()}`, {
    signal,
    fallbackErrorMessage: "Failed to search",
  });
};
