import {
  ArrowDown,
  ArrowUp,
  ArrowUpRight,
  Check,
  Clock3,
  ListMusic,
  Music2,
  X,
} from "lucide-react";
import { useState } from "react";
import { Link } from "wouter";
import { useSongRequests } from "../queries/song-requests";
import "./song-requests.css";

const date = new Intl.DateTimeFormat("mn-MN", {
  month: "short",
  day: "numeric",
  hour: "2-digit",
  minute: "2-digit",
});
const states = {
  pending: "Шинэ",
  queued: "Дараалалд",
  played: "Тоглосон",
  rejected: "Татгалзсан",
  removed: "Хассан",
};
type Song = NonNullable<ReturnType<typeof useSongRequests>["state"]["data"]>["pending"][number];
function SongDetails({ song }: { song: Song }) {
  return (
    <div className="kb-sr-details">
      <a
        href={`https://www.youtube.com/watch?v=${encodeURIComponent(song.video)}`}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={`YouTube дээр нээх: ${song.video}`}
      >
        {song.video} <ArrowUpRight size={14} aria-hidden="true" />
      </a>
      <p>
        @{song.name} ·{" "}
        <time dateTime={new Date(song.created).toISOString()}>{date.format(song.created)}</time>
      </p>
    </div>
  );
}

