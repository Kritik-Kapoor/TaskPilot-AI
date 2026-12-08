"use client";

import {
  Command,
  CommandGroup,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { Command as CommandPrimitive } from "cmdk";
import {
  Loader2,
  Search,
  Ticket as TicketIcon,
} from "lucide-react";
import { useEffect, useRef } from "react";
import useNavbarSearch from "../hooks/useNavbarSearch";
import { HighlightedSegments, HighlightedText } from "./HighlightedText";

const NavbarSearch = () => {
  const { state, actions } = useNavbarSearch();
  const {
    open,
    query,
    trimmedQuery,
    tickets,
    pages,
    isSearching,
    isError,
    hasResults,
  } = state;

  const inputRef = useRef<HTMLInputElement>(null);

  // Cmd/Ctrl + K focuses the search box from anywhere.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        inputRef.current?.focus();
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const select = (run: () => void) => () => {
    run();
    inputRef.current?.blur();
  };

  const showEmpty = Boolean(trimmedQuery) && !isSearching && !hasResults;

  return (
    <div className="relative">
      <Command
        shouldFilter={false}
        loop
        label="Search tickets and pages"
        className="h-auto w-full overflow-visible rounded-none bg-transparent p-0"
        onKeyDown={(event) => {
          if (event.key === "Escape") {
            event.preventDefault();
            inputRef.current?.blur();
          }
        }}
      >
        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-3 z-10 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <CommandPrimitive.Input
            asChild
            value={query}
            onValueChange={actions.setQuery}
            onFocus={() => actions.setOpen(true)}
            onBlur={() => actions.setOpen(false)}
          >
            <Input
              ref={inputRef}
              placeholder="Search tickets, pages..."
              className="h-9 bg-muted/40 pr-12 pl-9"
              autoComplete="off"
              spellCheck={false}
            />
          </CommandPrimitive.Input>
          {isSearching ? (
            <Loader2 className="pointer-events-none absolute top-1/2 right-3 size-3.5 -translate-y-1/2 animate-spin text-muted-foreground" />
          ) : (
            <kbd className="pointer-events-none absolute top-1/2 right-3 hidden -translate-y-1/2 rounded border bg-background px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground sm:inline-block">
              ⌘K
            </kbd>
          )}
        </div>

        {open && (
          <div
            className="absolute top-full z-50 mt-1.5 w-full overflow-hidden rounded-lg border bg-popover text-popover-foreground shadow-lg"
            onMouseDown={(event) => event.preventDefault()}
          >
            <CommandList className="max-h-[min(26rem,70vh)] p-1">
              {trimmedQuery && tickets.length > 0 && (
                <CommandGroup heading="Tickets">
                  {tickets.map((ticket) => (
                    <CommandItem
                      key={ticket.id}
                      value={`ticket-${ticket.id}`}
                      onSelect={select(() => actions.openTicket(ticket))}
                      className="items-start gap-2.5 py-2"
                    >
                      <TicketIcon className="mt-0.5 text-muted-foreground" />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-baseline gap-2">
                          <span className="shrink-0 text-[11px] font-medium text-muted-foreground">
                            <HighlightedText
                              text={ticket.ticketKey}
                              query={trimmedQuery}
                            />
                          </span>
                          <span className="truncate text-xs font-medium">
                            <HighlightedText
                              text={ticket.title}
                              query={trimmedQuery}
                            />
                          </span>
                        </div>
                        {ticket.descriptionSnippet && (
                          <p className="mt-0.5 line-clamp-2 text-[11px] text-muted-foreground">
                            <HighlightedSegments
                              segments={ticket.descriptionSnippet}
                            />
                          </p>
                        )}
                      </div>
                    </CommandItem>
                  ))}
                </CommandGroup>
              )}

              {trimmedQuery && tickets.length === 0 && isSearching && (
                <p className="px-2.5 py-2 text-[11px] text-muted-foreground">
                  Searching tickets…
                </p>
              )}

              {trimmedQuery && isError && !isSearching && (
                <p className="px-2.5 py-2 text-[11px] text-destructive">
                  Couldn&apos;t search tickets. Try again.
                </p>
              )}

              {pages.length > 0 && (
                <CommandGroup heading="Go to">
                  {pages.map((page) => (
                    <CommandItem
                      key={page.href}
                      value={`page-${page.href}`}
                      onSelect={select(() => actions.openPage(page))}
                    >
                      <page.icon className="text-muted-foreground" />
                      <HighlightedText text={page.title} query={trimmedQuery} />
                    </CommandItem>
                  ))}
                </CommandGroup>
              )}

              {showEmpty && (
                <p className="px-2.5 py-6 text-center text-xs text-muted-foreground">
                  No results for “{trimmedQuery}”
                </p>
              )}
            </CommandList>

            <div
              className={cn(
                "flex items-center gap-3 border-t px-3 py-1.5 text-[10px] text-muted-foreground",
              )}
            >
              <span>↑↓ navigate</span>
              <span>↵ open</span>
              <span>esc close</span>
            </div>
          </div>
        )}
      </Command>
    </div>
  );
};

export default NavbarSearch;
