import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Bell,
  ChevronDown,
  ChevronRight,
  CircleHelp,
  Clapperboard,
  FlaskConical,
  Menu,
  Monitor,
  Pin,
  Play,
  Plus,
  RotateCcw,
  Save,
  SlidersHorizontal,
  Smartphone,
  X,
} from "lucide-react";
import { useEffect, useState, type CSSProperties } from "react";
import { Link, useParams } from "wouter";
import { Brand } from "../components/brand";
import {
  colors,
  draftKey,
  getDefaults,
  navigation,
  widgets,
  type ToolGroup,
  type WidgetDraft,
  type WidgetId,
} from "../components/widget-catalog";
import { WidgetStage } from "../components/widget-stage";
import "./widgets.css";

const pinKey = "kabbot-widget-pins-v1";
function readLocal<T>(key: string, fallback: T): T {
  try {
    return JSON.parse(localStorage.getItem(key) ?? "null") ?? fallback;
  } catch {
    return fallback;
  }
}
const lookup = (id?: string) => widgets.find((item) => item.id === id) ?? widgets[0];
const formatWidget = (id: WidgetId) => `/widgets/${id}`;
const examples = ["FOLLOW EVENT", "SUBSCRIPTION", "GIFT SUB"];
const testLabel: Record<WidgetId, string> = {
  alert: "Test event",
  battle: "Санал нэмэх",
  carousel: "Дараагийн слайд",
  chat: "Жишээ мессеж",
  counter: "+1 нэмэх",
  goal: "+5 ахиулах",
};
const valueLabel: Record<WidgetId, string> = {
  alert: "Харагдах хугацаа (сек)",
  battle: "А багийн эхлэх оноо",
  carousel: "Авто сэлгэх хугацаа (сек)",
  chat: "Харагдах мөрийн тоо",
  counter: "Тоолуурын утга",
  goal: "Зорилтот тоо",
};
const bounds: Record<WidgetId, [number, number]> = {
  alert: [1, 12],
  battle: [0, 9999],
  carousel: [1, 20],
  chat: [1, 6],
  counter: [0, 9999],
  goal: [1, 9999],
};

