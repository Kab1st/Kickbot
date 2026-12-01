import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Bot,
  Link2,
  LockKeyhole,
  LayoutDashboard,
  Search,
  LoaderCircle,
  LogOut,
  Pencil,
  Plus,
  Terminal,
  Timer,
  Trash2,
  Unplug,
  X,
} from "lucide-react";
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { Link, useParams } from "wouter";
import { SongRequests } from "../components/song-requests";
import { CommunityCreator } from "../components/community-creator";
import { Brand } from "../components/brand";
import { StudioDirectory, studioPath, studioTools } from "../components/studio-directory";
import { StudioLookup, StudioRanking, StudioWidgets } from "../components/studio-extras";
import "./studio-workspace.css";
import { useStudio, type StudioItem } from "../queries/studio";
import { studioAuth } from "../lib/studio-auth";
const fallback = "Үйлдэл амжилтгүй боллоо. Дахин оролдоно уу.";
const labels = { command: "Команд", timer: "Таймер" };
function failure(err: unknown) {
  return err instanceof Error && /[А-Яа-яӨөҮүЁё]/.test(err.message) ? err.message : fallback;
}
function Dialog({
  title,
  children,
  close,
}: {
  title: string;
  children: ReactNode;
  close: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);
  return (
    <dialog
      ref={ref}
      className="modal"
      aria-labelledby="studio-dialog"
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
    >
      <div className="modal-inner">
        <div className="modal-head">
          <h2 id="studio-dialog">{title}</h2>
          <button className="icon-button" onClick={close} aria-label="Хаах">
            <X size={18} />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}
export default function Studio() {
  const { section } = useParams<{ section?: string }>();
  const [legacySection, setLegacySection] = useState(() => location.hash.slice(1));
  useEffect(() => {
    const change = () => setLegacySection(location.hash.slice(1));
    window.addEventListener("hashchange", change);
    return () => window.removeEventListener("hashchange", change);
  }, []);
  const legacy = (
    {
      "bot-identity": "identity",
      commands: "commands",
      timers: "messages",
      giveaway: "giveaway",
    } as Record<string, string>
  )[legacySection];
  const tool = studioTools.find((item) => item.id === (section ?? legacy)) ?? studioTools[0];
  const selected = tool.id;
  const isOverview = selected === "overview";
  const main = useRef<HTMLElement>(null);
  function chooseSection() {
    setLegacySection("");
    if (window.matchMedia("(max-width: 760px)").matches)
      window.requestAnimationFrame(() => main.current?.scrollIntoView());
  }
  const session = studioAuth.useSession();
  const user = session.data?.user;
  const studio = useStudio(!!user);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState(() =>
    new URLSearchParams(location.search).get("bot") === "linked"
      ? "Ботын Kick бүртгэл холбогдлоо."
      : "",
  );
  useEffect(() => {
    const url = new URL(location.href);
    if (url.searchParams.has("bot")) {
      url.searchParams.delete("bot");
      history.replaceState(history.state, "", url);
    }
  }, []);
  const [error, setError] = useState(() => {
    const params = new URLSearchParams(location.search);
    switch (params.get("bot")) {
      case "same-account":
        return "Сувгийн эзэмшигчийн бүртгэлийг сонгосон байна. Kick дээр тусдаа ботын бүртгэлээр нэвтэрч, дахин оролдоорой.";
      case "cancelled":
        return "Ботын бүртгэлд зөвшөөрөл өгөөгүй байна.";
      case "failed":
        return "Ботын бүртгэл холбогдсонгүй. Studio-оос дахин эхлүүлнэ үү.";
    }
    return params.has("error")
      ? "Kick-ээр нэвтэрч чадсангүй. Developer тохиргоонд Redirect URL зөв эсэхийг шалгаад дахин оролдоно уу."
      : "";
  });
  async function changeSender(link: boolean) {
    setError("");
    setNotice("");
    try {
      if (link) {
        const { url } = await studio.startSender.mutateAsync(undefined);
        location.assign(url);
      } else {
        await studio.removeSender.mutateAsync(undefined);
        setNotice("Ботын тусдаа бүртгэл салгагдлаа. Сувгийн холболт хэвээр байна.");
      }
    } catch (e) {
      setError(failure(e));
    }
  }
  const [edit, setEdit] = useState<{ kind: StudioItem["kind"]; item?: StudioItem } | null>(null);
  const [deleting, setDeleting] = useState<StudioItem | null>(null);
  const [modalError, setModalError] = useState("");
  async function signIn() {
    setBusy(true);
    setError("");
    try {
      const { error } = await studioAuth.signIn.social({
        provider: "kick",
        callbackURL: `${location.origin}/studio`,
        errorCallbackURL: `${location.origin}/studio`,
      });
      if (error) throw error;
    } catch {
      setError(
        "Kick рүү шилжиж чадсангүй. Runable дээрх HTTPS хаягаар сайтаа нээгээд дахин оролдоно уу.",
      );
      setBusy(false);
    }
  }
  async function signOut() {
    setBusy(true);
    setError("");
    try {
      const { error } = await studioAuth.signOut();
      if (error) throw error;
      studio.clear();
    } catch {
      setError(fallback);
    } finally {
      setBusy(false);
    }
  }
  async function changeConnection(on: boolean) {
    setError("");
    setNotice("");
    try {
      if (on) {
        const { slug } = await studio.connect.mutateAsync(undefined);
        setNotice(`@${slug} суваг холбогдлоо.`);
      } else {
        const data = await studio.disconnect.mutateAsync(undefined);
        setNotice(
          data.subscriptionRemoved
            ? "Ботыг зогсоож, webhook бүртгэлийг салгалаа."
            : "Бот зогссон. Kick дээрх webhook бүртгэлийг арилгаж чадсангүй.",
        );
      }
    } catch (e) {
      setError(failure(e));
    }
  }
  const open = (kind: StudioItem["kind"], item?: StudioItem) => {
    setModalError("");
    setEdit({ kind, item });
  };
  async function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!edit) return;
    const form = new FormData(e.currentTarget);
    setModalError("");
    try {
      await studio.save.mutateAsync({
        id: edit.item?.id,
        kind: edit.kind,
        name: String(form.get("name")),
        message: String(form.get("message")),
        active: form.get("active") === "on",
        seconds: edit.kind === "timer" ? Number(form.get("seconds")) : 60,
      });
      setEdit(null);
    } catch (e) {
      setModalError(failure(e));
    }
  }
  async function remove() {
    if (!deleting) return;
    setModalError("");
    try {
      await studio.remove.mutateAsync({ id: deleting.id });
      setDeleting(null);
    } catch (e) {
      setModalError(failure(e));
    }
  }
  const status = studio.state.data;
  const channel = status?.channel;
  const pending = studio.connect.isPending || studio.disconnect.isPending;
  const showLoading = session.isPending || (user && studio.state.isPending);
  const SectionIcon = tool.icon;
  return (
    <div className="dashboard real-studio kb-studio">
      <header className="kb-studio-header">
        <Brand />
        <div className="kb-studio-crumb">
          <LayoutDashboard size={15} /> Studio <span>/</span> {tool.name}
        </div>
        <div className="kb-studio-header-right">
          <Link href="/viewer" className="kb-studio-viewer">
            <Search size={16} /> Viewer
          </Link>
          <Link href="/dashboard" className="button secondary" aria-label="Dashboard руу буцах">
            <ArrowLeft size={16} />
            <span>Dashboard</span>
          </Link>
          {user && (
            <button
              className="button secondary"
              onClick={signOut}
              disabled={busy}
              aria-label="Гарах"
            >
              <LogOut size={16} />
              <span>Гарах</span>
            </button>
          )}
        </div>
      </header>
      <div className="kb-studio-layout">
        <StudioDirectory selected={selected} onChoose={chooseSection} />
        <main className="kb-studio-main" id="kb-studio-content" ref={main} tabIndex={-1}>
          <div className="kb-studio-page-title">
            <div className="kb-studio-page-icon">
              <SectionIcon size={26} />
            </div>
            <div>
              <div className="section-kicker">
                <span /> {isOverview ? "CREATOR WORKSPACE" : "KABBOT / STUDIO"}
              </div>
              <h1>{tool.name}</h1>
              <p>{tool.detail}</p>
            </div>
          </div>
          {error && (
            <p className="studio-banner form-error" role="alert">
              {error}
            </p>
          )}
          {notice && <output className="studio-banner studio-notice">{notice}</output>}
          {tool.status === "planned" ? (
            <section className="kb-studio-card kb-studio-planned">
              <LockKeyhole size={24} />
              <div>
                <span>ХИЙГДЭЭГҮЙ</span>
                <h2>{tool.name}</h2>
                <p>{tool.detail} Энэ хэрэгсэл одоогоор ажиллахгүй.</p>
              </div>
              <Link href="/studio" className="button secondary" onClick={chooseSection}>
                Dashboard <ArrowRight size={16} />
              </Link>
            </section>
          ) : selected === "widgets" ? (
            <StudioWidgets />
          ) : selected === "user-lookup" ? (
            <StudioLookup />
          ) : showLoading ? (
            <output className="items-panel studio-pad">
              <LoaderCircle size={19} /> Уншиж байна…
            </output>
          ) : !user ? (
            <section className="kb-studio-signin">
              <div className="feature-icon">
                <Bot size={24} />
              </div>
              <div className="section-kicker">
                <span /> BOT SETUP
              </div>
              <h2>
                Kick сувгаа <em>холбоорой.</em>
              </h2>
              <p>
                Kick-ийн зөвшөөрлийн цонхоор нэвтэрнэ. Kabbot таны Kick нууц үг, стримийн түлхүүрийг
                авахгүй.
              </p>
              <div className="studio-actions">
                <button className="button primary" onClick={signIn} disabled={busy}>
                  {busy ? <LoaderCircle size={17} /> : <ArrowUpRight size={17} />} Kick-ээр нэвтрэх
                </button>
                <Link className="button secondary" to="/demo">
                  Демо турших <ArrowRight size={16} />
                </Link>
              </div>
            </section>
          ) : studio.state.isError ? (
            <div className="items-panel studio-pad">
              <p role="alert">Самбарыг уншиж чадсангүй.</p>
              <button onClick={() => studio.state.refetch()} className="button secondary">
                Дахин оролдох
              </button>
            </div>
          ) : (
            <>
              {(isOverview || selected === "profile") && (
                <section className="items-panel studio-connection">
                  <div className="feature-icon">
                    <Link2 size={21} />
                  </div>
                  <div>
                    {selected === "profile" && <small>Kick бүртгэл: {user.name}</small>}
                    <h2>{channel?.slug ? `@${channel.slug}` : "Суваг холбоогүй"}</h2>
                    <p>
                      {channel?.active
                        ? "Чат командыг сонсож байна. Таймер зөвхөн шууд эфирийн үеэр мессеж илгээнэ."
                        : "Ботыг зөвхөн өөрийн Kick сувагтаа холбоно."}
                    </p>
                    {status?.pilot && (
                      <small>Хаалттай туршилт · Зөвхөн зөвшөөрсөн суваг холбогдоно.</small>
                    )}
                    {channel?.lastError && (
                      <p className="form-error">
                        {channel.lastError}
                        {channel.errorAt
                          ? ` (${new Date(channel.errorAt).toLocaleString("mn-MN")})`
                          : ""}
                      </p>
                    )}
                  </div>
                  <div className="studio-actions">
                    <button
                      className={`button ${channel?.active ? "secondary" : "primary"}`}
                      onClick={() => changeConnection(!channel?.active)}
                      disabled={pending}
                    >
                      {pending ? (
                        <LoaderCircle size={17} />
                      ) : channel?.active ? (
                        <Unplug size={17} />
                      ) : (
                        <Link2 size={17} />
                      )}{" "}
                      {channel?.active ? "Салгах" : "Суваг холбох"}
                    </button>
                    {channel?.active && channel.lastError && (
                      <button
                        className="button secondary"
                        onClick={() => changeConnection(true)}
                        disabled={pending}
                      >
                        Холболт сэргээх
                      </button>
                    )}
                  </div>
                </section>
              )}
              {isOverview && (
                <div className="kb-studio-shortcuts">
                  {["identity", "commands", "song-requests", "giveaway"].map((id) => {
                    const shortcut = studioTools.find((entry) => entry.id === id)!;
                    const Icon = shortcut.icon;
                    return (
                      <Link key={id} href={studioPath(id)} onClick={chooseSection}>
                        <Icon size={20} />
                        <b>{shortcut.name}</b>
                        <ArrowUpRight size={15} />
                      </Link>
                    );
                  })}
                </div>
              )}
              {selected === "identity" && (
                <section id="bot-identity" className="items-panel studio-connection">
                  <div className="feature-icon">
                    <Bot size={21} />
                  </div>
                  <div>
                    <h2>
                      {status?.sender ? `Чат бичигч: ${status.sender.name}` : "Ботын Kick бүртгэл"}
                    </h2>
                    {status?.sender ? (
                      <p>Команд, таймерын мессеж энэ Kick бүртгэлийн нэрээр гарна.</p>
                    ) : (
                      <p>
                        {channel?.active
                          ? "Kick дээр тусдаа ботын бүртгэлээр нэвтэрч, буцаж ирээд «Бот холбох» дээр дарна. Studio-оос гарах хэрэггүй."
                          : "Ботын бүртгэлд зөвшөөрөл өгөхийн өмнө дээрх «Суваг холбох» товчийг дарна уу."}
                      </p>
                    )}
                  </div>
                  <div className="studio-actions">
                    <a
                      className="button secondary"
                      href="https://kick.com/"
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      <ArrowUpRight size={17} /> Ботын бүртгэлээр нэвтрэх
                    </a>
                    <button
                      className={`button ${status?.sender ? "secondary" : "primary"}`}
                      disabled={
                        !channel?.active ||
                        studio.startSender.isPending ||
                        studio.removeSender.isPending
                      }
                      onClick={() => void changeSender(true)}
                    >
                      {studio.startSender.isPending ? (
                        <LoaderCircle size={17} />
                      ) : (
                        <Link2 size={17} />
                      )}{" "}
                      {status?.sender ? "Дахин холбох" : "Бот холбох"}
                    </button>
                    {status?.sender && (
                      <button
                        className="button secondary"
                        disabled={studio.removeSender.isPending || studio.startSender.isPending}
                        onClick={() => void changeSender(false)}
                      >
                        <Unplug size={17} /> Бот салгах
                      </button>
                    )}
                  </div>
                </section>
              )}
              {selected === "song-requests" && <SongRequests key={user.id} ownerId={user.id} />}
              {selected === "giveaway" && <CommunityCreator channelActive={!!channel?.active} />}
              {selected === "stats" && <StudioRanking active={!!channel?.active} />}
              {(["command", "timer"] as const)
                .filter((kind) => selected === (kind === "command" ? "commands" : "messages"))
                .map((kind) => {
                  const items = status?.items.filter((i) => i.kind === kind) ?? [];
                  const Icon = kind === "command" ? Terminal : Timer;
                  return (
                    <section
                      className="studio-list"
                      id={kind === "command" ? "commands" : "timers"}
                      key={kind}
                    >
                      <div className="studio-list-head">
                        <div>
                          <h2>{kind === "command" ? "Чат командууд" : "Автомат мессеж"}</h2>
                          <p>
                            {kind === "command"
                              ? "Жишээ нь !hello → Стримд тавтай морил!"
                              : "Давтамж: 60–3600 секунд."}
                          </p>
                        </div>
                        <button className="button primary" onClick={() => open(kind)}>
                          <Plus size={17} /> {labels[kind]} нэмэх
                        </button>
                      </div>
                      <div className="items-panel">
                        {items.length ? (
                          items.map((item) => (
                            <div className="item-row" key={item.id}>
                              <span className="feature-icon">
                                <Icon size={18} />
                              </span>
                              <div className="item-text">
                                <b className={kind === "command" ? "mono" : ""}>{item.name}</b>
                                <span>{item.message}</span>
                                <small>
                                  {item.active ? "Идэвхтэй" : "Унтраалттай"}
                                  {kind === "timer" ? ` · ${item.seconds} сек тутам` : ""}
                                </small>
                              </div>
                              <div className="item-actions">
                                <button
                                  className="icon-button"
                                  aria-label={`${item.name} засах`}
                                  onClick={() => open(kind, item)}
                                >
                                  <Pencil size={17} />
                                </button>
                                <button
                                  className="icon-button danger-icon"
                                  aria-label={`${item.name} устгах`}
                                  onClick={() => {
                                    setModalError("");
                                    setDeleting(item);
                                  }}
                                >
                                  <Trash2 size={17} />
                                </button>
                              </div>
                            </div>
                          ))
                        ) : (
                          <p className="empty-state">Одоогоор тохиргоо алга.</p>
                        )}
                      </div>
                    </section>
                  );
                })}
            </>
          )}
        </main>
      </div>
      {edit && (
        <Dialog
          title={edit.item ? "Тохиргоо засах" : `${labels[edit.kind]} нэмэх`}
          close={() => {
            if (!studio.save.isPending) setEdit(null);
          }}
        >
          <form className="edit-form" onSubmit={save}>
            <label>
              Нэр
              <input
                aria-label="Нэр"
                name="name"
                required
                maxLength={edit.kind === "command" ? 33 : 60}
                defaultValue={edit.item?.name}
                placeholder={edit.kind === "command" ? "!hello" : "Тавтай морил"}
              />
            </label>
            <label>
              Мессеж
              <textarea
                required
                aria-label="Мессеж"
                name="message"
                maxLength={400}
                defaultValue={edit.item?.message}
              />
            </label>
            {edit.kind === "timer" && (
              <label>
                Давтамж (секунд)
                <input
                  required
                  aria-label="Давтамж (секунд)"
                  name="seconds"
                  type="number"
                  min={60}
                  max={3600}
                  defaultValue={edit.item?.seconds ?? 120}
                />
              </label>
            )}
            <label className="studio-checkbox">
              <input
                type="checkbox"
                aria-label="Идэвхтэй"
                name="active"
                defaultChecked={edit.item?.active ?? true}
              />{" "}
              Идэвхтэй
            </label>
            {modalError && (
              <p className="form-error" role="alert">
                {modalError}
              </p>
            )}
            <div className="modal-actions">
              <button className="button primary" disabled={studio.save.isPending}>
                {studio.save.isPending ? "Хадгалж байна…" : "Хадгалах"}
              </button>
            </div>
          </form>
        </Dialog>
      )}
      {deleting && (
        <Dialog
          title="Устгах уу?"
          close={() => {
            if (!studio.remove.isPending) setDeleting(null);
          }}
        >
          <p className="modal-description">«{deleting.name}» тохиргоог устгана.</p>
          {modalError && (
            <p className="form-error" role="alert">
              {modalError}
            </p>
          )}
          <div className="modal-actions">
            <button className="button danger" onClick={remove} disabled={studio.remove.isPending}>
              Устгах
            </button>
          </div>
        </Dialog>
      )}
    </div>
  );
}
