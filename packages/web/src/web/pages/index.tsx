import { ArrowRight, ArrowUpRight, Clapperboard, Search, Zap } from "lucide-react";
import { Link } from "wouter";
import { Brand } from "../components/brand";
import { useSiteContent } from "../queries/content";
import "./portal.css";

export default function Index() {
  const preview = new URLSearchParams(window.location.search).get("preview") === "1";
  const landing = useSiteContent(preview).landing;
  return (
    <div className="kb-gate">
      <header className="kb-portal-top">
        <div className="kb-portal-wrap">
          <Brand />
          <a href="https://kick.com/" target="_blank" rel="noreferrer" className="kb-header-link">
            Kick.com <ArrowUpRight size={15} />
          </a>
        </div>
      </header>
      <main className="kb-portal-wrap kb-gate-main">
        <section className="kb-gate-hero" aria-labelledby="gate-title">
          <div className="kb-gate-copy">
            <div className="eyebrow-pill">
              <Zap size={13} fill="currentColor" /> {landing.eyebrow}
            </div>
            <h1 id="gate-title">
              {landing.title.split("\n").map((line, i) => (
                <span key={i}>
                  {i > 0 && <br />}
                  {line}
                </span>
              ))}
            </h1>
            <p>{landing.subtitle}</p>
          </div>
          <div className="kb-gate-art" aria-hidden="true">
            <span className="kb-gate-art-label">KABBOT / ACCESS POINT</span>
            <i />
            <i />
            <i />
            <img src="/images/kabbot.webp" alt="" width="674" height="619" fetchPriority="high" />
            <span className="kb-gate-art-coord">// KICK CONNECTED</span>
          </div>
        </section>
        <section className="kb-gate-choices" aria-label="Kabbot ашиглах хоёр зам">
          <Link href="/studio" className="kb-gate-card is-creator">
            <div className="kb-gate-card-top">
              <span>
                <Clapperboard size={22} />
              </span>
              <small>01 / CREATOR</small>
            </div>
            <h2>Creator Studio</h2>
            <p>Kick сувгаа холбож, бот, команд, автомат мессеж болон giveaway-гаа удирд.</p>
            <b>
              Studio нээх <ArrowRight size={18} />
            </b>
          </Link>
          <Link href="/viewer" className="kb-gate-card">
            <div className="kb-gate-card-top">
              <span>
                <Search size={22} />
              </span>
              <small>02 / VIEWER</small>
            </div>
            <h2>Viewer</h2>
            <p>
              Kick стримерээ нэр эсвэл линкээр нь олж, сувгийн мэдээлэл болон нээлттэй чансааг хар.
            </p>
            <b>
              Стример хайх <ArrowRight size={18} />
            </b>
          </Link>
        </section>
      </main>
      <footer className="kb-gate-footer kb-portal-wrap">
        <span>KABBOT / KICK-Д ЗОРИУЛСАН БИЕ ДААСАН ТӨСӨЛ</span>
        <Link href="/demo">
          Демо орчин <ArrowUpRight size={13} />
        </Link>
      </footer>
    </div>
  );
}
