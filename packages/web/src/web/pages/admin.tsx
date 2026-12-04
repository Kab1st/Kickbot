import { Eye, Send, Save } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { Link } from "wouter";
import { Brand } from "../components/brand";
import { contentLimits, type SiteContent } from "../../api/content-schema";
import { useContentAdmin } from "../queries/content";
import "./admin.css";

type Field = { section: "landing" | "dashboard"; key: string; label: string; long?: boolean };
const fields: Field[] = [
  { section: "landing", key: "eyebrow", label: "Нүүр: дээд жижиг текст" },
  { section: "landing", key: "title", label: "Нүүр: гарчиг (мөр шилжүүлэх бол Enter)", long: true },
  { section: "landing", key: "subtitle", label: "Нүүр: дэд текст", long: true },
  { section: "dashboard", key: "eyebrow", label: "Самбар: дээд жижиг текст" },
  { section: "dashboard", key: "title", label: "Самбар: гарчиг" },
  { section: "dashboard", key: "description", label: "Самбар: тайлбар", long: true },
];
const limitFor = (key: string) =>
  contentLimits[key as keyof typeof contentLimits] ?? contentLimits.title;

export default function Admin() {
  const { me, draft, saveDraft, publish } = useContentAdmin(true);
  const [form, setForm] = useState<SiteContent | null>(null);
  const [frame, setFrame] = useState(0);
  const [status, setStatus] = useState("");

  useEffect(() => {
    if (draft.data && !form) setForm(draft.data);
  }, [draft.data, form]);

  if (me.isPending) return <output className="adm-msg">Уншиж байна…</output>;
  if (!me.data?.isAdmin)
    return (
      <div className="adm-msg">
        <p>Энэ хуудас зөвхөн админд нээлттэй.</p>
        <Link to="/">Нүүр хуудас руу</Link>
      </div>
    );
  if (!form) return <output className="adm-msg">Ноорог ачаалж байна…</output>;

  const set = (section: Field["section"], key: string, value: string) =>
    setForm({ ...form, [section]: { ...form[section], [key]: value } });

  const save = async (event: FormEvent) => {
    event.preventDefault();
    setStatus("");
    try {
      await saveDraft.mutateAsync(form);
      setFrame((n) => n + 1);
      setStatus("Ноорог хадгалагдлаа. Урьдчилан харж болно.");
    } catch {
      setStatus("Хадгалах үед алдаа гарлаа.");
    }
  };

  const doPublish = async () => {
    setStatus("");
    try {
      await publish.mutateAsync(undefined);
      setStatus("Нийтлэгдлээ. Сайт дээр шууд харагдана.");
    } catch {
      setStatus("Нийтлэх үед алдаа гарлаа.");
    }
  };

  return (
    <div className="adm">
      <header className="adm-top">
        <Brand />
        <span className="adm-badge">Админ</span>
      </header>
      <main className="adm-main">
        <form className="adm-form" onSubmit={save}>
          <h1>Сайтын текст</h1>
          <p className="adm-hint">
            Эхлээд хадгалж урьдчилан хар. Дараа нь “Нийтлэх” дарснаар сайт дээр шууд гарна.
          </p>
          {fields.map((f) => {
            const id = `${f.section}-${f.key}`;
            const value = (form[f.section] as Record<string, string>)[f.key];
            return (
              <div key={id} className="adm-field">
                <label htmlFor={id}>{f.label}</label>
                {f.long ? (
                  <textarea
                    id={id}
                    aria-label={f.label}
                    value={value}
                    maxLength={limitFor(f.key)}
                    rows={3}
                    onChange={(e) => set(f.section, f.key, e.target.value)}
                  />
                ) : (
                  <input
                    id={id}
                    aria-label={f.label}
                    value={value}
                    maxLength={limitFor(f.key)}
                    onChange={(e) => set(f.section, f.key, e.target.value)}
                  />
                )}
              </div>
            );
          })}
          <div className="adm-actions">
            <button type="submit" className="adm-btn" disabled={saveDraft.isPending}>
              <Save size={16} /> Ноорог хадгалах
            </button>
            <button
              type="button"
              className="adm-btn primary"
              onClick={doPublish}
              disabled={publish.isPending || saveDraft.isPending}
            >
              <Send size={16} /> Нийтлэх
            </button>
          </div>
          {status && <output className="adm-status">{status}</output>}
        </form>

        <section className="adm-preview" aria-label="Урьдчилан харах">
          <div className="adm-preview-head">
            <Eye size={16} /> Ноорог харагдац
          </div>
          <iframe key={`l${frame}`} title="Нүүр" src="/?preview=1" />
          <iframe key={`d${frame}`} title="Самбар" src="/demo?preview=1" />
        </section>
      </main>
    </div>
  );
}
