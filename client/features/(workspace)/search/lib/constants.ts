import {
  Inbox,
  List,
  Settings,
  Sparkles,
  SquareKanban,
  Users,
  type LucideIcon,
} from "lucide-react";

export type SearchPage = {
  title: string;
  href: string;
  icon: LucideIcon;
  adminOnly?: boolean;
};

// Keep in sync with the sidebar navigation.
export const SEARCH_PAGES: SearchPage[] = [
  { title: "Board", href: "/board", icon: SquareKanban },
  { title: "Backlog", href: "/backlog", icon: List },
  { title: "Inbox", href: "/inbox", icon: Inbox },
  { title: "Assistant", href: "/assistant", icon: Sparkles },
  { title: "Members", href: "/members", icon: Users },
  { title: "Settings", href: "/settings", icon: Settings, adminOnly: true },
];

export const SEARCH_DEBOUNCE_MS = 200;
