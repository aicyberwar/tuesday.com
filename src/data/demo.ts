import type { BoardData, PriorityKey, StatusKey, TaskGroup, TaskItem } from "../types";

/** Deterministic demo collaborators (initial-based avatars, no remote assets). */
export const DEMO_OWNERS: readonly string[] = ["You", "Ada", "Grace", "Linus"];

/** Accent palette cycled through when the user creates new groups. */
export const GROUP_COLORS: readonly string[] = [
  "#579bfc",
  "#a25ddc",
  "#00c875",
  "#fdab3d",
  "#e2445c",
  "#00a9b5",
];

/** Defaults applied to inline-created tasks: one status click lands on `done`. */
export const DEFAULT_STATUS: StatusKey = "working";
export const DEFAULT_PRIORITY: PriorityKey = "medium";
export const DEFAULT_OWNER = "You";

function pad(value: number): string {
  return value < 10 ? `0${value}` : String(value);
}

function toIso(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** Local calendar date as `YYYY-MM-DD` (never UTC-shifted). */
export function todayIso(now: Date = new Date()): string {
  return toIso(now);
}

/** Local calendar date `days` away from today; negative values land in the past. */
export function isoOffset(days: number, now: Date = new Date()): string {
  const date = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  date.setDate(date.getDate() + days);
  return toIso(date);
}

/** Human label for an ISO date, e.g. `Mon, Jun 15` (UTC-pinned, no drift). */
export function formatDateLabel(iso: string): string {
  const [year, month, day] = iso.split("-").map(Number);
  if (!year || !month || !day) return iso;
  return new Date(Date.UTC(year, month - 1, day)).toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });
}

let idCounter = 0;

/** Collision-resistant id for user-created groups/tasks. */
export function createId(prefix: string): string {
  idCounter += 1;
  return `${prefix}-${Date.now().toString(36)}-${idCounter.toString(36)}`;
}

export function groupColorForIndex(index: number): string {
  const safeIndex = Math.abs(Math.trunc(index));
  return GROUP_COLORS[safeIndex % GROUP_COLORS.length];
}

export interface CreateTaskInput {
  id?: string;
  title: string;
  status?: StatusKey;
  priority?: PriorityKey;
  owner?: string;
  dueDate?: string | null;
}

export function createTask(input: CreateTaskInput): TaskItem {
  return {
    id: input.id ?? createId("task"),
    title: input.title,
    status: input.status ?? DEFAULT_STATUS,
    priority: input.priority ?? DEFAULT_PRIORITY,
    owner: input.owner ?? DEFAULT_OWNER,
    dueDate: input.dueDate ?? null,
  };
}

export function createGroup(name: string, color: string, id?: string): TaskGroup {
  return {
    id: id ?? createId("group"),
    name,
    color,
    collapsed: false,
    tasks: [],
  };
}

/**
 * The seeded demo board. Dates are relative to "today" so the Schedule view
 * always shows a mix of overdue, upcoming, and undated work.
 */
export function createDemoData(now: Date = new Date()): BoardData {
  const at = (days: number) => isoOffset(days, now);

  return {
    version: 1,
    groups: [
      {
        id: "g-this-week",
        name: "This Week",
        color: "#579bfc",
        collapsed: false,
        tasks: [
          {
            id: "t-launch-brief",
            title: "Draft the launch brief",
            status: "working",
            priority: "high",
            owner: "You",
            dueDate: at(1),
          },
          {
            id: "t-brand-mockups",
            title: "Review brand refresh mockups",
            status: "done",
            priority: "medium",
            owner: "Ada",
            dueDate: at(2),
          },
          {
            id: "t-vendor-quotes",
            title: "Collect vendor quotes",
            status: "stuck",
            priority: "high",
            owner: "Grace",
            dueDate: at(-2),
          },
          {
            id: "t-standup-notes",
            title: "Publish weekly standup notes",
            status: "scheduled",
            priority: "low",
            owner: "Linus",
            dueDate: at(4),
          },
        ],
      },
      {
        id: "g-next-sprint",
        name: "Next Sprint",
        color: "#a25ddc",
        collapsed: false,
        tasks: [
          {
            id: "t-onboarding-flow",
            title: "Prototype onboarding flow",
            status: "working",
            priority: "high",
            owner: "Ada",
            dueDate: at(7),
          },
          {
            id: "t-pricing-copy",
            title: "Rewrite pricing page copy",
            status: "scheduled",
            priority: "medium",
            owner: "You",
            dueDate: at(9),
          },
          {
            id: "t-analytics-events",
            title: "Instrument analytics events",
            status: "stuck",
            priority: "medium",
            owner: "Grace",
            dueDate: at(11),
          },
          {
            id: "t-design-tokens",
            title: "Audit design tokens",
            status: "done",
            priority: "low",
            owner: "Linus",
            dueDate: null,
          },
        ],
      },
      {
        id: "g-backlog",
        name: "Backlog",
        color: "#00c875",
        collapsed: false,
        tasks: [
          {
            id: "t-mobile-nav",
            title: "Polish mobile navigation",
            status: "working",
            priority: "medium",
            owner: "You",
            dueDate: null,
          },
          {
            id: "t-dark-palette",
            title: "Explore dark mode palette",
            status: "scheduled",
            priority: "low",
            owner: "Ada",
            dueDate: null,
          },
          {
            id: "t-csv-export",
            title: "Fix CSV export encoding bug",
            status: "stuck",
            priority: "high",
            owner: "Grace",
            dueDate: at(21),
          },
        ],
      },
    ],
  };
}
