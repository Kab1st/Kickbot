export const draftKey = "kabbot-widget-drafts-v1";

import {
  Bell,
  Swords,
  PanelsTopLeft,
  MessageCircle,
  Hash,
  Target,
  LayoutGrid,
  Users,
  Database,
  Wrench,
  CircleHelp,
} from "lucide-react";

export const widgets = [
  {
    id: "alert",
    name: "Alert",
    icon: Bell,
    number: "01",
    group: "STREAM EVENTS",
    intro: "Шинэ follow, subscription ирэхэд дэлгэц дээр мэдэгдэл гаргана.",
    title: "Шинэ дагагч!",
    text: "Манай стримд тавтай морил.",
    value: 5,
    color: "#bb9aff",
  },
  {
    id: "battle",
    name: "Battle",
    icon: Swords,
    number: "02",
    group: "CHAT INTERACTION",
    intro: "Хоёр багийн санал, онооны харьцааг шууд харуулна.",
    title: "CHAT BATTLE",
    text: "Ногоон баг\nНил ягаан баг",
    value: 40,
    color: "#b5fb4d",
  },
  {
    id: "carousel",
    name: "Carousel",
    icon: PanelsTopLeft,
    number: "03",
    group: "STREAM MEDIA",
    intro: "Зарлал, холбоос, зургаа ээлжлэн харуулна.",
    title: "СТРИМИЙН ЗАРЛАЛ",
    text: "Стримд тавтай морил!\nБаасан гарагт уулзъя!\nDiscord-д нэгдээрэй.",
    value: 4,
    color: "#ffbf78",
  },
  {
    id: "chat",
    name: "Chat",
    icon: MessageCircle,
    number: "04",
    group: "STREAM CHAT",
    intro: "Kick чатын мессежийг стримийн дэлгэц дээр байрлуулна.",
    title: "LIVE CHAT",
    text: "Сайн уу, чат!",
    value: 4,
    color: "#83d9fa",
  },
  {
    id: "counter",
    name: "Counter",
    icon: Hash,
    number: "05",
    group: "STREAM TOOLS",
    intro: "Ялалт, оролдлого, эсвэл хүссэн зүйлээ тоолно.",
    title: "ЯЛАЛТ",
    text: "Энэ стримийн тоолуур",
    value: 7,
    color: "#b5fb4d",
  },
  {
    id: "goal",
    name: "Goal",
    icon: Target,
    number: "06",
    group: "MILESTONES",
    intro: "Зорилгын явцыг дэлгэц дээр харуулна.",
    title: "ДАГАГЧИЙН ЗОРИЛГО",
    text: "Дараагийн зорилго",
    value: 100,
    color: "#ff96cb",
  },
] as const;
export type WidgetId = (typeof widgets)[number]["id"];
export type WidgetDraft = {
  title: string;
  text: string;
  value: number;
  color: string;
  position: "center" | "top" | "bottom";
};
export const getDefaults = (widget: (typeof widgets)[number]): WidgetDraft => ({
  title: widget.title,
  text: widget.text,
  value: widget.value,
  color: widget.color,
  position: "center",
});
export const navigation = [
  {
    id: "studio",
    name: "Studio",
    icon: LayoutGrid,
    items: [
      { name: "Dashboard", path: "/studio" },
      { name: "Profile" },
      { name: "Collaborators" },
      { name: "Bot Identity", path: "/studio#bot-identity" },
      { name: "Commands", path: "/studio#commands" },
      { name: "Messages", path: "/studio#timers" },
      { name: "Premium" },
    ],
  },
  {
    id: "community",
    name: "Community",
    icon: Users,
    items: [
      { name: "Moderation" },
      { name: "Song Requests" },
      { name: "Points System" },
      { name: "Giveaway", path: "/studio#giveaway" },
      { name: "Shop" },
    ],
  },
  { id: "widgets", name: "Widgets", icon: PanelsTopLeft, items: [] },
  {
    id: "data",
    name: "Data",
    icon: Database,
    items: [{ name: "Variables" }, { name: "Stats" }, { name: "Audit Log" }, { name: "Logs" }],
  },
  {
    id: "tools",
    name: "Tools",
    icon: Wrench,
    items: [
      { name: "Panel Generator" },
      { name: "Emote Generator" },
      { name: "VOD Downloader" },
      { name: "Chat Downloader" },
      { name: "Multi-Stream" },
      { name: "User Lookup" },
    ],
  },
  {
    id: "help",
    name: "Help",
    icon: CircleHelp,
    items: [{ name: "Discord" }, { name: "Documentation" }],
  },
] as const;
export type ToolGroup = (typeof navigation)[number]["id"];
export const colors = ["#bb9aff", "#b5fb4d", "#83d9fa", "#ffbf78", "#ff96cb"];
