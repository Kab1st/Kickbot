import {
  ArrowRight,
  Bot,
  CirclePlay,
  Gift,
  LogIn,
  MessageSquare,
  Sparkles,
  Terminal,
  Timer,
  Wand2,
} from "lucide-react";
import type { DashboardContent } from "../../api/content-schema";
import { useState, type Dispatch, type SetStateAction } from "react";
import { Link } from "wouter";
import "./overview.css";

type Item = { id: string; name: string; message: string; active: boolean; seconds: number };
type Message = { id: string; from: "bot" | "user" | "system"; text: string };

type Props = {
  welcome: DashboardContent;
  commands: Item[];
  timers: Item[];
  messages: Message[];
  setTimers: Dispatch<SetStateAction<Item[]>>;
  botReplies: number;
};

const steps = [
  {
    title: "Kick-ээр нэвтрэх",
    text: "Studio-д Kick аккаунтаараа нэвтэрнэ. Ингэснээр таны сувгийн мэдээлэл холбогдоно.",
    to: "/studio",
    cta: "Studio нээх",
  },
  {
    title: "Сувгаа холбох",
    text: "Kick сувгаа холбоод Kabbot-ийг чатад хариу бичих эрхтэй болгоно.",
    to: "/studio",
    cta: "Холбох",
  },
  {
    title: "Команд, таймераа асаах",
    text: "!hello гэх мэт командууд, таймер, дуудлагын жагсаалтаа идэвхжүүлээд стриммээ эхлүүл.",
    to: "/demo/commands",
    cta: "Командууд",
  },
];

const changes = [
  {
    kind: "Шинэ",
    icon: Terminal,
    title: "Дуудлагын жагсаалт",
    text: "!sr командаар үзэгчид YouTube линк илгээж, Studio дээрээс дарааллыг удирдана.",
  },
  {
    kind: "Шинэ",
    icon: Gift,
    title: "Giveaway",
    text: "!join гэж бичсэн үзэгчдээс нэг хүнийг сонгож, хожигчийг дэлгэцэнд харуулна.",
  },
  {
    kind: "Сайжруулалт",
    icon: CirclePlay,
    title: "Командыг шууд туршаарай",
    text: "Командын жагсаалтаас товчоор туршилтын чатад шууд илгээж хариуг харна.",
  },
  {
    kind: "Сайжруулалт",
    icon: Wand2,
    title: "Виджет лаб",
    text: "Overlay виджетүүдийг урьдчилан харах бета хэсэг нэмэгдлээ. Kick рүү илгээхгүй.",
  },
];

