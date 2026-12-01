import { ArrowUpRight, Gift, Users } from "lucide-react";
import { useState, type FormEvent } from "react";
import { Link } from "wouter";
import { useCreatorCommunity } from "../queries/community";

export function CommunityCreator({ channelActive }: { channelActive: boolean }) {
  const actions = useCreatorCommunity();
  const { data, isPending, isError, refetch } = actions.state;
  const [title, setTitle] = useState("");
  const [error, setError] = useState("");
  const busy =
    actions.visibility.isPending ||
    actions.start.isPending ||
    actions.close.isPending ||
    actions.draw.isPending;
  async function run<T>(action: () => Promise<T>) {
    setError("");
    try {
      await action();
      return true;
    } catch (e) {
      setError(
        e instanceof Error && /[А-Яа-яӨөҮү]/.test(e.message)
          ? e.message
          : "Үйлдэл амжилтгүй. Дахин оролдоно уу.",
      );
      return false;
    }
  }
  async function start(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (await run(() => actions.start.mutateAsync({ title }))) setTitle("");
  }
  const item = data?.giveaway;
  return (
    <section className="studio-list" id="giveaway" aria-labelledby="giveaway-owner">
      <div className="studio-list-head">
        <div>
          <h2 id="giveaway-owner">Giveaway</h2>
          <p>Үзэгчийн хуудас, чат оролцоо, ялагчийн сугалаа.</p>
        </div>
        {channelActive && data?.enabled && data.slug && (
          <Link href={`/community/${encodeURIComponent(data.slug)}`} className="button secondary">
            Үзэгчийн хуудас <ArrowUpRight size={16} />
          </Link>
        )}
      </div>
      <div className="items-panel community-panel">
        {isPending ? (
          <p>Уншиж байна…</p>
        ) : isError ? (
          <button className="button secondary" onClick={() => void refetch()}>
            Дахин унших
          </button>
        ) : !data?.enabled ? (
          <>
            <div className="community-title">
              <Users size={20} />
              <h3>Үзэгчийн хуудас идэвхжүүлэх</h3>
            </div>
            <p>
              Идэвхжүүлснээс хойш Kick чатны нэр, мессежийн тоо, оноо нийтэд харагдана. Мессежийн
              агуулгыг хадгалахгүй.
            </p>
            <div className="studio-actions">
              <button
                className="button primary"
                disabled={!channelActive || busy}
                onClick={() => void run(() => actions.visibility.mutateAsync({ enabled: true }))}
              >
                Нийтэд нээх
              </button>
            </div>
            {!channelActive && <p>Эхлээд Kick сувгаа холбоно уу.</p>}
          </>
        ) : (
          <>
            {!channelActive && (
              <p>Суваг салсан тул үзэгчийн хуудас болон шинэ бүртгэл түр зогссон.</p>
            )}
            {item && (
              <div className="community-result" aria-live="polite">
                <div className="community-title">
                  <Gift size={20} />
                  <h3>{item.title}</h3>
                </div>
                <p>
                  {item.winner
                    ? `Ялагч: ${item.winner}`
                    : item.closedAt
                      ? "Бүртгэл хаагдсан"
                      : "Нээлттэй · Kick чатад !join"}{" "}
                  · {item.entries} оролцогч
                </p>
                <div className="studio-actions">
                  {!item.closedAt && (
                    <button
                      className="button secondary"
                      disabled={busy}
                      onClick={() => void run(() => actions.close.mutateAsync({ id: item.id }))}
                    >
                      Бүртгэл хаах
                    </button>
                  )}
                  {item.closedAt && !item.winner && item.entries > 0 && (
                    <button
                      className="button primary"
                      disabled={busy}
                      onClick={() => void run(() => actions.draw.mutateAsync({ id: item.id }))}
                    >
                      Ялагч сугалах
                    </button>
                  )}
                </div>
              </div>
            )}
            {(!item || item.winner || (item.closedAt && item.entries === 0)) && (
              <form className="community-form" onSubmit={start}>
                <label>
                  Giveaway нэр
                  <input
                    aria-label="Giveaway нэр"
                    required
                    maxLength={100}
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="Жишээ: Баасан гарагийн giveaway"
                  />
                </label>
                <button
                  className="button primary"
                  disabled={!channelActive || busy || !title.trim()}
                >
                  Giveaway эхлүүлэх
                </button>
              </form>
            )}
            <div className="studio-actions">
              <button
                className="button secondary"
                disabled={busy}
                onClick={() => void run(() => actions.visibility.mutateAsync({ enabled: false }))}
              >
                Үзэгчийн хуудсыг нуух
              </button>
            </div>
            <p>
              Нуувал шинэ оноо цуглуулахыг зогсоож, нээлттэй giveaway-ийн бүртгэлийг хаана. Өмнөх
              дүн хадгалагдана.
            </p>
          </>
        )}
        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}
      </div>
    </section>
  );
}