export default function WidgetsPage() {
  const { widget: widgetParam } = useParams<{ widget?: string }>();
  const widget = lookup(widgetParam);
  const active = widget.id;
  const [groupId, setGroupId] = useState<ToolGroup>("widgets");
  const [drawer, setDrawer] = useState(false);
  const [roadmap, setRoadmap] = useState<string | null>(null);
  const [pins, setPins] = useState<WidgetId[]>(() => readLocal(pinKey, []));
  const [saved, setSaved] = useState<Partial<Record<WidgetId, WidgetDraft>>>(() =>
    readLocal(draftKey, {}),
  );
  const selectedGroup = navigation.find((item) => item.id === groupId)!;
  const pinned = pins.includes(active);
  useEffect(() => {
    const dismiss = (event: KeyboardEvent) => {
      if (event.key === "Escape") setDrawer(false);
    };
    window.addEventListener("keydown", dismiss);
    return () => window.removeEventListener("keydown", dismiss);
  }, []);
  function choose() {
    setGroupId("widgets");
    setRoadmap(null);
    setDrawer(false);
  }
  function togglePin() {
    const next = pinned ? pins.filter((id) => id !== active) : [...pins, active];
    setPins(next);
    try {
      localStorage.setItem(pinKey, JSON.stringify(next));
    } catch {
      /* Current session only. */
    }
  }
  function save(draft: WidgetDraft) {
    const next = { ...saved, [active]: draft };
    try {
      localStorage.setItem(draftKey, JSON.stringify(next));
    } catch {
      return false;
    }
    setSaved(next);
    return true;
  }
  return (
    <div className="wl-shell">
      {drawer && (
        <button
          className="wl-scrim"
          type="button"
          aria-label="Цэс хаах"
          onClick={() => setDrawer(false)}
        />
      )}
      <div className={`wl-nav ${drawer ? "is-open" : ""}`}>
        <nav className="wl-rail" aria-label="Creator sections">
          <Link href="/" className="wl-logo" aria-label="Kabbot нүүр хуудас">
            K<span>.</span>
          </Link>
          <div className="wl-rail-menu">
            {navigation.map(({ id, name, icon: Icon }) => (
              <button
                key={id}
                type="button"
                className="wl-rail-button"
                aria-pressed={groupId === id}
                onClick={() => {
                  setGroupId(id);
                  setRoadmap(null);
                }}
                title={name}
              >
                <Icon size={19} />
                <span>{name}</span>
              </button>
            ))}
          </div>
          <Link
            href="/studio"
            aria-label="Creator Studio"
            className="wl-profile"
            title="Creator Studio"
          >
            K
          </Link>
        </nav>
        <aside className="wl-sidebar" aria-label="Workspace navigation">
          <div className="wl-side-brand">
            <Brand />
            <button
              type="button"
              className="wl-icon wl-drawer-only"
              aria-label="Цэс хаах"
              onClick={() => setDrawer(false)}
            >
              <X size={18} />
            </button>
          </div>
          <div className="wl-space">
            <span className="wl-space-icon">
              <Clapperboard size={17} />
            </span>
            <div>
              <strong>Creator workspace</strong>
              <small>KABBOT STUDIO</small>
            </div>
          </div>
          <div className="wl-menu-heading">
            <span>
              {groupId === "widgets" ? "WIDGET LIBRARY" : selectedGroup.name.toUpperCase()}
            </span>
            <span>
              {groupId === "widgets" ? "06" : String(selectedGroup.items.length).padStart(2, "0")}
            </span>
          </div>
          {groupId === "widgets" ? (
            <nav className="wl-side-nav" aria-label="Widget library">
              {widgets.map(({ id, name, icon: Icon }) => (
                <Link
                  key={id}
                  href={formatWidget(id)}
                  aria-current={active === id ? "page" : undefined}
                  onClick={choose}
                  className="wl-menu-item"
                >
                  <Icon size={17} />
                  <span>{name}</span>
                  {active === id && <ChevronRight size={14} />}
                </Link>
              ))}
            </nav>
          ) : (
            <nav className="wl-side-nav" aria-label={selectedGroup.name}>
              {selectedGroup.items.map((entry) =>
                "path" in entry ? (
                  <Link
                    className="wl-menu-item"
                    key={entry.name}
                    href={entry.path}
                    onClick={() => setDrawer(false)}
                  >
                    <span>{entry.name}</span>
                    <ArrowUpRight size={13} />
                  </Link>
                ) : (
                  <button
                    type="button"
                    className="wl-menu-item"
                    key={entry.name}
                    onClick={() => {
                      setRoadmap(entry.name);
                      setDrawer(false);
                    }}
                  >
                    <span>{entry.name}</span>
                    <small>ДАРАА</small>
                  </button>
                ),
              )}
            </nav>
          )}
          <div className="wl-menu-heading wl-pin-heading">
            <span>
              <Pin size={12} /> PINNED
            </span>
            <span>{pins.length}</span>
          </div>
          {pins.length ? (
            <nav className="wl-side-nav" aria-label="Pinned widgets">
              {pins.map((id) => (
                <Link href={formatWidget(id)} className="wl-pin-link" key={id} onClick={choose}>
                  {lookup(id).name}
                  <ArrowRight size={13} />
                </Link>
              ))}
            </nav>
          ) : (
            <p className="wl-pin-empty">Дуртай виджетээ pin хийж энд хадгалаарай.</p>
          )}
          <div className="wl-side-bottom">
            <Link href="/studio" className="wl-back">
              <ArrowLeft size={15} /> Creator Studio
            </Link>
            <div>
              <span /> PREVIEW MODE <FlaskConical size={13} />
            </div>
          </div>
        </aside>
      </div>
      <div className="wl-workspace">
        <header className="wl-top">
          <button
            type="button"
            className="wl-icon wl-drawer-only"
            aria-label="Цэс нээх"
            aria-expanded={drawer}
            onClick={() => setDrawer(true)}
          >
            <Menu size={20} />
          </button>
          <div className="wl-crumb">
            <span>Workspace</span>
            <ChevronRight size={14} />
            <b>Widgets</b>
          </div>
          <span className="wl-mode">
            <span /> SANDBOX
          </span>
          <Link href="/studio" className="wl-top-link">
            Creator Studio <ArrowUpRight size={14} />
          </Link>
        </header>
        <main className="wl-main">
          {roadmap ? (
            <section className="wl-roadmap">
              <span className="wl-kicker">
                <CircleHelp size={15} /> ROADMAP
              </span>
              <h1>{roadmap}</h1>
              <p>Энэ хэсэг төлөвлөгөөнд байгаа. Одоогийн preview-д функц хараахан холбогдоогүй.</p>
              <button type="button" className="wl-button wl-primary" onClick={choose}>
                Widget Lab руу буцах <ArrowRight size={16} />
              </button>
            </section>
          ) : (
            <>
              <div className="wl-intro">
                <div>
                  <div className="wl-kicker">
                    <span /> BROADCAST WORKSPACE
                  </div>
                  <h1>
                    Widget Lab<span>.</span>
                  </h1>
                  <p>Стримийн виджетээ тохируулж, дэлгэц дээр хэрхэн харагдахыг турш.</p>
                </div>
                <span className="wl-intro-index">
                  <i /> DESIGN PREVIEW / V.01
                </span>
              </div>
              <WidgetEditor
                key={active}
                widget={widget}
                initial={saved[active]}
                pinned={pinned}
                togglePin={togglePin}
                save={save}
              />
            </>
          )}
        </main>
      </div>
    </div>
  );
}

