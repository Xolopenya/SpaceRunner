import './inspector.css';
import { TelemetryCollector } from './collector.ts';
import { observeFlight, positionOf } from './observe.ts';
import type { TelemetryFactory } from './observe.ts';
import type { TelemetryExport } from './schema.ts';

declare global {
  interface Window { spaceRunnerTelemetry?: { snapshot(): TelemetryExport } }
}

const SECTORS = ['Early', 'Hazardous', 'Deep'] as const;

export const createTelemetry: TelemetryFactory = (model, signal, sessionId) => {
  const collector = new TelemetryCollector(sessionId);
  const root = document.getElementById('game')!;
  const panel = document.createElement('details');
  panel.id = 'dev-telemetry';
  panel.innerHTML = `<summary>Telemetry</summary><div class="telemetry-body">
    <dl><dt>Session</dt><dd data-metric="session"></dd><dt>Run</dt><dd data-metric="run"></dd>
    <dt>Ship flown</dt><dd data-metric="ship"></dd><dt>Sector</dt><dd data-metric="sector"></dd>
    <dt>Flight</dt><dd data-metric="flight"></dd><dt>Events</dt><dd data-metric="events"></dd></dl>
    <div class="telemetry-actions"><button type="button" id="telemetry-export">Export JSON</button>
    <button type="button" id="telemetry-clear">Clear buffer</button></div>
    <p role="status" data-metric="notice"></p></div>`;
  const fields = new Map(Array.from(panel.querySelectorAll<HTMLElement>('[data-metric]'), node => [node.dataset.metric!, node]));
  const exportButton = panel.querySelector<HTMLButtonElement>('#telemetry-export')!;
  const clearButton = panel.querySelector<HTMLButtonElement>('#telemetry-clear')!;
  const show = (name: string, value: string) => { fields.get(name)!.textContent = value; };
  const live = () => model.state === 'PLAYING' || model.state === 'PAUSED'
    ? { modelRun: model.runId, position: positionOf(model) } : undefined;
  const snapshot = () => collector.snapshot(live());
  const render = () => {
    if (!panel.open || model.state === 'PLAYING') return;
    const status = collector.status();
    const current = status.active ? live()?.position : undefined;
    const sector = current?.sector ?? status.sector;
    show('session', status.sessionId ?? '—');
    show('run', status.runId ? `#${status.runId.split('/').at(-1)}` : '—');
    show('ship', status.shipId ?? '—');
    show('sector', sector ? SECTORS[sector - 1]! : '—');
    show('flight', status.runId ? `${(current?.activeTimeSec ?? status.activeTimeSec!).toFixed(1)} s · ${Math.floor(current?.distance ?? status.distance!)} m · ${status.shardsCollected} shards` : '—');
    show('events', status.discarded ? `${status.events} retained · ${status.discarded} discarded` : String(status.events));
    clearButton.disabled = !collector.canClear;
  };
  root.append(panel);
  const actions = observeFlight(model, collector, signal);
  const ready = (event: MouseEvent) => {
    if (!event.isTrusted || !(event.target instanceof Element)
      || !event.target.closest('#menu button, #hangar button, #sound-settings button')) return;
    try { collector.beginSession(); } catch { return; }
    root.removeEventListener('click', ready, true);
  };
  root.addEventListener('click', ready, { signal, capture: true });
  const display = new MutationObserver(render);
  display.observe(root, { attributes: true, attributeFilter: ['data-state', 'data-cinematic'] });
  panel.addEventListener('toggle', render, { signal });
  exportButton.addEventListener('click', () => {
    const data = JSON.stringify(snapshot(), null, 2) + '\n';
    const url = URL.createObjectURL(new Blob([data], { type: 'application/json' }));
    const download = document.createElement('a');
    download.href = url;
    download.download = 'space-runner-telemetry.json';
    download.click();
    setTimeout(() => URL.revokeObjectURL(url), 0);
    show('notice', 'Exported locally');
  }, { signal });
  clearButton.addEventListener('click', () => {
    if (!collector.clear()) return;
    render();
    show('notice', 'Buffer cleared');
  }, { signal });
  const inspection = { snapshot };
  window.spaceRunnerTelemetry = inspection;
  signal.addEventListener('abort', () => {
    display.disconnect();
    panel.remove();
    if (window.spaceRunnerTelemetry === inspection) delete window.spaceRunnerTelemetry;
  }, { once: true });
  return actions;
};
