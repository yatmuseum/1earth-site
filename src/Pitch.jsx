// /pitch: passcode-protected pitch deck. Unlisted (no links anywhere on the site) and not indexed.
// The PDF is served only by the server, and only after the right passcode.
import { useEffect, useState } from "react";

const PDF = "/api/pitch/deck.pdf";
const VIEW = `${PDF}#zoom=125`; // open at 125%

export default function Pitch() {
  const [state, setState] = useState("checking"); // checking | locked | open | unavailable
  const [code, setCode] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    document.title = "1-Earth";
    fetch("/api/pitch/status", { credentials: "same-origin" })
      .then((r) => (r.status === 503 ? { unavailable: true } : r.json()))
      .then((d) => { if (d.unlocked) { setState("open"); window.location.replace(VIEW); } else setState(d.unavailable ? "unavailable" : "locked"); })
      .catch(() => setState("locked"));
  }, []);

  async function unlock(e) {
    e.preventDefault();
    if (!code.trim()) { setErr("Enter the passcode."); return; }
    setBusy(true); setErr("");
    try {
      const r = await fetch("/api/pitch/unlock", {
        method: "POST", credentials: "same-origin",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ code: code.trim() }),
      });
      const d = await r.json().catch(() => ({}));
      if (r.ok && d.unlocked) { setState("open"); window.location.assign(VIEW); return; }
      else setErr(d.error || "That passcode isn't right.");
    } catch { setErr("Something went wrong. Please try again."); }
    setBusy(false);
  }

  return (
    <div className="pi">
      <div className="page"><header className="topbar">
        <div className="site-brand"><a href="/" className="brand"><img src="/globe.webp" alt="" width="46" height="46" /><span>1-Earth</span></a><span className="rp-preview">Private</span></div>
      </header></div>

      {state === "open" ? (
        <main className="pi-main pi-open">
          <div className="pi-head">
            <h1 className="rp-grad">Pitch Deck</h1>
            <a className="rp-btn pi-btn" href={VIEW} target="_blank" rel="noopener noreferrer">Open full screen</a>
          </div>
          <iframe className="pi-frame" src={VIEW} title="1-Earth pitch deck" />
          <a className="pi-mobile" href={VIEW} target="_blank" rel="noopener noreferrer">Tap to open the pitch deck (PDF)</a>
        </main>
      ) : (
        <main className="pi-main">
          <form className="tc-card pi-card" onSubmit={unlock}>
            <span className="tc-badge">Private</span>
            <h1 className="rp-grad">Pitch Deck</h1>
            {state === "unavailable" ? (
              <p>The pitch deck isn’t available right now.</p>
            ) : (
              <>
                <p>Enter the passcode to view.</p>
                <input className="pi-input" type="password" inputMode="numeric" autoComplete="off" autoFocus
                  value={code} onChange={(e) => { setCode(e.target.value); setErr(""); }} placeholder="Passcode" aria-label="Passcode" />
                <button className="rp-btn pi-btn" type="submit" disabled={busy || state === "checking"}>{busy ? "Checking…" : "View pitch deck"}</button>
                <p className="pi-err" role="alert">{err}</p>
              </>
            )}
          </form>
        </main>
      )}
    </div>
  );
}
