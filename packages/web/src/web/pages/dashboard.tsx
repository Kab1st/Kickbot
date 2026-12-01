import {
  ArrowLeft,
  ArrowRight,
  Bot,
  CirclePlay,
  Command as CommandIcon,
  LayoutGrid,
  MessageSquare,
  Pencil,
  Plus,
  Send,
  Terminal,
  Timer,
  Trash2,
  X,
} from "lucide-react";
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { Link, useLocation, useParams } from "wouter";
import { Brand } from "../components/brand";

type Item = { id: string; name: string; message: string; active: boolean; seconds: number };
type Kind = "commands" | "timers";
type Message = { id: string; from: "bot" | "user" | "system"; text: string };
const tabs = [
  { id: "overview", title: "Ерөнхий", icon: LayoutGrid },
  { id: "commands", title: "Командууд", icon: Terminal },
  { id: "timers", title: "Таймерууд", icon: Timer },
  { id: "chat", title: "Туршилтын чат", icon: MessageSquare },
] as const;
const seed: Record<Kind, Item[]> = {
  commands: [
    {
      id: "hello",
      name: "!hello",
      message: "Сайн уу! Стримд тавтай морил.",
      active: true,
      seconds: 60,
    },
    {
      id: "rules",
      name: "!rules",
      message: "Бие биетэйгээ хүндэтгэлтэй харьцаж, спам битгий бичээрэй.",
      active: true,
      seconds: 60,
    },
    {
      id: "commands",
      name: "!commands",
      message: "Эхлэхэд: !hello, !rules",
      active: true,
      seconds: 60,
    },
  ],
  timers: [
    {
      id: "welcome",
      name: "Тавтай морил",
      message: "Стримд тавтай морил! Чатад сайн уу гэж хэлээрэй.",
      active: false,
      seconds: 120,
    },
  ],
};
function load(kind: Kind): Item[] {
  try {
    const raw = localStorage.getItem(`kabbot:v1:${kind}`);
    if (raw) {
      const list: unknown = JSON.parse(raw);
      if (Array.isArray(list)) return list;
    }
  } catch {
    /* memory-only fallback */
  }
  return seed[kind];
}
const initialChat: Message[] = [
  { id: "start", from: "system", text: "Энэ бол туршилтын чат. !hello гэж бичээд үзээрэй." },
];
const duration = (seconds: number) =>
  seconds % 60 === 0 ? `${seconds / 60} мин` : `${seconds} сек`;

function Modal({
  title,
  close,
  children,
}: {
  title: string;
  close: () => void;
  children: ReactNode;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const node = dialog.current;
    node?.showModal();
    return () => node?.close();
  }, []);
  return (
    <dialog
      ref={dialog}
      className="modal"
      aria-labelledby="modal-title"
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
    >
      <div className="modal-inner">
        <div className="modal-head">
          <h2 id="modal-title">{title}</h2>
          <button className="icon-button" type="button" aria-label="Хаах" onClick={close}>
            <X size={19} />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}

