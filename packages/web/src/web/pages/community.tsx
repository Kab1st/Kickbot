import { ArrowUpRight, Gift, Trophy } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useParams } from "wouter";
import { Brand } from "../components/brand";
import { useViewerCommunity } from "../queries/community";

export default function Community() {
  const { slug = "" } = useParams<{ slug: string }>();
  const { data, isPending, isError, refetch } = useViewerCommunity(slug);
  const [search, setSearch] = useState("");
  const shown =
    data?.leaderboard
      .map((viewer, rank) => ({ ...viewer, rank: rank + 1 }))
      .filter(({ name }) => name.toLowerCase().includes(search.trim().toLowerCase())) ?? [];
  const item = data?.giveaway;
  const loaded = !!data;
  useEffect(() => {
    const id = location.hash.slice(1);
    if (loaded && (id === "leaderboard" || id === "viewer-giveaway"))
      document.getElementById(id)?.scrollIntoView();
  }, [loaded, slug]);
  return (
    <div className="dashboard">
      <header className="dash-header">
        <div className="dash-top">
          <Brand />
          <Link href={`/viewer/${slug}`} className="button secondary">
            Kick профайл
          </Link>
        </div>
      </header>
      <main className="wrap studio-main">
        <div className="dash-title">
          <div className="section-kicker">
            <span /> KABBOT / COMMUNITY
          </div>
          <h1>{data ? `@${data.slug}` : "Үзэгчийн хуудас"}</h1>
          <p>Kick сувгийн giveaway ба идэвхийн чансаа.</p>
        </div>
        {isPending ? (
          <p className="items-panel studio-pad">Уншиж байна…</p>
        ) : isError ? (
          <div className="items-panel community-panel">
            <p role="alert">Хуудсыг уншиж чадсангүй.</p>
            <button className="button secondary" onClick={() => void refetch()}>
              Дахин оролдох
            </button>
          </div>
        ) : !data ? (
          <p className="items-panel studio-pad">Энэ сувгийн үзэгчийн хуудас нээлтгүй байна.</p>
        ) : (
          <div className="community-grid">
            <section className="items-panel community-panel" aria-labelledby="viewer-giveaway">
              <div className="community-title">
                <Gift size={20} />
                <h2 id="viewer-giveaway">Giveaway</h2>
              </div>
              {item ? (
                <>
                  <span className="community-status">
                    {item.winner
                      ? "ДУУССАН"
                      : item.closed
                        ? "БҮРТГЭЛ ХААГДСАН"
                        : "БҮРТГЭЛ НЭЭЛТТЭЙ"}
                  </span>
                  <h3>{item.title}</h3>
                  <p>{item.entries} оролцогч</p>
                  {item.winner ? (
                    <div className="community-winner">
                      <Trophy size={19} /> Ялагч: {item.winner}
                    </div>
                  ) : item.closed ? (
                    <p>
                      {item.entries > 0 ? "Ялагч хараахан тодроогүй." : "Бүртгүүлсэн хүн байхгүй."}
                    </p>
                  ) : (
                    <p>
                      Kick чатад <code>!join</code> гэж бичээрэй. Нэг аккаунтаар нэг удаа
                      бүртгүүлнэ.
                    </p>
                  )}
                </>
              ) : (
                <p>Одоогоор giveaway байхгүй.</p>
              )}
              <a
                href={`https://kick.com/${encodeURIComponent(data.slug)}`}
                className="button primary"
                target="_blank"
                rel="noopener noreferrer"
              >
                Kick чат нээх <ArrowUpRight size={16} />
              </a>
            </section>
            <section className="items-panel community-panel" aria-labelledby="leaderboard">
              <div className="community-title">
                <Trophy size={20} />
                <h2 id="leaderboard">Leaderboard</h2>
              </div>
              <p>Шилдэг 100. Чат бичихэд 30 секунд тутамд дээд тал нь 1 оноо.</p>
              <label className="community-search">
                Kick нэрээр хайх
                <input
                  aria-label="Kick нэрээр хайх"
                  type="search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Хэрэглэгчийн нэр"
                />
              </label>
              {shown.length ? (
                <table className="community-table">
                  <thead>
                    <tr>
                      <th scope="col">#</th>
                      <th scope="col">Үзэгч</th>
                      <th scope="col">Чат</th>
                      <th scope="col">Оноо</th>
                    </tr>
                  </thead>
                  <tbody>
                    {shown.map(({ rank, name, messages, points }) => (
                      <tr key={rank}>
                        <td>{rank}</td>
                        <th scope="row">{name}</th>
                        <td>{messages.toLocaleString("mn")}</td>
                        <td>{points.toLocaleString("mn")}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : (
                <p>
                  {search.trim() ? "Тохирох нэр олдсонгүй." : "Одоогоор бүртгэгдсэн идэвх алга."}
                </p>
              )}
            </section>
          </div>
        )}
      </main>
    </div>
  );
}
