import { PhaserMount } from '../game/PhaserMount';

export function App() {
  return (
    <main className="app-shell">
      <header className="masthead">
        <p className="eyebrow">practice nets · original retro cricket</p>
        <h1>Browser Cricket</h1>
        <p className="tagline">Pixel-art broadcast batting practice</p>
      </header>
      <section className="match-panel" aria-label="Match prototype">
        <div className="score-strip" aria-label="Prototype status">
          <span>Practice ground</span>
          <span>AI pace bowler</span>
          <span>Keyboard controls</span>
        </div>
        <PhaserMount />
      </section>
    </main>
  );
}
