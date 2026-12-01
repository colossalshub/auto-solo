import { useLayoutEffect, useRef } from 'react';
import { bindTab, paintTab } from './highlight';

export function TabStrip() {
  const ref = useRef<HTMLPreElement>(null);

  useLayoutEffect(() => {
    bindTab(ref.current);
    return () => bindTab(null);
  }, []);

  useLayoutEffect(() => {
    paintTab();
  });

  return (
    <section className="tabcard" aria-label="Recent notes as tab">
      <div className="tabhead">
        <h3>Last notes played</h3>
        <span>Fret numbers, high e on top</span>
      </div>
      <pre id="tab" ref={ref} />
    </section>
  );
}
