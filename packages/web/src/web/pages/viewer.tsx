import {
  ArrowUpRight,
  Check,
  CircleAlert,
  Gamepad2,
  Gift,
  Link2,
  LoaderCircle,
  Radio,
  Search,
  Trophy,
  UserRound,
} from "lucide-react";
import { useState, type FormEvent } from "react";
import { Link, useLocation, useParams } from "wouter";
import { Brand } from "../components/brand";
import { useViewerCommunity } from "../queries/community";
import { useCreatorProfile } from "../queries/creators";
import "./portal.css";

const valid = /^[a-z0-9_-]{1,25}$/i;
function cleanSlug(input: string) {
  const value = input.trim().replace(/^@/, "");
  if (valid.test(value)) return value.toLowerCase();
  try {
    const url = new URL(/^https?:\/\//i.test(value) ? value : `https://${value}`);
    if (
      !/^https?:$/.test(url.protocol) ||
      !["kick.com", "www.kick.com"].includes(url.host.toLowerCase()) ||
      url.username ||
      url.password
    )
      return "";
    const name = url.pathname.match(/^\/([a-z0-9_-]{1,25})(?:\/)?$/i)?.[1];
    return name?.toLowerCase() ?? "";
  } catch {
    return "";
  }
}
function ViewerSearch({ slug }: { slug: string }) {
  const [, navigate] = useLocation();
  const [input, setInput] = useState(slug);
  const [bad, setBad] = useState(false);
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const value = cleanSlug(input);
    setBad(!value);
    if (value) {
      setInput(value);
      navigate(`/viewer/${value}`);
    }
  }
  return (
    <form className="kb-viewer-form" onSubmit={submit} noValidate>
      <label htmlFor="kb-viewer-search">Kick сувгийн нэр эсвэл линк</label>
      <div>
        <Search size={19} />
        <input
          id="kb-viewer-search"
          aria-label="Kick сувгийн нэр эсвэл линк"
          type="search"
          placeholder="Жишээ: lexor2k эсвэл kick.com/lexor2k"
          value={input}
          onChange={(event) => {
            setInput(event.target.value);
            setBad(false);
          }}
          maxLength={240}
          aria-invalid={bad}
          aria-describedby={bad ? "kb-search-error" : undefined}
        />
        <button className="button primary" type="submit">
          Хайх <Search size={16} />
        </button>
      </div>
      {bad && (
        <p role="alert" id="kb-search-error">
          Kick сувгийн нэр эсвэл kick.com/нэр хэлбэрийн линк оруулна уу.
        </p>
      )}
    </form>
  );
}
function PublicLinks({ slug }: { slug: string }) {
  const { data, isPending, isError } = useViewerCommunity(slug);
  return (
    <nav className="kb-profile-tabs" aria-label="Сувгийн хэсгүүд">
      <span className="is-active" aria-current="page">
        <UserRound size={16} /> Profile
      </span>
      {data ? (
        <>
          <Link href={`/community/${slug}#leaderboard`}>
            <Trophy size={16} /> Ranking
          </Link>
          <Link href={`/community/${slug}#viewer-giveaway`}>
            <Gift size={16} /> Giveaway
          </Link>
        </>
      ) : (
        <small>
          {isPending
            ? "Community шалгаж байна…"
            : isError
              ? "Kabbot community-г шалгаж чадсангүй"
              : "Kabbot community нээлтгүй"}
        </small>
      )}
    </nav>
  );
}
function CreatorResult({ slug }: { slug: string }) {
  const { data, error, isPending, isError, refetch, isFetching } = useCreatorProfile(slug);
  const [copied, setCopied] = useState<"yes" | "no" | null>(null);
  if (isPending)
    return (
      <output className="kb-viewer-state">
        <LoaderCircle size={22} className="kb-spin" /> Kick-ээс сувгийн мэдээлэл авч байна…
      </output>
    );
  if (isError)
    return (
      <div className="kb-viewer-state" role="alert">
        <CircleAlert size={22} />
        <span>
          {error instanceof Error && /[А-Яа-я]/.test(error.message)
            ? error.message
            : "Kick-ээс мэдээлэл авч чадсангүй."}
        </span>
        <button className="button secondary" disabled={isFetching} onClick={() => void refetch()}>
          Дахин оролдох
        </button>
      </div>
    );
  if (!data)
    return (
      <output className="kb-viewer-state">
        <Search size={22} />
        <span>
          <b>@{slug}</b> нэртэй Kick суваг олдсонгүй. Нэр, линкээ шалгаарай.
        </span>
      </output>
    );
  const kickUrl = `https://kick.com/${data.slug}`;
  async function copy() {
    try {
      await navigator.clipboard.writeText(`${location.origin}/viewer/${slug}`);
      setCopied("yes");
    } catch {
      setCopied("no");
    }
  }
  return (
    <article className="kb-creator-profile" aria-label="Kick сувгийн профайл">
      <div className="kb-profile-hero">
        {data.banner && (
          <img
            className="kb-profile-banner"
            src={data.banner}
            alt=""
            referrerPolicy="no-referrer"
            onError={(e) => {
              e.currentTarget.hidden = true;
            }}
          />
        )}
        <div className="kb-profile-wash" />
        <div className="kb-profile-source">
          <span /> KICK / CHANNEL PROFILE
        </div>
        <div className="kb-profile-identity">
          <div className="kb-avatar">
            <UserRound size={30} />
            {data.avatar && (
              <img
                src={data.avatar}
                alt=""
                referrerPolicy="no-referrer"
                onError={(e) => {
                  e.currentTarget.hidden = true;
                }}
              />
            )}
          </div>
          <div className="kb-name">
            <h2>{data.name}</h2>
            <span>
              @{data.slug}
              {data.category ? ` · ${data.category}` : ""}
            </span>
          </div>
          <div className="kb-profile-actions">
            <a className="button primary" href={kickUrl} target="_blank" rel="noreferrer">
              Kick дээр үзэх <ArrowUpRight size={16} />
            </a>
            <button className="button secondary" onClick={() => void copy()}>
              {copied === "yes" ? <Check size={15} /> : <Link2 size={15} />}{" "}
              {copied === "yes" ? "Хуулсан" : "Линк хуулах"}
            </button>
          </div>
        </div>
      </div>
      {copied === "no" && (
        <output className="kb-copy-error">
          Линк хуулах боломжгүй байна. Хөтчийн хаягийг хуулж болно.
        </output>
      )}
      <PublicLinks slug={data.slug} />
      <div className="kb-profile-grid">
        <section className="kb-profile-info">
          <div className="kb-portal-label">СУВГИЙН ТУХАЙ</div>
          <h3>{data.name}</h3>
          <p>{data.description ?? "Kick дээр сувгийн тайлбар оруулаагүй байна."}</p>
        </section>
        <section className="kb-profile-info kb-stream-info">
          <div className="kb-portal-label">
            <Radio size={15} /> СТРИМИЙН МЭДЭЭЛЭЛ
          </div>
          <div className="kb-stream-meta">
            {data.live !== null && (
              <span className={data.live ? "is-live" : ""}>
                <i />
                {data.live ? "LIVE" : "OFFLINE"}
              </span>
            )}
            {data.viewers !== null && <span>{data.viewers.toLocaleString("mn")} үзэгч</span>}
          </div>
          {data.title && <h3>{data.title}</h3>}
          {data.category && (
            <div className="kb-category">
              {data.categoryImage ? (
                <img
                  src={data.categoryImage}
                  alt=""
                  referrerPolicy="no-referrer"
                  onError={(e) => {
                    e.currentTarget.hidden = true;
                  }}
                />
              ) : (
                <Gamepad2 size={20} />
              )}
              <span>{data.category}</span>
            </div>
          )}
          {!data.title && !data.category && <p>Стримийн гарчиг, ангилал алга.</p>}
        </section>
      </div>
    </article>
  );
}
export default function Viewer() {
  const { slug = "" } = useParams<{ slug?: string }>();
  return (
    <div className="kb-viewer">
      <header className="kb-portal-top">
        <div className="kb-portal-wrap">
          <Brand />
          <Link href="/dashboard" className="button secondary">
            Dashboard <ArrowUpRight size={15} />
          </Link>
        </div>
      </header>
      <main className="kb-portal-wrap kb-viewer-main">
        <div className="kb-viewer-intro">
          <div className="kb-portal-label">
            <span /> KABBOT / VIEWER
          </div>
          <h1>
            Стримерээ <em>олоорой.</em>
          </h1>
          <p>Kick сувгийн мэдээлэл. Нэвтрэх шаардлагагүй.</p>
        </div>
        <ViewerSearch key={`search:${slug}`} slug={slug} />
        {slug ? (
          valid.test(slug) ? (
            <CreatorResult key={`profile:${slug}`} slug={slug.toLowerCase()} />
          ) : (
            <p role="alert" className="kb-viewer-state">
              Kick сувгийн нэр буруу байна.
            </p>
          )
        ) : (
          <div className="kb-viewer-empty">
            <div>
              <Search size={26} />
            </div>
            <h2>Kick сувгаа хай</h2>
            <p>Нэрийг нь яг бичих эсвэл Kick линкийг нь хуулж оруулна.</p>
          </div>
        )}
      </main>
      <footer className="kb-portal-wrap kb-gate-footer">
        <span>СУВГИЙН МЭДЭЭЛЛИЙН ЭХ СУРВАЛЖ: KICK</span>
        <Link href="/studio">
          Creator Studio <ArrowUpRight size={13} />
        </Link>
      </footer>
    </div>
  );
}
