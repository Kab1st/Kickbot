// Shared (api + web) editable site copy. Pure data, no DB or server imports.
export type LandingContent = { eyebrow: string; title: string; subtitle: string };
export type DashboardContent = { eyebrow: string; title: string; description: string };
export type SiteContent = { landing: LandingContent; dashboard: DashboardContent };

export const defaultContent: SiteContent = {
  landing: {
    eyebrow: "KICK CREATOR & VIEWER HUB",
    title: "Kick-ийн хоёр тал.\nНэг Kabbot.",
    subtitle: "Сувгаа удирдах уу, дуртай стримерээ олох уу? Өөрт тохирох хэсгээ сонго.",
  },
  dashboard: {
    eyebrow: "ТАВТАЙ МОРИЛ",
    title: "Kabbot самбар",
    description: "Ботын харагдац, командууд, таймер, сүүлийн үйл явдлыг нэг дороос.",
  },
};

export const contentLimits = { eyebrow: 40, title: 120, subtitle: 300, description: 300 } as const;

/** Merges stored JSON over defaults so missing or partial rows still render. */
export function mergeContent(raw: unknown): SiteContent {
  const input = (raw && typeof raw === "object" ? raw : {}) as Partial<SiteContent>;
  return {
    landing: { ...defaultContent.landing, ...pick(input.landing) },
    dashboard: { ...defaultContent.dashboard, ...pick(input.dashboard) },
  };
}

function pick(value: unknown): Record<string, string> {
  if (!value || typeof value !== "object") return {};
  const out: Record<string, string> = {};
  for (const [key, text] of Object.entries(value)) {
    if (typeof text === "string") out[key] = text;
  }
  return out;
}
