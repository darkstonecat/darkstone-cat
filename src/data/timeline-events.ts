export type TimelineEventType = "major" | "secondary";

export interface TimelineEvent {
  id: number;
  date: string;
  dateKey: string;
  nameKey: string;
  descriptionKey: string;
  type: TimelineEventType;
  /** The event poster (no photos of people), under `public/images/timeline/`. */
  image: string;
  /** The poster's own size in px: the card shows it whole, scaled down to a maximum box. */
  imageSize: { width: number; height: number };
  /**
   * Opened in a new tab: the Instagram post about the event, plus its own website if it has one,
   * plus a press article about it if there is one.
   */
  links: { instagram: string; web?: string; press?: string };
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
    image: "/images/timeline/2024-09-14-inauguracio.webp",
    imageSize: { width: 452, height: 640 },
    links: { instagram: "https://www.instagram.com/reel/C_6ATLZNIpe/" },
  },
  {
    id: 2,
    date: "2024-11-30",
    dateKey: "timeline_date_2",
    nameKey: "timeline_name_2",
    descriptionKey: "timeline_desc_2",
    type: "major",
    image: "/images/timeline/2024-11-30-egara-juga-2024.webp",
    imageSize: { width: 627, height: 627 },
    links: { instagram: "https://www.instagram.com/p/DDHPxd5t86K/", web: EGARA_JUGA_URL },
  },
  {
    id: 3,
    date: "2025-04-05",
    dateKey: "timeline_date_3",
    nameKey: "timeline_name_3",
    descriptionKey: "timeline_desc_3",
    type: "secondary",
    image: "/images/timeline/2025-04-05-sant-jordi.webp",
    imageSize: { width: 512, height: 512 },
    links: { instagram: "https://www.instagram.com/p/DIImcMINTri/" },
  },
  {
    id: 4,
    date: "2025-05-24",
    dateKey: "timeline_date_4",
    nameKey: "timeline_name_4",
    descriptionKey: "timeline_desc_4",
    type: "secondary",
    image: "/images/timeline/2025-05-24-jornada-japonesa.webp",
    imageSize: { width: 512, height: 640 },
    links: { instagram: "https://www.instagram.com/reel/DKKZEELsErE/" },
  },
  {
    id: 5,
    date: "2025-09-13",
    dateKey: "timeline_date_5",
    nameKey: "timeline_name_5",
    descriptionKey: "timeline_desc_5",
    type: "major",
    image: "/images/timeline/2025-09-13-primer-aniversari.webp",
    imageSize: { width: 429, height: 607 },
    links: { instagram: "https://www.instagram.com/reel/DOq6VxFitNR/" },
  },
  {
    id: 6,
    date: "2025-10-04",
    dateKey: "timeline_date_6",
    nameKey: "timeline_name_6",
    descriptionKey: "timeline_desc_6",
    type: "secondary",
    image: "/images/timeline/2025-10-04-jornada-japonesa.webp",
    imageSize: { width: 360, height: 640 },
    links: { instagram: "https://www.instagram.com/reel/DPwXZ-FijU2/" },
  },
  {
    id: 8,
    date: "2025-11-29",
    dateKey: "timeline_date_8",
    nameKey: "timeline_name_8",
    descriptionKey: "timeline_desc_8",
    type: "major",
    image: "/images/timeline/2025-11-29-egara-juga-2025.webp",
    imageSize: { width: 512, height: 640 },
    links: { instagram: "https://www.instagram.com/reel/DR5Gk22CDL6/", web: EGARA_JUGA_URL },
  },
  {
    id: 9,
    date: "2025-12-20",
    dateKey: "timeline_date_9",
    nameKey: "timeline_name_9",
    descriptionKey: "timeline_desc_9",
    type: "secondary",
    image: "/images/timeline/2025-12-20-ugly-sweater-party.webp",
    imageSize: { width: 454, height: 640 },
    links: { instagram: "https://www.instagram.com/p/DSmOtYFCgOa/" },
  },
  {
    id: 10,
    date: "2026-02-28",
    dateKey: "timeline_date_10",
    nameKey: "timeline_name_10",
    descriptionKey: "timeline_desc_10",
    type: "major",
    image: "/images/timeline/2026-02-28-cronomaster.webp",
    imageSize: { width: 640, height: 640 },
    links: { instagram: "https://www.instagram.com/reel/DVWOHCtDCb3/" },
  },
  {
    id: 12,
    date: "2026-04-24",
    dateKey: "timeline_date_12",
    nameKey: "timeline_name_12",
    descriptionKey: "timeline_desc_12",
    type: "major",
    image: "/images/timeline/2026-04-24-darkstonades.webp",
    imageSize: { width: 452, height: 640 },
    links: { instagram: "https://www.instagram.com/reel/DX9vZqFoudZ/" },
  },
  {
    id: 13,
    date: "2026-05-09",
    dateKey: "timeline_date_13",
    nameKey: "timeline_name_13",
    descriptionKey: "timeline_desc_13",
    type: "secondary",
    image: "/images/timeline/2026-05-09-jocs-de-taula-modernistes.webp",
    imageSize: { width: 640, height: 474 },
    links: { instagram: "https://www.instagram.com/reel/DYP5iImKZg8/" },
  },
  {
    id: 14,
    date: "2026-09-12",
    dateKey: "timeline_date_14",
    nameKey: "timeline_name_14",
    descriptionKey: "timeline_desc_14",
    type: "major",
    image: "/images/timeline/2026-09-12-segon-aniversari.webp",
    imageSize: { width: 452, height: 640 },
    links: { instagram: "https://www.instagram.com/reel/DdR273lqjv-/" },
  },
  {
    id: 15,
    date: "2026-10-31",
    dateKey: "timeline_date_15",
    nameKey: "timeline_name_15",
    descriptionKey: "timeline_desc_15",
    type: "secondary",
    image: "/images/timeline/2026-10-31-castaween.webp",
    imageSize: { width: 360, height: 640 },
    links: { instagram: "https://www.instagram.com/reel/DfWjFhMqdNf/" },
  },
  {
    id: 11,
    date: "2026-11-28",
    dateKey: "timeline_date_11",
    nameKey: "timeline_name_11",
    descriptionKey: "timeline_desc_11",
    type: "major",
    image: "/images/timeline/2026-11-28-egara-juga-2026.webp",
    imageSize: { width: 452, height: 640 },
    links: { instagram: "https://www.instagram.com/reel/DgYDJKjofZY/", web: EGARA_JUGA_URL },
  },
  {
    id: 16,
    date: "2026-12-19",
    dateKey: "timeline_date_16",
    nameKey: "timeline_name_16",
    descriptionKey: "timeline_desc_16",
    type: "secondary",
    image: "/images/timeline/2026-12-19-ugly-sweater-party.webp",
    imageSize: { width: 454, height: 640 },
    links: {
      instagram: "https://www.instagram.com/p/Dgwe3wLoGx6/",
      press: "https://canalterrassa.cat/lletjos-i-nadalencs-els-jerseis-amb-festa-propia-a-terrassa/",
    },
  },
];
