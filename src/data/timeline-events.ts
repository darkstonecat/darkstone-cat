export type TimelineEventType = "major" | "secondary";

export interface TimelineEvent {
  id: number;
  date: string;
  dateKey: string;
  nameKey: string;
  descriptionKey: string;
  type: TimelineEventType;
  /** Outside page about the event, opened in a new tab (e.g. the Egara Juga site). */
  href?: string;
}

const EGARA_JUGA_URL = "https://www.egarajuga.cat/";

export const TIMELINE_EVENTS: TimelineEvent[] = [
  {
    id: 1,
    date: "2024-09-14",
    dateKey: "timeline_date_1",
    nameKey: "timeline_name_1",
    descriptionKey: "timeline_desc_1",
    type: "major",
  },
  {
    id: 2,
    date: "2024-11-30",
    dateKey: "timeline_date_2",
    nameKey: "timeline_name_2",
    descriptionKey: "timeline_desc_2",
    type: "major",
    href: EGARA_JUGA_URL,
  },
  {
    id: 3,
    date: "2025-04-05",
    dateKey: "timeline_date_3",
    nameKey: "timeline_name_3",
    descriptionKey: "timeline_desc_3",
    type: "secondary",
  },
  {
    id: 4,
    date: "2025-05-24",
    dateKey: "timeline_date_4",
    nameKey: "timeline_name_4",
    descriptionKey: "timeline_desc_4",
    type: "secondary",
  },
  {
    id: 5,
    date: "2025-09-13",
    dateKey: "timeline_date_5",
    nameKey: "timeline_name_5",
    descriptionKey: "timeline_desc_5",
    type: "major",
  },
  {
    id: 6,
    date: "2025-10-04",
    dateKey: "timeline_date_6",
    nameKey: "timeline_name_6",
    descriptionKey: "timeline_desc_6",
    type: "secondary",
  },
  {
    id: 7,
    date: "2025-10-25",
    dateKey: "timeline_date_7",
    nameKey: "timeline_name_7",
    descriptionKey: "timeline_desc_7",
    type: "secondary",
  },
  {
    id: 8,
    date: "2025-11-29",
    dateKey: "timeline_date_8",
    nameKey: "timeline_name_8",
    descriptionKey: "timeline_desc_8",
    type: "major",
    href: EGARA_JUGA_URL,
  },
  {
    id: 9,
    date: "2025-12-20",
    dateKey: "timeline_date_9",
    nameKey: "timeline_name_9",
    descriptionKey: "timeline_desc_9",
    type: "secondary",
  },
  {
    id: 10,
    date: "2026-02-28",
    dateKey: "timeline_date_10",
    nameKey: "timeline_name_10",
    descriptionKey: "timeline_desc_10",
    type: "major",
  },
  {
    id: 12,
    date: "2026-04-24",
    dateKey: "timeline_date_12",
    nameKey: "timeline_name_12",
    descriptionKey: "timeline_desc_12",
    type: "major",
  },
  {
    id: 13,
    date: "2026-05-09",
    dateKey: "timeline_date_13",
    nameKey: "timeline_name_13",
    descriptionKey: "timeline_desc_13",
    type: "secondary",
  },
  {
    id: 14,
    date: "2026-09-12",
    dateKey: "timeline_date_14",
    nameKey: "timeline_name_14",
    descriptionKey: "timeline_desc_14",
    type: "major",
  },
  {
    id: 15,
    date: "2026-10-31",
    dateKey: "timeline_date_15",
    nameKey: "timeline_name_15",
    descriptionKey: "timeline_desc_15",
    type: "secondary",
  },
  {
    id: 11,
    date: "2026-11-28",
    dateKey: "timeline_date_11",
    nameKey: "timeline_name_11",
    descriptionKey: "timeline_desc_11",
    type: "major",
    href: EGARA_JUGA_URL,
  },
  {
    id: 16,
    date: "2026-12-19",
    dateKey: "timeline_date_16",
    nameKey: "timeline_name_16",
    descriptionKey: "timeline_desc_16",
    type: "secondary",
  },
];
