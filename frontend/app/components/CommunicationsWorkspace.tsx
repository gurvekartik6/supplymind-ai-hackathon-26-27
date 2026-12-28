"use client";

import { useCallback, useEffect, useState } from "react";

type Row = Record<string, unknown>;
type Request = (path: string, data?: unknown) => Promise<unknown>;
const value = (x: unknown) => x == null || x === "" ? "—" : String(x);
const statusTone = (x: unknown) => {
  const s = String(x ?? "").toUpperCase();
  return ["DELIVERED", "READY", "CONFIGURED"].includes(s) ? "success" :
    ["FAILED", "BOUNCED", "COMPLAINT"].includes(s) ? "danger" : "neutral";
};

export function CommunicationsWorkspace({ root, request, busy, onNotice }: {
  root: string; request: Request; busy: boolean; onNotice: (message: string) => void;
}) {
  const [providers, setProviders] = useState<Row>({});
  const [messages, setMessages] = useState<Row[]>([]);
  const [channel, setChannel] = useState("whatsapp");
  const [recipient, setRecipient] = useState("");
  const [consentSource, setConsentSource] = useState("Recorded customer opt-in");
  const [body, setBody] = useState("");
  const [email, setEmail] = useState("");
  const [subject, setSubject] = useState("Supply chain operations update");
  const [emailBody, setEmailBody] = useState("");
  const [confirmConsent, setConfirmConsent] = useState(false);
  const [confirmMessage, setConfirmMessage] = useState(false);
  const [confirmEmail, setConfirmEmail] = useState(false);
  const [error, setError] = useState("");
  const refresh = useCallback(async () => {
    const [p, o] = await Promise.all([
      request(root + "/intelligence/providers"),
      request(root + "/communications/outbox?limit=50"),
    ]);
    const pRow = p as Row;
    setProviders((pRow.providers && typeof pRow.providers === "object" ? pRow.providers : {}) as Row);
    const outbox = o as Row;
    setMessages(Array.isArray(outbox.messages) ? outbox.messages as Row[] : []);
  }, [request, root]);
  useEffect(() => { void refresh().catch(e => setError(e instanceof Error ? e.message : "Could not load integrations.")); }, [refresh]);

  const saveConsent = async () => {
    if (!recipient.trim() || !confirmConsent || !consentSource.trim()) throw new Error("Enter the recipient, consent source and confirm that the recipient explicitly opted in.");
    await request(root + "/communications/consent", {
      channel, recipient: recipient.trim(), opted_in: true,
      consent_confirmed: true, consent_source: consentSource.trim(),
    });
  };
  const queueMessage = async (e: React.FormEvent) => {
    e.preventDefault(); setError("");
    try {
      if (!confirmMessage) throw new Error("Confirm the message queue request before continuing.");
      await saveConsent();
      const result = await request(root + "/communications/messages", {
        channel, recipient: recipient.trim(), body,
        idempotency_key: crypto.randomUUID(), confirm_send: true,
      }) as Row;
      onNotice("Message queued (" + value(result.status) + "). Delivery still depends on the configured Twilio worker and provider account.");
      setBody(""); setConfirmMessage(false); await refresh();
    } catch (e) { setError(e instanceof Error ? e.message : "Message could not be queued."); }
  };
  const queueEmail = async (e: React.FormEvent) => {
    e.preventDefault(); setError("");
    try {
      if (!confirmEmail) throw new Error("Confirm the email queue request before continuing.");
      const result = await request(root + "/communications/emails", {
        recipient: email.trim(), subject, body: emailBody,
        idempotency_key: crypto.randomUUID(), confirm_send: true,
      }) as Row;
      onNotice("Email queued (" + value(result.status) + "). Delivery still depends on the configured Resend worker and verified sender.");
      setEmailBody(""); setConfirmEmail(false); await refresh();
    } catch (e) { setError(e instanceof Error ? e.message : "Email could not be queued."); }
  };
  return (
    <div className="ie-communications">
      <section className="panel">
        <div className="ie-section-heading">
          <div><span className="eyebrow">CONNECTED SERVICES</span><h2>Integration readiness</h2>
            <p className="muted">Configuration status only. These indicators do not send test messages or prove provider-account delivery.</p></div>
          <button type="button" className="secondary" disabled={busy} onClick={() => void refresh().catch(e => setError(String(e)))}>Refresh status</button>
        </div>
        <div className="ie-integration-grid">
          {Object.entries(providers).map(([name, raw]) => {
            const p = raw as Row;
            const configured = Boolean(p.configured);
            const enabled = Boolean(p.enabled);
            return <article className="ie-integration-card" key={name}>
              <div className="ie-integration-top"><strong>{name.replaceAll("_", " ").toUpperCase()}</strong>
                <span className={"ie-status-pill " + (configured && enabled ? "success" : "neutral")}>{configured && enabled ? "Ready" : configured ? "Configured · disabled" : "Not configured"}</span></div>
              <p className="muted">{value(p.message ?? p.reason ?? (configured ? "Required settings are present." : "Provider credentials or enable flag are missing."))}</p>
            </article>;
          })}
        </div>
      </section>

      <div className="ie-communications-grid">
        <section className="panel">
          <span className="eyebrow">TWILIO · SMS / WHATSAPP</span><h2>Queue a message</h2>
          <p className="muted">Recipient consent is recorded before queuing. STOP opt-outs are enforced by the backend.</p>
          <form className="form" onSubmit={queueMessage}>
            <label>Channel<select value={channel} onChange={e => setChannel(e.target.value)}><option value="whatsapp">WhatsApp</option><option value="sms">SMS</option></select></label>
            <label>Recipient phone (E.164)<input required value={recipient} onChange={e => setRecipient(e.target.value)} placeholder="+919876543210" /></label>
            <label>Consent source<input required value={consentSource} onChange={e => setConsentSource(e.target.value)} /></label>
            <label>Message<textarea required maxLength={1500} rows={4} value={body} onChange={e => setBody(e.target.value)} placeholder="Write the operational update…" /></label>
            <label className="ie-check-label"><input type="checkbox" checked={confirmConsent} onChange={e => setConfirmConsent(e.target.checked)} /> I have verified explicit recipient opt-in for this channel.</label>
            <label className="ie-check-label"><input type="checkbox" checked={confirmMessage} onChange={e => setConfirmMessage(e.target.checked)} /> Queue this message for delivery.</label>
            <button type="submit" disabled={busy || !confirmConsent || !confirmMessage || !recipient.trim() || !body.trim()}>Record consent &amp; queue message</button>
          </form>
        </section>
        <section className="panel">
          <span className="eyebrow">RESEND · OPERATIONAL EMAIL</span><h2>Queue an email</h2>
          <p className="muted">The email enters the durable outbox. A verified sender, worker and Resend configuration are required for delivery.</p>
          <form className="form" onSubmit={queueEmail}>
            <label>Recipient email<input type="email" required value={email} onChange={e => setEmail(e.target.value)} placeholder="operations@example.com" /></label>
            <label>Subject<input required maxLength={200} value={subject} onChange={e => setSubject(e.target.value)} /></label>
            <label>Email content<textarea required maxLength={10000} rows={5} value={emailBody} onChange={e => setEmailBody(e.target.value)} placeholder="Write the operational email…" /></label>
            <label className="ie-check-label"><input type="checkbox" checked={confirmEmail} onChange={e => setConfirmEmail(e.target.checked)} /> Queue this email for delivery.</label>
            <button type="submit" disabled={busy || !confirmEmail || !email.trim() || !emailBody.trim()}>Queue operational email</button>
          </form>
        </section>
      </div>
      {error && <p className="form-hint" role="alert">{error}</p>}
      <section className="panel">
        <div className="ie-section-heading"><div><span className="eyebrow">DURABLE OUTBOX</span><h2>Message delivery history</h2></div>
          <button type="button" className="secondary" disabled={busy} onClick={() => void refresh().catch(e => setError(String(e)))}>Refresh history</button></div>
        {messages.length ? <div className="ie-table-scroll"><table><thead><tr><th>Channel</th><th>Event</th><th>Status</th><th>Attempts</th><th>Created</th><th>Last error</th></tr></thead>
          <tbody>{messages.map((m,i) => <tr key={String(m.id ?? i)}><td>{value(m.destination)}</td><td>{value(m.event_type)}</td><td><span className={"ie-status-pill " + statusTone(m.status)}>{value(m.status)}</span></td><td>{value(m.attempts)}</td><td>{m.created_at ? new Date(String(m.created_at)).toLocaleString() : "—"}</td><td>{value(m.last_error_type)}</td></tr>)}</tbody></table></div> : <p className="muted">No operational messages are recorded in this organization yet.</p>}
      </section>
      <section className="panel">
        <span className="eyebrow">VOICE AGENT · EXOTEL + SARVAM</span><h2>Voice calling readiness</h2>
        <p className="muted">Voice calling remains a separately consent-gated, admin-only action. It requires a configured public callback URL, Exotel account, Sarvam speech credentials and a configured model. No call is started from this overview.</p>
        <button type="button" className="secondary" disabled={busy} onClick={() => void request(root + "/intelligence/exotel/calls").then(r => onNotice("Loaded " + String((r as Row).events instanceof Array ? ((r as Row).events as unknown[]).length : 0) + " voice call audit events.")).catch(e => setError(String(e)))}>Check call audit history</button>
      </section>
    </div>
  );
}
