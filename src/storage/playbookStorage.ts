import type { TacticalDocumentState } from '../types/play';

export interface SavedPlayRecord {
  id: string;
  savedAt: string;
  document: TacticalDocumentState;
}

const STORAGE_KEY = 'touchline-studio-plays-v1';

function canUseStorage(): boolean {
  return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';
}

export function listSavedPlays(): SavedPlayRecord[] {
  if (!canUseStorage()) return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is SavedPlayRecord =>
        Boolean(item) &&
        typeof item.id === 'string' &&
        typeof item.savedAt === 'string' &&
        Boolean(item.document) &&
        Array.isArray(item.document.phases)
    );
  } catch {
    return [];
  }
}

export function savePlayToLocal(doc: TacticalDocumentState): SavedPlayRecord | null {
  if (!canUseStorage()) return null;
  const record: SavedPlayRecord = {
    id: `play-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    savedAt: new Date().toISOString(),
    document: JSON.parse(JSON.stringify(doc)) as TacticalDocumentState,
  };
  const next = [record, ...listSavedPlays()].slice(0, 50);
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    return record;
  } catch {
    return null;
  }
}

export function deleteSavedPlay(id: string): SavedPlayRecord[] {
  if (!canUseStorage()) return [];
  const next = listSavedPlays().filter((item) => item.id !== id);
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // ignore storage errors
  }
  return next;
}

export function buildCoachingBriefText(doc: TacticalDocumentState, surfaceLabel: string): string {
  const lines: string[] = [];
  lines.push(`${doc.title} (${surfaceLabel})`);
  lines.push('='.repeat(Math.min(48, doc.title.length + surfaceLabel.length + 3)));
  lines.push('');

  const p0 = doc.phases[0];
  if (p0 && p0.entities.length > 0) {
    lines.push('PLAYERS');
    for (const p of p0.entities) {
      const team = p.team === 'home' ? 'HOME' : 'AWAY';
      const label = [p.name, p.role].filter(Boolean).join(' · ');
      const header = `- [${team}] #${p.number}${label ? ` ${label}` : ''}`;
      lines.push(p.instruction?.trim() ? `${header} — ${p.instruction.trim()}` : header);
    }
    lines.push('');
  }

  lines.push('PHASES');
  doc.phases.forEach((phase, idx) => {
    const note = phase.note.trim() || 'No instructions set.';
    lines.push(`${idx + 1}. ${phase.label} (${phase.durationSec.toFixed(1)}s): ${note}`);
  });

  return lines.join('\n');
}
