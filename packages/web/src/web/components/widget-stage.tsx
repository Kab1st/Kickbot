import { Bell, Hash, PanelsTopLeft, Swords, Target } from "lucide-react";
import type { WidgetDraft, WidgetId } from "./widget-catalog";

export function WidgetStage({
  id,
  draft,
  sample,
  alertName,
}: {
  id: WidgetId;
  draft: WidgetDraft;
  sample: number;
  alertName: string;
}) {
  const lines = draft.text
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);
  const maxGoal = Math.max(draft.value, 1);
  const progress = Math.min(maxGoal, Math.round(draft.value * 0.64) + sample * 5);
  const teamA = Math.max(0, draft.value + Math.ceil(sample / 2));
  const teamB = 32 + Math.floor(sample / 2);
  return (
    <div className={`wl-overlay wl-overlay-${id}`}>
      {id === "alert" && (
        <>
          <div className="wl-alert-glow" />
          <div className="wl-alert-badge">
            <Bell size={25} />
          </div>
          <div className="wl-overlay-tag">
            <span /> {alertName}
          </div>
          <strong>{draft.title || "Шинэ дагагч!"}</strong>
          <p>{draft.text}</p>
          <div className="wl-overlay-decoration">✦</div>
        </>
      )}
      {id === "battle" && (
        <>
          <div className="wl-overlay-tag">
            <Swords size={15} /> {draft.title}
          </div>
          <div className="wl-scores">
            <div>
              <strong>{teamA}</strong>
              <p>{lines[0] || "Баг A"}</p>
            </div>
            <span>VS</span>
            <div>
              <strong>{teamB}</strong>
              <p>{lines[1] || "Баг B"}</p>
            </div>
          </div>
          <div className="wl-progress wl-split">
            <span style={{ width: `${(teamA / (teamA + teamB)) * 100}%` }} />
          </div>
        </>
      )}
      {id === "carousel" && (
        <>
          <div className="wl-overlay-tag">
            <PanelsTopLeft size={15} /> {draft.title}
          </div>
          <strong>{lines[sample % Math.max(lines.length, 1)] || "Слайд нэмнэ үү"}</strong>
          <div className="wl-steps">
            {lines.slice(0, 8).map((_, i) => (
              <span key={i} className={i === sample % Math.max(lines.length, 1) ? "current" : ""} />
            ))}
          </div>
        </>
      )}
      {id === "chat" && (
        <>
          <div className="wl-overlay-tag">
            <span /> {draft.title}
          </div>
          {[
            { name: "Nova", message: "Бүгдэд нь оройн мэнд!" },
            { name: "Tengis", message: "Стрим эхэллээ!" },
            ...Array.from({ length: Math.min(sample + 1, 8) }, (_, i) => ({
              name: ["Pixel", "Nomad", "Saraa"][i % 3],
              message: draft.text,
            })),
          ]
            .slice(-Math.max(1, Math.min(6, draft.value)))
            .map(({ name, message }, i) => (
              <div className="wl-chatline" key={`${name}-${i}`}>
                <b>{name}</b>
                <p>{message}</p>
              </div>
            ))}
        </>
      )}
      {id === "counter" && (
        <>
          <div className="wl-overlay-tag">
            <Hash size={15} /> {draft.title}
          </div>
          <strong className="wl-counter-number">{draft.value}</strong>
          <p>{draft.text}</p>
        </>
      )}
      {id === "goal" && (
        <>
          <div className="wl-overlay-tag">
            <Target size={15} /> {draft.title}
          </div>
          <div className="wl-goal-count">
            <strong>{progress}</strong>
            <span> / {maxGoal}</span>
          </div>
          <div className="wl-progress">
            <span style={{ width: `${(progress / maxGoal) * 100}%` }} />
          </div>
          <p>{draft.text}</p>
        </>
      )}
    </div>
  );
}
