import {
  Activity,
  AppWindow,
  Bot,
  Clapperboard,
  ClipboardList,
  Download,
  Gamepad2,
  Gift,
  LayoutDashboard,
  Logs,
  MessageSquare,
  Music2,
  Search,
  Shield,
  ShoppingBag,
  Smile,
  Sparkles,
  Terminal,
  Trophy,
  UserRound,
  UsersRound,
  Variable,
  type LucideIcon,
} from "lucide-react";
import { Link } from "wouter";

type Tool = {
  id: string;
  name: string;
  icon: LucideIcon;
  detail: string;
  status?: "planned" | "preview";
};
const groups: { title: string; tools: Tool[] }[] = [
  {
    title: "WORKSPACE",
    tools: [
      {
        id: "overview",
        name: "Dashboard",
        icon: LayoutDashboard,
        detail: "Сувгийн холболт, статус болон гол тохиргоонууд.",
      },
      {
        id: "profile",
        name: "Profile",
        icon: UserRound,
        detail: "Өөрийн Kick бүртгэл болон сувгийн холболт.",
      },
      {
        id: "collaborators",
        name: "Collaborators",
        icon: UsersRound,
        status: "planned",
        detail: "Сувгаа хамтран удирдах хүмүүс болон эрхийн тохиргоо.",
      },
    ],
  },
  {
    title: "COMMANDS & MESSAGES",
    tools: [
      {
        id: "identity",
        name: "Bot Identity",
        icon: Bot,
        detail: "Kick чатад мессеж бичих тусдаа ботын бүртгэлээ холбоно.",
      },
      {
        id: "commands",
        name: "Commands",
        icon: Terminal,
        detail: "Kick чатны команд, автомат хариултуудаа удирд.",
      },
      {
        id: "messages",
        name: "Messages",
        icon: MessageSquare,
        detail: "Давтамжтай автомат мессежээ тохируул.",
      },
    ],
  },
  {
    title: "USER INTERACTION",
    tools: [
      {
        id: "moderation",
        name: "Moderation",
        icon: Shield,
        status: "planned",
        detail: "Чатны дүрэм, шүүлтүүр болон moderation тохиргоо.",
      },
      {
        id: "song-requests",
        name: "Song Requests",
        icon: Music2,
        detail: "Үзэгчдийн дууны хүсэлт, дарааллыг удирдах хэсэг.",
      },
      {
        id: "point-settings",
        name: "Points System",
        icon: Sparkles,
        status: "planned",
        detail: "Үзэгчийн оноо хэрхэн цуглах, зарцуулах дүрэм.",
      },
      {
        id: "giveaway",
        name: "Giveaway",
        icon: Gift,
        detail: "Оролцогч бүртгэж, ялагчаа Studio дотроос сугал.",
      },
      {
        id: "shop",
        name: "Shop",
        icon: ShoppingBag,
        status: "planned",
        detail: "Үзэгчийн оноогоор авах урамшууллын дэлгүүр.",
      },
    ],
  },
  {
    title: "DATA MANAGEMENT",
    tools: [
      {
        id: "variables",
        name: "Variables",
        icon: Variable,
        status: "planned",
        detail: "Команд, мессежид давтан ашиглах утгууд.",
      },
      {
        id: "stats",
        name: "Stats · Viewer Ranking",
        icon: Trophy,
        detail: "Чатны идэвхийн оноо, үзэгчдийн чансаа.",
      },
      {
        id: "audit-log",
        name: "Audit Log",
        icon: ClipboardList,
        status: "planned",
        detail: "Studio тохиргоонд хэн, хэзээ өөрчлөлт хийснийг харах хэсэг.",
      },
      {
        id: "logs",
        name: "Logs",
        icon: Logs,
        status: "planned",
        detail: "Ботын үйлдэл, холболтын алдааны түүх.",
      },
    ],
  },
  {
    title: "WIDGETS & GRAPHICS",
    tools: [
      {
        id: "widgets",
        name: "Saved Widgets",
        icon: AppWindow,
        status: "preview",
        detail: "Энэ хөтөч дээр хадгалсан draft-ууд болон Widget Lab.",
      },
      {
        id: "panels",
        name: "Panel Generator",
        icon: Clapperboard,
        status: "planned",
        detail: "Kick сувгийн тайлбар хэсгийн график панель бэлтгэх.",
      },
      {
        id: "emotes",
        name: "Emote Generator",
        icon: Smile,
        status: "planned",
        detail: "Чатны emote бэлтгэх хэсэг.",
      },
    ],
  },
  {
    title: "TOOLS",
    tools: [
      {
        id: "vod-downloader",
        name: "VOD Downloader",
        icon: Download,
        status: "planned",
        detail: "Өөрийн бичлэгийн экспортын хэрэгсэл.",
      },
      {
        id: "user-lookup",
        name: "User Lookup",
        icon: Search,
        detail: "Kick нэр эсвэл линкээр сувгийн нээлттэй профайлыг хай.",
      },
    ],
  },
];
export const studioTools = groups.flatMap(({ tools }) => tools);
export const studioPath = (id: string) => (id === "overview" ? "/studio" : `/studio/${id}`);
export function StudioDirectory({
  selected,
  onChoose,
}: {
  selected: string;
  onChoose: () => void;
}) {
  return (
    <aside className="kb-studio-nav">
      <div className="kb-studio-nav-title">
        <Gamepad2 size={19} />
        <div>
          <b>Creator Studio</b>
          <small>KABBOT WORKSPACE</small>
        </div>
      </div>
      <a href="#kb-studio-content" className="kb-studio-skip">
        Агуулга руу
      </a>
      <nav aria-label="Creator Studio цэс">
        {groups.map(({ title, tools }) => (
          <section className="kb-studio-group" key={title}>
            <h2>{title}</h2>
            {tools.map(({ id, name, icon: Icon, status }) => (
              <Link
                href={studioPath(id)}
                key={id}
                aria-current={selected === id ? "page" : undefined}
                onClick={onChoose}
              >
                <Icon size={16} />
                <span>{name}</span>
                {status && (
                  <small className={status === "preview" ? "is-preview" : ""}>
                    {status === "preview" ? "Preview" : "Хийгдээгүй"}
                  </small>
                )}
              </Link>
            ))}
          </section>
        ))}
      </nav>
      <div className="kb-studio-nav-foot">
        <Activity size={14} /> KICK CREATOR WORKSPACE
      </div>
    </aside>
  );
}