export default function Dashboard() {
  const { tab } = useParams<{ tab?: string }>();
  const [, navigate] = useLocation();
  const selected = tabs.find((t) => t.id === tab)?.id ?? "overview";
  const [commands, setCommands] = useState(() => load("commands"));
  const [timers, setTimers] = useState(() => load("timers"));
  const [messages, setMessages] = useState(initialChat);
  const [input, setInput] = useState("");
  const [editor, setEditor] = useState<{ kind: Kind; item?: Item } | null>(null);
  const [remove, setRemove] = useState<{ kind: Kind; item: Item } | null>(null);
  const [error, setError] = useState("");
  const [storageError, setStorageError] = useState(false);
  const due = useRef(new Map<string, { at: number; seconds: number }>());
  const chatList = useRef<HTMLDivElement>(null);
  useEffect(() => {
    try {
      localStorage.setItem("kabbot:v1:commands", JSON.stringify(commands));
      localStorage.setItem("kabbot:v1:timers", JSON.stringify(timers));
      setStorageError(false);
    } catch {
      setStorageError(true);
    }
  }, [commands, timers]);
  useEffect(() => {
    const schedules = due.current;
    const active = timers.filter((t) => t.active);
    const activeIds = new Set(active.map((t) => t.id));
    for (const id of schedules.keys()) if (!activeIds.has(id)) schedules.delete(id);
    for (const { id, seconds } of active)
      if (schedules.get(id)?.seconds !== seconds)
        schedules.set(id, { at: Date.now() + seconds * 1000, seconds });
    if (!active.length) return;
    const interval = window.setInterval(() => {
      const now = Date.now();
      const batch: Message[] = [];
      for (const item of active) {
        const entry = schedules.get(item.id);
        if (entry && now >= entry.at) {
          entry.at = now + item.seconds * 1000;
          batch.push({ id: crypto.randomUUID(), from: "bot", text: item.message });
        }
      }
      if (batch.length) setMessages((old) => [...old, ...batch].slice(-200));
    }, 500);
    return () => window.clearInterval(interval);
  }, [timers]);
  useEffect(() => {
    const box = chatList.current;
    if (box) box.scrollTop = box.scrollHeight;
  }, [messages, selected]);

  function send(value: string) {
    const text = value.trim();
    if (!text) return;
    const response = commands.find(
      (c) => c.active && c.name === text.toLowerCase().split(/\s+/)[0],
    );
    const batch: Message[] = [{ id: crypto.randomUUID(), from: "user", text }];
    if (response) batch.push({ id: crypto.randomUUID(), from: "bot", text: response.message });
    else if (text.startsWith("!"))
      batch.push({
        id: crypto.randomUUID(),
        from: "system",
        text: "Энэ команд олдсонгүй эсвэл идэвхгүй байна.",
      });
    setMessages((old) => [...old, ...batch].slice(-200));
    setInput("");
  }
  function openEditor(kind: Kind, item?: Item) {
    setEditor({ kind, item });
    setError("");
  }
  function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!editor) return;
    const fd = new FormData(e.currentTarget);
    const message = String(fd.get("message") ?? "").trim();
    const raw = String(fd.get("name") ?? "").trim();
    const { kind, item } = editor;
    const name = kind === "commands" ? `!${raw.replace(/^!+/, "").toLowerCase()}` : raw;
    const seconds = kind === "timers" ? Number(fd.get("seconds")) : 60;
    if (!raw || !message) {
      setError("Нэр болон мессежээ оруулна уу.");
      return;
    }
    if (kind === "commands" && !/^![\p{L}\p{N}_-]{1,32}$/u.test(name)) {
      setError("Командын нэр 1–32 тэмдэгттэй байна. Үсэг, тоо, _ болон - ашиглаарай.");
      return;
    }
    if (kind === "commands" && commands.some((c) => c.name === name && c.id !== item?.id)) {
      setError("Ийм нэртэй команд байна.");
      return;
    }
    if (kind === "timers" && (!Number.isInteger(seconds) || seconds < 5 || seconds > 3600)) {
      setError("Давтамж 5–3600 секунд байна.");
      return;
    }
    const next = {
      id: item?.id ?? crypto.randomUUID(),
      name,
      message,
      seconds,
      active: item?.active ?? true,
    };
    const update = kind === "commands" ? setCommands : setTimers;
    update((old) => (item ? old.map((i) => (i.id === item.id ? next : i)) : [...old, next]));
    setEditor(null);
  }
  function test(kind: Kind, item: Item) {
    if (kind === "commands") send(item.name);
    else
      setMessages((old) =>
        [...old, { id: crypto.randomUUID(), from: "bot" as const, text: item.message }].slice(-200),
      );
    navigate("/demo/chat");
  }
  const activeCommands = commands.filter((t) => t.active);
  const activeTimers = timers.filter((t) => t.active);
  return (
    <div className="dashboard">
      <header className="dash-header">
        <div className="dash-top">
          <Brand />
          <div className="dash-top-right">
            <span className="demo-label">
              <span className="online-dot" /> Демо горим
            </span>
            <Link to="/" className="button secondary">
              <ArrowLeft size={16} /> Нүүр хуудас
            </Link>
          </div>
        </div>
      </header>
      <div className="dash-layout">
        <aside className="sidebar">
          <p>УДИРДЛАГЫН САМБАР</p>
          <nav aria-label="Удирдлагын самбар">
            {tabs.map(({ id, title, icon: Icon }) => (
              <Link
                key={id}
                to={id === "overview" ? "/demo" : `/demo/${id}`}
                aria-current={selected === id ? "page" : undefined}
                className={selected === id ? "selected" : ""}
              >
                <Icon size={18} />
                <span>{title}</span>
              </Link>
            ))}
          </nav>
          <div className="sidebar-note">
            <Bot size={18} />
            <div>
              <b>Туршилтын орчин</b>
              <span>Kick сувагтай холбогдоогүй</span>
            </div>
          </div>
        </aside>
        <main className="dash-main">
          {storageError && (
            <output className="form-error">
              Хөтөч тохиргоо хадгалах боломжгүй байна. Цонхоо хаавал өөрчлөлт устах болно.
            </output>
          )}
          {selected === "overview" && (
            <>
              <div className="dash-title">
                <div className="section-kicker">
                  <span /> KABBOT / STUDIO
                </div>
                <h1>Удирдлагын самбар</h1>
                <p>Команд, таймераа тохируулаад туршилтын чатад шалгаарай.</p>
              </div>
              <div className="stat-grid">
                <Link to="/demo/commands" className="stat-card">
                  <span className="feature-icon">
                    <Terminal size={22} />
                  </span>
                  <ArrowRight className="stat-arrow" size={18} />
                  <strong>{activeCommands.length}</strong>
                  <span>Идэвхтэй команд</span>
                </Link>
                <Link to="/demo/timers" className="stat-card sky">
                  <span className="feature-icon">
                    <Timer size={22} />
                  </span>
                  <ArrowRight className="stat-arrow" size={18} />
                  <strong>{activeTimers.length}</strong>
                  <span>Идэвхтэй таймер</span>
                </Link>
                <Link to="/demo/chat" className="stat-card violet">
                  <span className="feature-icon">
                    <MessageSquare size={22} />
                  </span>
                  <ArrowRight className="stat-arrow" size={18} />
                  <strong>{messages.filter((m) => m.from === "bot").length}</strong>
                  <span>Демо хариу</span>
                </Link>
              </div>
              <section className="overview-box">
                <div className="feature-icon">
                  <Bot size={24} />
                </div>
                <h2>Ботоо туршаад үз</h2>
                <p>
                  Туршилтын чатад <code>!hello</code> гэж бичээд Kabbot хэрхэн хариулахыг хараарай.
                  Демо нь Kick рүү мессеж илгээхгүй.
                </p>
                <Link to="/demo/chat" className="button primary">
                  Чат нээх <ArrowRight size={17} />
                </Link>
              </section>
            </>
          )}
          {(selected === "commands" || selected === "timers") &&
            (() => {
              const isCommands = selected === "commands";
              const items = isCommands ? commands : timers;
              const update = isCommands ? setCommands : setTimers;
              return (
                <>
                  <div className="dash-title title-with-action">
                    <div>
                      <div className="section-kicker">
                        <span /> KABBOT / {isCommands ? "COMMANDS" : "TIMERS"}
                      </div>
                      <h1>{isCommands ? "Чат командууд" : "Автомат мессеж"}</h1>
                      <p>
                        {isCommands
                          ? "Чатад бичсэн командад өгөх хариуг тохируул."
                          : "Самбар нээлттэй үед таймер демо чатад мессеж илгээнэ."}
                      </p>
                    </div>
                    <button onClick={() => openEditor(selected)} className="button primary">
                      <Plus size={18} />
                      {isCommands ? "Команд нэмэх" : "Таймер нэмэх"}
                    </button>
                  </div>
                  <div className="items-panel">
                    <div className="items-heading">
                      <b>{isCommands ? "Таны командууд" : "Таны таймерууд"}</b>
                      <span>{items.length} нийт</span>
                    </div>
                    {items.length === 0 ? (
                      <p className="empty-state">Одоогоор тохиргоо байхгүй.</p>
                    ) : (
                      items.map((item) => (
                        <div className="item-row" key={item.id}>
                          <span className="feature-icon">
                            {isCommands ? <Terminal size={19} /> : <Timer size={19} />}
                          </span>
                          <div className="item-text">
                            <b className={isCommands ? "mono" : ""}>{item.name}</b>
                            <span>
                              {item.message}
                              {!isCommands && <small> · {duration(item.seconds)} тутам</small>}
                            </span>
                          </div>
                          <div className="item-actions">
                            <button
                              type="button"
                              className="toggle"
                              role="switch"
                              aria-label={`${item.name} идэвхтэй`}
                              aria-checked={item.active}
                              onClick={() =>
                                update((old) =>
                                  old.map((i) =>
                                    i.id === item.id ? { ...i, active: !i.active } : i,
                                  ),
                                )
                              }
                            >
                              <span />
                            </button>
                            <button
                              className="icon-button"
                              aria-label={`${item.name} турших`}
                              title="Турших"
                              onClick={() => test(selected, item)}
                            >
                              <CirclePlay size={18} />
                            </button>
                            <button
                              className="icon-button"
                              aria-label={`${item.name} засах`}
                              title="Засах"
                              onClick={() => openEditor(selected, item)}
                            >
                              <Pencil size={17} />
                            </button>
                            <button
                              className="icon-button danger-icon"
                              aria-label={`${item.name} устгах`}
                              title="Устгах"
                              onClick={() => setRemove({ kind: selected, item })}
                            >
                              <Trash2 size={17} />
                            </button>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </>
              );
            })()}
          {selected === "chat" && (
            <>
              <div className="dash-title">
                <div className="section-kicker">
                  <span /> KABBOT / CHAT LAB
                </div>
                <h1>Туршилтын чат</h1>
                <p>Энд илгээсэн мессеж Kick чатад харагдахгүй.</p>
              </div>
              <section className="chat-panel" aria-label="Туршилтын чат">
                <div className="chat-heading">
                  <span>
                    <MessageSquare size={18} /> Демо чат
                  </span>
                  <button
                    className="button secondary clear-button"
                    onClick={() => setMessages(initialChat)}
                  >
                    Чат цэвэрлэх
                  </button>
                </div>
                <div className="chat-log" role="log" aria-label="Чатын мессежүүд" ref={chatList}>
                  {messages.map((m) => (
                    <div key={m.id} className={`chat-line ${m.from}`}>
                      {m.from === "bot" ? (
                        <span className="chat-icon">
                          <Bot size={17} />
                        </span>
                      ) : m.from === "user" ? (
                        <span className="chat-icon">
                          <MessageSquare size={15} />
                        </span>
                      ) : null}
                      <div>
                        {m.from !== "system" && <b>{m.from === "bot" ? "Kabbot" : "Та"}</b>}
                        <p>{m.text}</p>
                      </div>
                    </div>
                  ))}
                </div>
                <div className="chat-compose">
                  {activeCommands.length > 0 && (
                    <div className="quick-actions">
                      <CommandIcon size={15} />
                      {activeCommands.slice(0, 8).map((c) => (
                        <button key={c.id} onClick={() => send(c.name)}>
                          {c.name}
                        </button>
                      ))}
                    </div>
                  )}
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      send(input);
                    }}
                  >
                    <input
                      aria-label="Мессеж"
                      placeholder="Мессеж эсвэл !команд бичнэ үү"
                      maxLength={400}
                      value={input}
                      onChange={(e) => setInput(e.target.value)}
                    />
                    <button className="button primary" type="submit" disabled={!input.trim()}>
                      <Send size={17} /> Илгээх
                    </button>
                  </form>
                </div>
              </section>
            </>
          )}
        </main>
      </div>
      {editor && (
        <Modal
          title={
            editor.item
              ? "Тохиргоо засах"
              : editor.kind === "commands"
                ? "Шинэ команд"
                : "Шинэ таймер"
          }
          close={() => setEditor(null)}
        >
          <form className="edit-form" onSubmit={save}>
            <label>
              {editor.kind === "commands" ? "Командын нэр" : "Таймерын нэр"}
              <input
                aria-label={editor.kind === "commands" ? "Командын нэр" : "Таймерын нэр"}
                name="name"
                required
                maxLength={editor.kind === "commands" ? 33 : 60}
                placeholder={editor.kind === "commands" ? "!hello" : "Сувгийн дүрэм"}
                defaultValue={editor.item?.name}
              />
            </label>
            <label>
              {editor.kind === "commands" ? "Ботын хариу" : "Илгээх мессеж"}
              <textarea
                aria-label={editor.kind === "commands" ? "Ботын хариу" : "Илгээх мессеж"}
                name="message"
                required
                maxLength={400}
                placeholder="Чатад харагдах мессеж"
                defaultValue={editor.item?.message}
              />
            </label>
            {editor.kind === "timers" && (
              <label>
                Давтамж (секунд)
                <input
                  aria-label="Давтамж (секунд)"
                  name="seconds"
                  type="number"
                  required
                  min={5}
                  max={3600}
                  defaultValue={editor.item?.seconds ?? 60}
                />
              </label>
            )}
            {error && (
              <p className="form-error" role="alert">
                {error}
              </p>
            )}
            <div className="modal-actions">
              <button type="button" className="button secondary" onClick={() => setEditor(null)}>
                Болих
              </button>
              <button type="submit" className="button primary">
                Хадгалах
              </button>
            </div>
          </form>
        </Modal>
      )}
      {remove && (
        <Modal title="Устгах уу?" close={() => setRemove(null)}>
          <p className="modal-description">«{remove.item.name}» тохиргоог устгах гэж байна.</p>
          <div className="modal-actions">
            <button type="button" className="button secondary" onClick={() => setRemove(null)}>
              Болих
            </button>
            <button
              className="button danger"
              onClick={() => {
                const update = remove.kind === "commands" ? setCommands : setTimers;
                update((old) => old.filter((i) => i.id !== remove.item.id));
                setRemove(null);
              }}
            >
              Устгах
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}