export function Overview({ welcome, commands, timers, messages, setTimers, botReplies }: Props) {
  const activeCommands = commands.filter((c) => c.active);
  const activeTimers = timers.filter((t) => t.active);
  const sample = activeCommands[0] ?? commands[0];
  const events = messages
    .filter((m) => m.from !== "system")
    .slice(-5)
    .reverse();
  const timer = activeTimers[0] ?? timers[0];

  return (
    <div className="ov">
      <header className="ov-welcome">
        <span className="ov-logo" aria-hidden="true">
          <Sparkles size={18} />
        </span>
        <div>
          <p className="ov-eyebrow">{welcome.eyebrow}</p>
          <h1>{welcome.title}</h1>
          <p>{welcome.description}</p>
        </div>
      </header>

      <section className="ov-hero" aria-labelledby="ov-hero-title">
        <div className="ov-hero-copy">
          <p className="ov-eyebrow lime">БОТ ТОХИРГОО</p>
          <h2 id="ov-hero-title">Kabbot-оо стриммээ шиг болгоорой.</h2>
          <p>
            Өөрийн командууд, таймерууд, хариултууд нь ботыг таны сувгийнхаа хэсэг мэт харагдуулна.
            Эхлэхэд хамгийн хурдан арга бол команд засах.
          </p>
          <Link to="/demo/commands" className="ov-cta">
            <Terminal size={17} /> Командаа засах
          </Link>
        </div>

        <div className="ov-hero-side">
          <div className="ov-counts">
            <Link to="/demo/commands" className="ov-count">
              <Terminal size={16} />
              <strong>{activeCommands.length}</strong>
              <span>Идэвхтэй команд</span>
            </Link>
            <Link to="/demo/timers" className="ov-count">
              <Timer size={16} />
              <strong>{activeTimers.length}</strong>
              <span>Идэвхтэй таймер</span>
            </Link>
            <Link to="/demo/chat" className="ov-count">
              <MessageSquare size={16} />
              <strong>{botReplies}</strong>
              <span>Демо хариу</span>
            </Link>
          </div>

          <div className="ov-preview" aria-label="Чатын урьдчилан харах">
            {sample ? (
              <>
                <p className="ov-line">
                  <span className="ov-chip">Үзэгч</span>
                  <b>{sample.name}</b>
                </p>
                <p className="ov-line bot">
                  <span className="ov-bot-badge">
                    <Bot size={13} /> Kabbot
                  </span>
                  <span>{sample.message}</span>
                </p>
              </>
            ) : (
              <p className="ov-empty-line">Команд алга. Командын хэсгээс нэмнэ үү.</p>
            )}
          </div>
        </div>
      </section>

      <section className="ov-block ov-start" aria-labelledby="ov-start-title">
        <div className="ov-block-head">
          <div>
            <p className="ov-eyebrow lime">ЭХЛЭХ</p>
            <h2 id="ov-start-title">Стриммээ 3 алхамд асаа</h2>
          </div>
        </div>
        <ol className="ov-steps">
          {steps.map(({ title, text, to, cta }, i) => (
            <li key={title} className="ov-step">
              <span className="ov-step-num" aria-hidden="true">
                {i === 0 ? <LogIn size={15} /> : i + 1}
              </span>
              <div>
                <h3>{title}</h3>
                <p>{text}</p>
                <Link to={to} className="ov-link">
                  {cta} <ArrowRight size={15} />
                </Link>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section className="ov-block" aria-labelledby="ov-changes-title">
        <div className="ov-block-head">
          <div>
            <p className="ov-eyebrow">ШИНЭ ЗҮЙЛ</p>
            <h2 id="ov-changes-title">Юу өөрчлөгдсөн бэ</h2>
          </div>
        </div>
        <div className="ov-changes">
          {changes.map(({ kind, icon: Icon, title, text }) => (
            <article key={title} className="ov-change">
              <span className="ov-change-icon">
                <Icon size={17} />
              </span>
              <b className={kind === "Шинэ" ? "tag new" : "tag"}>{kind}</b>
              <h3>{title}</h3>
              <p>{text}</p>
            </article>
          ))}
        </div>
      </section>

      <div className="ov-grid">
        <section className="ov-block" aria-labelledby="ov-timer-title">
          <div className="ov-block-head">
            <div>
              <p className="ov-eyebrow">ТАЙМЕРЫН МЕССЕЖ</p>
              <h2 id="ov-timer-title">Шууд засах</h2>
            </div>
            <span className={`ov-status ${activeTimers.length ? "on" : ""}`}>
              {activeTimers.length ? "Идэвхтэй" : "Идэвхгүй"}
            </span>
          </div>
          {timer ? (
            <TimerEditor key={timer.id} timer={timer} setTimers={setTimers} />
          ) : (
            <p className="ov-empty">
              Таймер алга. <Link to="/demo/timers">Таймер нэмэх</Link>
            </p>
          )}
        </section>

        <section className="ov-block" aria-labelledby="ov-events-title">
          <div className="ov-block-head">
            <div>
              <p className="ov-eyebrow">СҮҮЛИЙН ҮЙЛ ЯВДАЛ</p>
              <h2 id="ov-events-title">Туршилтын чат</h2>
            </div>
            <Link to="/demo/chat" className="ov-link">
              Нээх <ArrowRight size={15} />
            </Link>
          </div>
          {events.length ? (
            <ul className="ov-events">
              {events.map((m) => (
                <li key={m.id}>
                  <span className="ov-event-icon">
                    {m.from === "bot" ? <Bot size={15} /> : <MessageSquare size={14} />}
                  </span>
                  <div>
                    <b>{m.from === "bot" ? "Kabbot" : "Та"}</b>
                    <span>{m.text}</span>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="ov-empty">
              Үйл явдал алга. Туршилтын чатад <code>!hello</code> гэж бичээд үзээрэй.
            </p>
          )}
        </section>
      </div>

      <section className="ov-kick" aria-labelledby="ov-kick-title">
        <span className="ov-kick-icon" aria-hidden="true">
          <Bot size={22} />
        </span>
        <div>
          <p className="ov-eyebrow lime">KICK СУВАГ</p>
          <h2 id="ov-kick-title">Сувгаа холбоод жинхэнэ чатад ажиллуулах</h2>
          <p>
            Энэ самбар браузерт хадгалагдсан демо юм. Studio-д Kick-ээр нэвтэрч сувгаа холбоход
            команд, таймер жинхэнэ чатад ажиллана.
          </p>
        </div>
        <Link to="/studio" className="ov-cta">
          Studio нээх <ArrowRight size={17} />
        </Link>
      </section>
    </div>
  );
}

function TimerEditor({
  timer,
  setTimers,
}: {
  timer: Item;
  setTimers: Dispatch<SetStateAction<Item[]>>;
}) {
  const [draft, setDraft] = useState(timer.message);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  const text = draft.trim();
  const changed = text !== timer.message;

  function save() {
    if (!text) {
      setError("Мессежээ оруулна уу.");
      return;
    }
    setError("");
    setTimers((old) => old.map((t) => (t.id === timer.id ? { ...t, message: text } : t)));
    setSaved(true);
    window.setTimeout(() => setSaved(false), 1600);
  }

  return (
    <div className="ov-timer">
      <label>
        <span>{timer.name}</span>
        <textarea
          aria-label="Таймерын мессеж"
          value={draft}
          maxLength={400}
          onChange={(e) => {
            setDraft(e.target.value);
            setSaved(false);
          }}
        />
      </label>
      <div className="ov-preview small" aria-label="Урьдчилан харах">
        <span className="ov-bot-badge">
          <Bot size={13} /> Kabbot
        </span>
        <span>{text || "…"}</span>
      </div>
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
      <div className="ov-timer-foot">
        <small>
          {timer.seconds % 60 === 0 ? `${timer.seconds / 60} мин` : `${timer.seconds} сек`} тутам
        </small>
        <button className="ov-cta" type="button" onClick={save} disabled={!changed}>
          {saved ? "Хадгаллаа" : "Хадгалах"}
        </button>
      </div>
    </div>
  );
}