function WidgetEditor({
  widget,
  initial,
  pinned,
  togglePin,
  save,
}: {
  widget: (typeof widgets)[number];
  initial?: WidgetDraft;
  pinned: boolean;
  togglePin: () => void;
  save: (draft: WidgetDraft) => boolean;
}) {
  const id = widget.id;
  const [draft, setDraft] = useState(() => ({ ...getDefaults(widget), ...initial }));
  const [device, setDevice] = useState<"wide" | "portrait">("wide");
  const [sample, setSample] = useState(0);
  const [event, setEvent] = useState(0);
  const [showAlert, setShowAlert] = useState(true);
  const [didTest, setDidTest] = useState(false);
  const [carouselPlaying, setCarouselPlaying] = useState(false);
  const [feedback, setFeedback] = useState("");
  const Icon = widget.icon;
  const [min, max] = bounds[id];
  function field<K extends keyof WidgetDraft>(key: K, val: WidgetDraft[K]) {
    setDraft((prev) => ({ ...prev, [key]: val }));
    setFeedback("");
  }
  function test() {
    setFeedback("");
    if (id === "counter") field("value", Math.min(max, draft.value + 1));
    else if (id === "alert") {
      setShowAlert(true);
      setDidTest(true);
      setSample((n) => n + 1);
    } else setSample((n) => n + 1);
  }
  useEffect(() => {
    if (id !== "alert" || !didTest) return;
    const timeout = window.setTimeout(() => setShowAlert(false), draft.value * 1000);
    return () => window.clearTimeout(timeout);
  }, [id, didTest, sample, draft.value]);
  useEffect(() => {
    if (id !== "carousel" || !carouselPlaying) return;
    const timer = window.setInterval(() => setSample((n) => n + 1), draft.value * 1000);
    return () => window.clearInterval(timer);
  }, [id, carouselPlaying, draft.value]);
  return (
    <>
      <div className="wl-editor-head">
        <div className="wl-widget-title">
          <span
            className="wl-widget-icon"
            style={{ "--widget-accent": draft.color } as CSSProperties}
          >
            <Icon size={22} />
          </span>
          <div>
            <h2>{widget.name}</h2>
            <span>
              {widget.group} <i /> MODULE {widget.number}
            </span>
          </div>
        </div>
        <div className="wl-editor-actions">
          <button
            type="button"
            className="wl-button wl-pin"
            aria-pressed={pinned}
            onClick={togglePin}
            title={pinned ? "Pin арилгах" : "Pin хийх"}
          >
            <Pin size={16} />
            <span>{pinned ? "Pinned" : "Pin"}</span>
          </button>
          <button
            type="button"
            className="wl-button wl-primary"
            onClick={() =>
              setFeedback(save(draft) ? "Draft хадгалагдлаа." : "Хөтөч draft хадгалж чадсангүй.")
            }
          >
            <Save size={16} /> Draft хадгалах
          </button>
        </div>
      </div>
      <div className="wl-editor-grid">
        <section className="wl-stage-panel" aria-label="Widget preview">
          <div className="wl-stage-toolbar">
            <div className="wl-live-label">
              <span /> <strong>Live Preview</strong>
            </div>
            <div className="wl-device" aria-label="Preview формат">
              <button
                type="button"
                aria-label="16:9 дэлгэц"
                title="16:9 дэлгэц"
                aria-pressed={device === "wide"}
                onClick={() => setDevice("wide")}
              >
                <Monitor size={17} />
              </button>
              <button
                type="button"
                aria-label="9:16 утас"
                title="9:16 утас"
                aria-pressed={device === "portrait"}
                onClick={() => setDevice("portrait")}
              >
                <Smartphone size={17} />
              </button>
            </div>
          </div>
          <div
            className={`wl-canvas ${device}`}
            style={{ "--widget-accent": draft.color } as CSSProperties}
          >
            <span className="wl-canvas-index">KABBOT / CANVAS</span>
            <span className="wl-canvas-ratio">{device === "wide" ? "16:9" : "9:16"}</span>
            <span className="wl-cross a" />
            <span className="wl-cross b" />
            <span className="wl-cross c" />
            <span className="wl-cross d" />
            <div className={`wl-frame ${device} wl-position-${draft.position}`}>
              <div className="wl-orbit" aria-hidden="true">
                <i />
                <i />
                <i />
                <span />
                <span />
              </div>
              {id !== "alert" || showAlert ? (
                <WidgetStage
                  key={id === "alert" ? sample : id}
                  id={id}
                  draft={draft}
                  sample={sample}
                  alertName={examples[event]}
                />
              ) : (
                <button type="button" className="wl-button wl-replay" onClick={test}>
                  <RotateCcw size={15} /> Alert дахин тоглуулах
                </button>
              )}
            </div>
          </div>
          <div className="wl-stage-footer">
            <span>
              <FlaskConical size={14} /> Жишээ өгөгдөл
            </span>
            <button
              type="button"
              className="wl-icon"
              aria-label="Preview дахин эхлүүлэх"
              title="Preview дахин эхлүүлэх"
              onClick={() => {
                setSample(0);
                setShowAlert(true);
                setDidTest(false);
                setCarouselPlaying(false);
              }}
            >
              <RotateCcw size={15} />
            </button>
          </div>
        </section>
        <section className="wl-inspector" aria-labelledby="wl-settings-heading">
          <div className="wl-inspector-head">
            <SlidersHorizontal size={17} />
            <h3 id="wl-settings-heading">Тохиргоо</h3>
            <span>{widget.number}</span>
          </div>
          <p className="wl-field-intro">{widget.intro}</p>
          <div className="wl-fields">
            <label htmlFor="wl-title">
              Гарчиг
              <input
                id="wl-title"
                aria-label="Гарчиг"
                value={draft.title}
                maxLength={64}
                onChange={(e) => field("title", e.target.value)}
              />
            </label>
            <label htmlFor="wl-text">
              {id === "carousel"
                ? "Слайд · мөр бүр нэг слайд"
                : id === "battle"
                  ? "Багууд · тусдаа мөрөөр"
                  : "Мессеж"}
              <textarea
                id="wl-text"
                aria-label="Мессеж"
                rows={id === "carousel" ? 3 : 2}
                value={draft.text}
                maxLength={350}
                onChange={(e) => field("text", e.target.value)}
              />
            </label>
            <div className="wl-field-pair">
              <label htmlFor="wl-value">
                {valueLabel[id]}
                <input
                  id="wl-value"
                  aria-label={valueLabel[id]}
                  type="number"
                  value={draft.value}
                  min={min}
                  max={max}
                  onChange={(e) =>
                    field("value", Math.min(max, Math.max(min, Number(e.target.value) || 0)))
                  }
                />
              </label>
              <label htmlFor="wl-position">
                Байрлал
                <select
                  id="wl-position"
                  aria-label="Байрлал"
                  value={draft.position}
                  onChange={(e) => field("position", e.target.value as WidgetDraft["position"])}
                >
                  <option value="center">Төв</option>
                  <option value="top">Дээд</option>
                  <option value="bottom">Доод</option>
                </select>
              </label>
            </div>
            <fieldset className="wl-colors">
              <legend>Тодруулах өнгө</legend>
              {[...new Set([draft.color, ...colors])].map((color) => (
                <button
                  key={color}
                  type="button"
                  aria-label={`Өнгө ${color}`}
                  aria-pressed={draft.color === color}
                  onClick={() => field("color", color)}
                  style={{ "--swatch": color } as CSSProperties}
                />
              ))}
            </fieldset>
          </div>
          <div className="wl-test-controls">
            {id === "alert" && (
              <div className="wl-event-select">
                <Bell size={15} />
                <select
                  aria-label="Турших эвент"
                  value={event}
                  onChange={(e) => {
                    setEvent(Number(e.target.value));
                    setShowAlert(true);
                    setDidTest(false);
                  }}
                >
                  {examples.map((name, i) => (
                    <option key={name} value={i}>
                      {name}
                    </option>
                  ))}
                </select>
                <ChevronDown size={13} />
              </div>
            )}
            <div className="wl-test-row">
              <button type="button" className="wl-button wl-primary wl-test" onClick={test}>
                {id === "counter" ? <Plus size={16} /> : <Play size={15} fill="currentColor" />}{" "}
                {testLabel[id]}
              </button>
              {id === "counter" && (
                <button
                  type="button"
                  className="wl-button"
                  onClick={() => field("value", Math.max(0, draft.value - 1))}
                >
                  −1
                </button>
              )}
              {id === "carousel" && (
                <button
                  type="button"
                  className="wl-button"
                  aria-pressed={carouselPlaying}
                  onClick={() => setCarouselPlaying((v) => !v)}
                >
                  {carouselPlaying ? "Зогсоох" : "Авто"}
                </button>
              )}
            </div>
            <div className="wl-settings-footer">
              <button
                type="button"
                onClick={() => {
                  setDraft(getDefaults(widget));
                  setSample(0);
                  setDidTest(false);
                  setShowAlert(true);
                  setCarouselPlaying(false);
                  setEvent(0);
                  setFeedback("Анхны тохиргоо сэргээгдлээ.");
                }}
              >
                Анхны тохиргоо
              </button>
              <output aria-live="polite">{feedback}</output>
            </div>
          </div>
        </section>
      </div>
      <div className="wl-bottom-note">
        <FlaskConical size={15} />{" "}
        <p>
          <strong>Туршилтын горим.</strong> Энэ хуудсанд Kick эвент болон OBS линк хараахан
          холбогдоогүй.
        </p>
      </div>
    </>
  );
}
