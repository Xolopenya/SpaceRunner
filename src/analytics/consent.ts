import type { Store } from '../services/storage.ts';

export const STATISTICS_KEY = 'space-runner.statistics.v1';
type Choice = 'allow' | 'decline';

export class StatisticsConsent {
  choice: Choice | undefined;
  private readonly getStorage: () => Store;

  constructor(getStorage: () => Store = () => window.localStorage) {
    this.getStorage = getStorage;
    try { this.choice = parseChoice(getStorage().getItem(STATISTICS_KEY)); }
    catch { /* Missing storage leaves statistics off. */ }
  }

  select(choice: Choice): void {
    this.choice = choice;
    try { this.getStorage().setItem(STATISTICS_KEY, choice); }
    catch { /* Keep the choice for this page. */ }
  }
}

function parseChoice(value: string | null): Choice | undefined {
  return value === 'allow' || value === 'decline' ? value : undefined;
}

export function bindStatisticsConsent(onChange: (granted: boolean) => void, signal: AbortSignal): void {
  const consent = new StatisticsConsent();
  const entry = document.querySelector<HTMLButtonElement>('#statistics')!;
  const dialog = document.querySelector<HTMLDialogElement>('#statistics-dialog')!;
  const allow = dialog.querySelector<HTMLButtonElement>('#statistics-allow')!;
  const decline = dialog.querySelector<HTMLButtonElement>('#statistics-decline')!;
  const apply = () => {
    allow.setAttribute('aria-pressed', String(consent.choice === 'allow'));
    decline.setAttribute('aria-pressed', String(consent.choice === 'decline'));
    onChange(consent.choice === 'allow');
  };
  const select = (choice: Choice) => {
    consent.select(choice);
    apply();
    dialog.close();
  };
  entry.addEventListener('click', () => dialog.showModal(), { signal });
  // Keep the game's window-level pause shortcut from cancelling native dialog dismissal.
  dialog.addEventListener('keydown', event => {
    if (event.key === 'Escape') event.stopPropagation();
  }, { signal });
  allow.addEventListener('click', () => select('allow'), { signal });
  decline.addEventListener('click', () => select('decline'), { signal });
  window.addEventListener('storage', event => {
    // Revocation applies to other open tabs. Enabling still takes a choice or a new page load there.
    if ((event.key !== STATISTICS_KEY && event.key !== null) || event.newValue === 'allow') return;
    consent.choice = parseChoice(event.newValue);
    apply();
  }, { signal });
  apply();
  if (!consent.choice && !document.getElementById('menu')!.hidden) dialog.showModal();
}
