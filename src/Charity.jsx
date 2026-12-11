// /demo/charity: Charity placeholder until partners and donation records are ready.
import { useEffect } from "react";

export default function Charity() {
  useEffect(() => { document.title = "Charity · 1-Earth"; }, []);
  return (
    <div className="tc">
      <div className="page"><header className="topbar">
        <div className="site-brand"><a href="/" className="brand"><img src="/globe.webp" alt="" width="46" height="46" /><span>1-Earth</span></a><span className="rp-preview">Demo · coming soon</span></div>
        <a href="/demo" className="rp-back">← Back to demo</a>
      </header></div>
      <main className="tc-main">
        <div className="tc-card">
          <span className="tc-badge">Coming soon</span>
          <h1 className="rp-grad">Charity</h1>
          <p>Half of every advertising and sponsorship payment goes to charities chosen by players, sent on-chain so anyone can verify it. 1-Earth never holds the charity half. Our charity partners and donation records will be shared here.</p>
        </div>
      </main>
    </div>
  );
}
