export const matches = [
  { id: '101', home: 'Northside', away: 'Bayside' },
  { id: '102', home: 'Riverside', away: 'West End' }
] as const;

type Pair = [number, number];
export type Update = {
  id: string;
  sequence: number;
  minute: number;
  score: Pair | null;
  chances: [number, number, number];
  possession: Pair;
  shots: Pair;
  onTarget: Pair;
  final: boolean;
};

export type Match = {
  data: Update;
  confirmed: { score: Pair; minute: number } | null;
  goal: 'home' | 'away' | null;
};

function counts(value: unknown, length: number): value is number[] {
  return Array.isArray(value) && value.length === length &&
    value.every(n => Number.isSafeInteger(n) && n >= 0);
}

function percentages(value: unknown, length: number) {
  return counts(value, length) && value.reduce((sum, n) => sum + n, 0) === 100;
}

function valid(value: unknown): value is Update {
  if (!value || typeof value !== 'object') return false;
  const u = value as Partial<Update>;
  return typeof u.id === 'string' && typeof u.final === 'boolean' &&
    counts([u.sequence, u.minute], 2) &&
    ((u.score === null && !u.final) || counts(u.score, 2)) &&
    percentages(u.chances, 3) && percentages(u.possession, 2) &&
    counts(u.shots, 2) && counts(u.onTarget, 2) &&
    u.onTarget[0] <= u.shots[0] && u.onTarget[1] <= u.shots[1];
}

export function accept(value: unknown, id: string, previous: Match | null): Match {
  if (!valid(value) || value.id !== id || value.sequence !== (previous?.data.sequence ?? 0) + 1 ||
      (previous && (previous.data.id !== id || previous.data.final || value.minute < previous.data.minute))) {
    throw new Error('Invalid match update');
  }

  // The two scores belong to the same instant. Never combine different updates.
  const before = previous?.confirmed ?? null;
  const confirmed = value.score === null ? before : { score: value.score, minute: value.minute };
  let goal: Match['goal'] = null;
  if (before && value.score) {
    const home = value.score[0] - before.score[0];
    const away = value.score[1] - before.score[1];
    if (home === 1 && away === 0) goal = 'home';
    if (away === 1 && home === 0) goal = 'away';
  }
  return { data: value, confirmed, goal };
}

export function scoreText(match: Match | null) {
  return match?.confirmed?.score.join('–') ?? 'Waiting';
}

export type Variant = 'A' | 'B';
export type Trial = { stage: 'off' | 'confirm' | 'on'; starts: number; completions: number };
export function newTrial(): Trial {
  return { stage: 'off', starts: 0, completions: 0 };
}

export function activate(variant: Variant, trial: Trial): Trial {
  if (trial.stage === 'on') return { ...trial, stage: 'off' };
  const starts = trial.starts + Number(trial.stage === 'off');
  if (variant === 'A' && trial.stage === 'off') return { ...trial, starts, stage: 'confirm' };
  return { starts, stage: 'on', completions: trial.completions + 1 };
}
