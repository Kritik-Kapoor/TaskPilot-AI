"use client";

import { useDebounced } from "@/lib/hooks/useDebounced";
import { useProject } from "@/providers/projectProvider";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useCallback, useMemo, useState } from "react";
import { searchWorkspace, workspaceSearchQueryKey } from "../api";
import { matchesWordPrefixes } from "../lib/searchText";
import {
  SEARCH_DEBOUNCE_MS,
  SEARCH_PAGES,
  type SearchPage,
} from "../lib/constants";
import type { TicketSearchResult } from "../types";

const useNavbarSearch = () => {
  const router = useRouter();
  const { activeProject, buildWorkspacePath, isProjectAdmin } = useProject();

  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");

  const trimmedQuery = query.trim();
  const debouncedQuery = useDebounced(trimmedQuery, SEARCH_DEBOUNCE_MS);
  const activeProjectId = activeProject?.id;

  const {
    data: searchData,
    isFetching,
    isError,
  } = useQuery({
    queryKey: workspaceSearchQueryKey(debouncedQuery, activeProjectId),
    queryFn: ({ signal }) =>
      searchWorkspace(debouncedQuery, activeProjectId!, signal),
    enabled: open && debouncedQuery.length > 0 && Boolean(activeProjectId),
    placeholderData: keepPreviousData,
    staleTime: 30_000,
  });

  // Hide stale results the moment the box is cleared.
  const tickets = useMemo<TicketSearchResult[]>(
    () => (trimmedQuery ? (searchData?.tickets ?? []) : []),
    [searchData, trimmedQuery],
  );

  const pages = useMemo(
    () =>
      SEARCH_PAGES.filter(
        (page) =>
          (!page.adminOnly || isProjectAdmin) &&
          matchesWordPrefixes(page.title, trimmedQuery),
      ),
    [isProjectAdmin, trimmedQuery],
  );

  const isSearching =
    trimmedQuery.length > 0 && (trimmedQuery !== debouncedQuery || isFetching);

  const hasResults =
    tickets.length > 0 || pages.length > 0;

  const reset = useCallback(() => {
    setOpen(false);
    setQuery("");
  }, []);

  const openTicket = useCallback(
    (ticket: TicketSearchResult) => {
      router.push(buildWorkspacePath(`/ticket/${ticket.id}`));
      reset();
    },
    [buildWorkspacePath, reset, router],
  );

  const openPage = useCallback(
    (page: SearchPage) => {
      router.push(buildWorkspacePath(page.href));
      reset();
    },
    [buildWorkspacePath, reset, router],
  );

  return {
    state: {
      open,
      query,
      trimmedQuery,
      tickets,
      pages,
      activeProjectId,
      isSearching,
      isError,
      hasResults,
    },
    actions: {
      setOpen,
      setQuery,
      openTicket,
      openPage,
    },
  };
};

export default useNavbarSearch;