export function SongRequests({ ownerId }: { ownerId: string }) {
  const { state, settings, transition, move } = useSongRequests(ownerId);
  const [error, setError] = useState("");
  const data = state.data;
  const busy = settings.isPending || transition.isPending || move.isPending;
  async function run(action: () => Promise<unknown>) {
    setError("");
    try {
      await action();
    } catch (e) {
      setError(
        e instanceof Error && /[А-Яа-яӨөҮү]/.test(e.message)
          ? e.message
          : "Үйлдэл амжилтгүй. Дахин оролдоно уу.",
      );
    }
  }
  if (state.isPending) return <output className="kb-studio-card">Хүсэлтүүдийг уншиж байна…</output>;
  if (state.isError || !data)
    return (
      <div className="kb-studio-card">
        <p role="alert">Хүсэлтүүдийг уншиж чадсангүй.</p>
        <button type="button" className="button secondary" onClick={() => void state.refetch()}>
          Дахин унших
        </button>
      </div>
    );
  const accepting = data.available && data.enabled;
  const total = data.pending.length + data.queue.length;
  return (
    <div className="kb-sr">
      <section className="kb-studio-card kb-sr-intake" aria-labelledby="song-intake">
        <div>
          <div className="kb-sr-eyebrow">
            <Music2 size={14} /> KICK CHAT{" "}
            <span className={accepting ? "is-on" : ""}>
              {accepting ? "Хүлээн авч байна" : "Хаалттай"}
            </span>
          </div>
          <h2 id="song-intake">Хүсэлт хүлээн авах</h2>
          <p>
            Үзэгч Kick чатад <code>!sr &lt;YouTube линк&gt;</code> гэж бичнэ. Зөвшөөрсөн дуу
            дараалалд орно. Автоматаар тоглуулахгүй, чатад автомат хариу илгээхгүй.
          </p>
          <p className="kb-sr-note">
            Нэг үзэгч минутанд нэг хүсэлт · Нийт {total}/{data.limit} идэвхтэй хүсэлт
          </p>
          {data.available && total >= data.limit && (
            <p>Багтаамж дүүрсэн. Дарааллаас хүсэлт хасаж зай гаргана уу.</p>
          )}
          {!data.available && (
            <p>
              Шинэ хүсэлт авахын тулд{" "}
              <Link href="/studio/profile">Kick сувгаа идэвхжүүлнэ үү.</Link>
            </p>
          )}
        </div>
        <button
          type="button"
          className={`button ${data.enabled ? "secondary" : "primary"}`}
          disabled={busy || (!data.enabled && !data.available)}
          onClick={() => void run(() => settings.mutateAsync({ enabled: !data.enabled }))}
        >
          {data.enabled ? "Хүсэлт авахыг зогсоох" : "Хүсэлт авч эхлэх"}
        </button>
      </section>
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
      <div className="kb-sr-lanes">
        <section className="kb-studio-card kb-sr-lane" aria-labelledby="song-pending">
          <div className="kb-sr-lane-head">
            <Clock3 size={18} />
            <h2 id="song-pending">Хүлээгдэж буй</h2>
            <span>{data.pending.length}</span>
          </div>
          {data.pending.length === 0 ? (
            <p className="kb-sr-empty">Шинэ хүсэлт алга.</p>
          ) : (
            <ul>
              {data.pending.map((song) => (
                <li className="kb-sr-row" key={song.id}>
                  <SongDetails song={song} />
                  <div className="kb-sr-actions">
                    <button
                      type="button"
                      className="button secondary kb-sr-approve"
                      disabled={busy}
                      onClick={() =>
                        void run(() => transition.mutateAsync({ id: song.id, action: "approve" }))
                      }
                    >
                      <Check size={15} /> Зөвшөөрөх
                    </button>
                    <button
                      type="button"
                      className="button secondary"
                      disabled={busy}
                      onClick={() =>
                        void run(() => transition.mutateAsync({ id: song.id, action: "reject" }))
                      }
                    >
                      Татгалзах
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
        <section className="kb-studio-card kb-sr-lane" aria-labelledby="song-queue">
          <div className="kb-sr-lane-head">
            <ListMusic size={18} />
            <h2 id="song-queue">Дууны дараалал</h2>
            <span>{data.queue.length}</span>
          </div>
          {data.queue.length === 0 ? (
            <p className="kb-sr-empty">Зөвшөөрсөн дуу алга.</p>
          ) : (
            <ol>
              {data.queue.map((song, i) => (
                <li className="kb-sr-row" key={song.id}>
                  <div className="kb-sr-indexed">
                    <span>{String(i + 1).padStart(2, "0")}</span>
                    <SongDetails song={song} />
                  </div>
                  <div className="kb-sr-actions">
                    {(["up", "down"] as const).map((direction) => {
                      const neighbor = data.queue[i + (direction === "up" ? -1 : 1)];
                      const Icon = direction === "up" ? ArrowUp : ArrowDown;
                      const label = direction === "up" ? "Дээш зөөх" : "Доош зөөх";
                      return (
                        <button
                          type="button"
                          key={direction}
                          className="button secondary"
                          disabled={busy || !neighbor}
                          aria-label={`${label}: ${song.video}`}
                          title={label}
                          onClick={() =>
                            neighbor &&
                            void run(() =>
                              move.mutateAsync({ id: song.id, neighbor: neighbor.id, direction }),
                            )
                          }
                        >
                          <Icon size={15} />
                        </button>
                      );
                    })}
                    <button
                      type="button"
                      className="button secondary"
                      disabled={busy}
                      onClick={() =>
                        void run(() => transition.mutateAsync({ id: song.id, action: "play" }))
                      }
                    >
                      <Check size={15} /> Тоглосон
                    </button>
                    <button
                      type="button"
                      className="button secondary"
                      disabled={busy}
                      onClick={() =>
                        void run(() => transition.mutateAsync({ id: song.id, action: "remove" }))
                      }
                    >
                      <X size={14} /> Хасах
                    </button>
                  </div>
                </li>
              ))}
            </ol>
          )}
        </section>
      </div>
      <section className="kb-studio-card kb-sr-lane" aria-labelledby="song-history">
        <div className="kb-sr-lane-head">
          <h2 id="song-history">Сүүлийн үйлдлүүд</h2>
        </div>
        {data.history.length === 0 ? (
          <p className="kb-sr-empty">Түүх хоосон байна.</p>
        ) : (
          <ul>
            {data.history.map((song) => (
              <li className="kb-sr-row" key={song.id}>
                <SongDetails song={song} />
                <span className="kb-sr-state">{states[song.status]}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
