import { useAppStore } from './store';
import { ChordInput, ChordOptions } from './ui/ChordInput';
import { Fretboard } from './ui/Fretboard';
import { ScalePicker, ScaleSummary } from './ui/ScalePicker';
import { TabStrip } from './ui/TabStrip';
import { Transport } from './ui/Transport';

function Header() {
  const status = useAppStore((state) => state.status);
  return (
    <div className="brandline">
      <div className="brand">
        <svg className="logo" viewBox="0 0 24 24" aria-hidden="true">
          <rect x="2" y="5" width="20" height="14" fill="none" stroke="currentColor" strokeWidth="1.6" />
          <path d="M8 5v14M14 5v14" stroke="currentColor" strokeWidth="1.4" fill="none" />
          <circle className="mark" cx="11" cy="12" r="1.7" />
        </svg>
        <h1>Auto Solo</h1>
      </div>
      <a className="jumplink" href="#settings">
        Settings
      </a>
      <p className="status" role="status">
        {status}
      </p>
    </div>
  );
}

export function App() {
  return (
    <main className="app">
      <div className="stage">
        <header className="mast">
          <Header />
          <ScaleSummary />
        </header>
        <Fretboard />
        <section className="loop" aria-label="Chord loop">
          <ChordInput />
        </section>
      </div>
      <section className="lip" aria-label="Playback">
        <Transport />
      </section>
      <section className="rig" id="settings" aria-label="Settings">
        <TabStrip />
        <h2 className="setuphead">Settings</h2>
        <ChordOptions />
        <ScalePicker />
      </section>
    </main>
  );
}
