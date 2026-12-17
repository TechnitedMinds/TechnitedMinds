import { FormEvent, useEffect, useState } from "react";
import emailjs from "@emailjs/browser";
import { emailConfig, studio } from "../content";

interface ContactModalProps {
  open: boolean;
  initialSubject: string;
  onClose: () => void;
}

export function ContactModal({ open, initialSubject, onClose }: ContactModalProps) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [title, setTitle] = useState(initialSubject || "New project inquiry");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState<{ text: string; state: "" | "success" | "error" }>({
    text: "",
    state: "",
  });

  useEffect(() => {
    if (open) {
      setTitle(initialSubject || "New project inquiry");
      setStatus({ text: "", state: "" });
    }
  }, [open, initialSubject]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    if (!form.checkValidity()) {
      form.reportValidity();
      setStatus({ text: "Check the highlighted fields and try again.", state: "error" });
      return;
    }

    const cleanTitle = title.trim() || "New project inquiry";
    const cleanName = name.trim();
    const cleanEmail = email.trim();
    const cleanMessage = message.trim();

    setLoading(true);
    setStatus({ text: "Sending signal...", state: "" });

    try {
      await emailjs.send(
        emailConfig.serviceId,
        emailConfig.templateId,
        {
          title: cleanTitle,
          name: cleanName,
          email: cleanEmail,
          reply_to: cleanEmail,
          message: cleanMessage,
        },
        { publicKey: emailConfig.publicKey },
      );

      setName("");
      setEmail("");
      setMessage("");
      setStatus({ text: "Inquiry sent. We will get back to you soon.", state: "success" });
    } catch (error) {
      console.error("EmailJS send failed:", error);
      setStatus({
        text: "Could not send right now. Try WhatsApp or email hello@technitedminds.com directly.",
        state: "error",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleWhatsApp = () => {
    const cleanTitle = title.trim() || "New project inquiry";
    const cleanName = name.trim();
    const cleanEmail = email.trim();
    const cleanMessage = message.trim();

    const text = [
      `Title: ${cleanTitle}`,
      cleanName ? `Name: ${cleanName}` : null,
      cleanEmail ? `Email: ${cleanEmail}` : null,
      `Message: ${cleanMessage || "Interested in working with Technited Minds."}`,
    ]
      .filter(Boolean)
      .join("\n");

    const whatsappUrl = `https://wa.me/${studio.whatsappNumber}?text=${encodeURIComponent(text)}`;
    window.open(whatsappUrl, "_blank", "noopener,noreferrer");
    setStatus({ text: "Opening WhatsApp with your inquiry message.", state: "success" });
  };

  return (
    <div className="tm-modal-overlay" role="dialog" aria-modal="true" aria-labelledby="inquiry-modal-title">
      <div className="tm-modal-backdrop" onClick={onClose} />
      <div className="tm-modal-panel">
        <div className="tm-modal-header">
          <div className="tm-modal-title-group">
            <span className="tm-modal-kicker">Direct Signal</span>
            <h2 id="inquiry-modal-title" className="tm-modal-title">
              Start a conversation with Technited Minds
            </h2>
          </div>
          <button type="button" className="tm-modal-close" onClick={onClose} aria-label="Close inquiry modal">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="tm-modal-body">
          <p className="tm-modal-lead">
            Share what you want to build, the platform you need, or request early access to Calibre, Adrish, or
            CardVault.
          </p>

          <div className="tm-quick-channels">
            <button type="button" className="tm-channel-btn is-whatsapp" onClick={handleWhatsApp}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <path d="M20.52 3.48A11.85 11.85 0 0 0 12.08 0C5.49 0 .13 5.36.13 11.95c0 2.1.55 4.16 1.6 5.97L0 24l6.23-1.64a11.94 11.94 0 0 0 5.85 1.49h.01c6.59 0 11.95-5.36 11.95-11.95 0-3.19-1.25-6.19-3.52-8.42ZM12.09 21.83h-.01a9.9 9.9 0 0 1-5.05-1.38l-.36-.21-3.69.97.99-3.6-.23-.37a9.86 9.86 0 0 1-1.51-5.29c0-5.46 4.45-9.9 9.91-9.9a9.84 9.84 0 0 1 7 2.9 9.84 9.84 0 0 1 2.9 6.99c-.01 5.45-4.45 9.89-9.95 9.89Zm5.43-7.41c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.95 1.17-.17.2-.35.22-.65.07-.3-.15-1.26-.46-2.4-1.48-.89-.79-1.49-1.77-1.66-2.07-.17-.3-.02-.46.13-.61.13-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.07-.15-.67-1.61-.92-2.2-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.79.37-.27.3-1.04 1.02-1.04 2.48 0 1.46 1.07 2.88 1.22 3.08.15.2 2.1 3.2 5.08 4.49.71.31 1.26.49 1.69.63.71.23 1.36.2 1.87.12.57-.08 1.76-.72 2.01-1.41.25-.7.25-1.29.17-1.41-.07-.14-.27-.21-.57-.36Z" />
              </svg>
              WhatsApp
            </button>
            <a href={`tel:${studio.phone}`} className="tm-channel-btn">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M2.25 6.75c0 8.28 6.72 15 15 15h2.25a2.25 2.25 0 0 0 2.25-2.25v-1.37c0-.52-.36-.98-.86-1.1l-4.43-1.1a1.13 1.13 0 0 0-1.17.38l-.97 1.18a1.13 1.13 0 0 1-1.21.34 12.04 12.04 0 0 1-6.94-6.94 1.13 1.13 0 0 1 .34-1.21l1.18-.97c.35-.29.5-.76.38-1.17L6.97 3.11a1.13 1.13 0 0 0-1.1-.86H4.5A2.25 2.25 0 0 0 2.25 4.5v2.25Z"
                />
              </svg>
              Call {studio.phoneDisplay}
            </a>
            <a href={`mailto:${studio.email}`} className="tm-channel-btn">
              {studio.email}
            </a>
          </div>

          <form className="tm-form" onSubmit={handleSubmit} noValidate>
            <div className="tm-form-row">
              <label className="tm-field">
                <span>Name</span>
                <input
                  type="text"
                  name="name"
                  autoComplete="name"
                  placeholder="Your name"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </label>

              <label className="tm-field">
                <span>Email</span>
                <input
                  type="email"
                  name="email"
                  autoComplete="email"
                  placeholder="you@example.com"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </label>
            </div>

            <label className="tm-field">
              <span>Subject</span>
              <input
                type="text"
                name="title"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
            </label>

            <label className="tm-field">
              <span>Message</span>
              <textarea
                name="message"
                rows={4}
                placeholder="A short note about the app, workflow, or product you want to create."
                value={message}
                onChange={(e) => setMessage(e.target.value)}
              />
            </label>

            <div className="tm-form-actions">
              <button type="submit" className="tm-submit-btn" disabled={loading} aria-busy={loading}>
                {loading ? "Sending..." : "Send Inquiry"}
              </button>
              {status.text && (
                <p className="tm-status" data-state={status.state || undefined} aria-live="polite">
                  {status.text}
                </p>
              )}
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
