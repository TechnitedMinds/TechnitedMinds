import { useCallback, useEffect, useRef, useState } from "react";
import { ContactModal } from "../components/ContactModal";
import { LegalDoc, LegalModal } from "../components/LegalModal";
import { contact, more, products, studio } from "../content";

const SECTIONS = [...products.map((p) => p.name), more.title, "Contact"];
const outside = { target: "_blank", rel: "noopener noreferrer" };

function parseLegalHash(hash: string): LegalDoc {
  const clean = hash.replace(/^#/, "");
  if (clean === "privacy-policy" || clean === "terms") return clean;
  return null;
}

/**
 * Plain HTML typography and semantic sections overlaid on a Three.js 3D sea of keycaps.
 * Includes synchronized procedural sound effects, rich capability pills, and modals.
 */
export default function KeyboardPage() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [run, setRun] = useState({ id: 0, stop: undefined as number | undefined });
  const [inquiryOpen, setInquiryOpen] = useState(false);
  const [inquirySubject, setInquirySubject] = useState("New project inquiry");
  const [legalDoc, setLegalDoc] = useState<LegalDoc>(() => parseLegalHash(window.location.hash));

  const openInquiry = useCallback((subject = "New project inquiry") => {
    setInquirySubject(subject);
    setInquiryOpen(true);
  }, []);

  const closeInquiry = useCallback(() => {
    setInquiryOpen(false);
  }, []);

  const openLegal = useCallback((doc: Exclude<LegalDoc, null>) => {
    window.location.hash = doc;
    setLegalDoc(doc);
  }, []);

  const closeLegal = useCallback(() => {
    setLegalDoc(null);
    if (parseLegalHash(window.location.hash)) {
      history.pushState("", document.title, window.location.pathname + window.location.search);
    }
  }, []);

  useEffect(() => {
    const onHash = () => setLegalDoc(parseLegalHash(window.location.hash));
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);

  useEffect(() => {
    const active = inquiryOpen || legalDoc !== null;
    document.body.classList.toggle("modal-open", active);
    return () => document.body.classList.remove("modal-open");
  }, [inquiryOpen, legalDoc]);

  useEffect(() => {
    const life = new AbortController();
    import("../circuit/scene")
      .then(({ startScene }) =>
        startScene({
          canvas: canvas.current!,
          signal: life.signal,
          stop: run.stop,
          onReshape: (stop) => setRun((r) => ({ id: r.id + 1, stop })),
        }),
      )
      .catch((error) => {
        if (life.signal.aborted) return;
        console.warn("Showing the page without 3D.", error);
        document.body.classList.remove("live");
        document.body.classList.add("ready");
      });
    return () => life.abort();
  }, [run]);

  return (
    <>
      <canvas key={run.id} ref={canvas} id="gl" aria-hidden="true" />
      <div id="veil" />
      <div id="load" />

      <header>
        <a href="#hero" id="home" className="brand-link" aria-label={`${studio.name}, home`}>
          <img src="/logo.png" alt="" className="brand-mark" width="24" height="24" />
          <b>{studio.name}</b>
        </a>
        <nav aria-label="Profiles">
          <a href={studio.github} {...outside}>
            GitHub
          </a>
          <a href={studio.twitter} {...outside}>
            X
          </a>
          <a href={studio.linkedin} {...outside}>
            LinkedIn
          </a>
        </nav>
      </header>

      <main>
        <section id="hero">
          <div className="pin">
            <span className="eyebrow">Technited Minds · Founded by Adarsh Sahu</span>
            <h1>
              {studio.headline[0]}
              <br />
              {studio.headline[1]}
            </h1>
            <p className="hero-sub">{studio.subline}</p>
            <button type="button" className="go" onClick={() => openInquiry("New project inquiry")}>
              Contact Studio
            </button>
          </div>
        </section>

        {products.map((p) => (
          <section key={p.id}>
            <div className="pin">
              <span className={`eyebrow${p.highlight ? " is-highlight" : ""}`}>{p.tag}</span>
              <h2>{p.name}</h2>
              <div className="swap">
                {p.lines.map((line, i) => (
                  <p key={line} id={`${p.id}-${i}`}>
                    {line}
                  </p>
                ))}
              </div>
              <div className="spec-row" aria-label={`${p.name} capabilities`}>
                {p.specs.map((spec) => (
                  <span key={spec} className="spec-chip">
                    {spec}
                  </span>
                ))}
              </div>
              {p.href ? (
                <a className="go" href={p.href} {...outside}>
                  {p.action}
                </a>
              ) : (
                <button
                  type="button"
                  className="go"
                  onClick={() => openInquiry(p.inquirySubject || `Inquiry — ${p.name}`)}
                >
                  {p.action}
                </button>
              )}
            </div>
          </section>
        ))}

        <section>
          <div className="pin">
            <span className="eyebrow">Studio Products &amp; Founder</span>
            <h2>{more.title}</h2>
            <ul id="list">
              {more.items.map((item, i) => (
                <li key={item.name}>
                  {item.href ? (
                    <a href={item.href} {...outside} data-i={i}>
                      {item.name}
                      <span>{item.note}</span>
                    </a>
                  ) : (
                    <button type="button" data-i={i}>
                      {item.name}
                      <span>{item.note}</span>
                    </button>
                  )}
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className="end" id="contact">
          <div className="pin">
            <span className="eyebrow">Direct Signal</span>
            <h2>{contact.title}</h2>
            <p>{contact.text}</p>
            <button type="button" className="go" onClick={() => openInquiry("New project inquiry")}>
              Send Inquiry
            </button>
            <div className="end-links" aria-label="Contact and legal links">
              <a href={`mailto:${studio.email}`}>{studio.email}</a>
              <span className="dot">·</span>
              <a href={`https://wa.me/${studio.whatsappNumber}`} {...outside}>
                WhatsApp
              </a>
              <span className="dot">·</span>
              <button type="button" onClick={() => openLegal("privacy-policy")}>
                Privacy Policy
              </button>
              <span className="dot">·</span>
              <button type="button" onClick={() => openLegal("terms")}>
                Terms
              </button>
            </div>
          </div>
        </section>
      </main>

      <div id="say" />

      <nav id="jump" aria-label="Sections">
        {SECTIONS.map((name, i) => (
          <button type="button" key={name} data-j={i + 1}>
            {name}
          </button>
        ))}
      </nav>

      <input
        id="word"
        aria-label="Type a word for the keys to spell"
        maxLength={9}
        autoComplete="off"
        autoCapitalize="characters"
        spellCheck={false}
      />

      <ContactModal open={inquiryOpen} initialSubject={inquirySubject} onClose={closeInquiry} />
      <LegalModal doc={legalDoc} onClose={closeLegal} />
    </>
  );
}
