import { ArrowUpRight, Search, Trophy, AppWindow } from "lucide-react";
import { Link } from "wouter";
import { useCreatorCommunity } from "../queries/community";
import { draftKey, widgets } from "./widget-catalog";

export function StudioRanking({ active }: { active: boolean }) {
  const { state } = useCreatorCommunity();
  return (
    <section className="kb-studio-card">
      <Trophy size={25} />
      <h2>Үзэгчдийн чансаа</h2>
      <p>Чатыг идэвхээр оноолж, шилдэг 100 үзэгчийг нийтэд харуулна.</p>
      {state.isPending ? (
        <output>Уншиж байна…</output>
      ) : state.isError ? (
        <button className="button secondary" onClick={() => void state.refetch()}>
          Дахин унших
        </button>
      ) : active && state.data?.enabled && state.data.slug ? (
        <Link className="button primary" href={`/community/${state.data.slug}#leaderboard`}>
          Чансаа нээх <ArrowUpRight size={16} />
        </Link>
      ) : (
        <>
          <p>Чансаа харахын тулд Kick сувгаа холбож, Giveaway хэсгээс үзэгчийн хуудсаа нээнэ үү.</p>
          <Link className="button secondary" href="/studio/giveaway">
            Giveaway тохиргоо <ArrowUpRight size={16} />
          </Link>
        </>
      )}
    </section>
  );
}
export function StudioLookup() {
  return (
    <section className="kb-studio-card">
      <Search size={25} />
      <h2>Kick сувгийн хайлт</h2>
      <p>Стримерийн нэр эсвэл Kick линкээр хайж, нээлттэй профайлыг нь харна.</p>
      <Link className="button primary" href="/viewer">
        Viewer хайлт нээх <ArrowUpRight size={16} />
      </Link>
    </section>
  );
}
export function StudioWidgets() {
  let saved: Record<string, unknown> = {};
  try {
    saved = JSON.parse(localStorage.getItem(draftKey) ?? "{}") ?? {};
  } catch {
    /* No storage. */
  }
  const drafts = widgets.filter((widget) => Object.hasOwn(saved, widget.id));
  return (
    <section className="kb-studio-card">
      <AppWindow size={25} />
      <h2>Хадгалсан виджет</h2>
      <p>Draft-ууд зөвхөн энэ хөтөч дээр хадгалагдана. Kick болон OBS-той холбогдоогүй.</p>
      {drafts.length ? (
        <div className="kb-saved-widgets">
          {drafts.map(({ id, name, icon: Icon }) => (
            <Link className="button secondary" key={id} href={`/widgets/${id}`}>
              <Icon size={16} /> {name} <ArrowUpRight size={14} />
            </Link>
          ))}
        </div>
      ) : (
        <p>Энэ хөтөч дээр хадгалсан draft алга.</p>
      )}
      <Link className="button primary" href="/widgets">
        Widget Lab нээх <ArrowUpRight size={16} />
      </Link>
    </section>
  );
}
