import { error, json } from '@sveltejs/kit';
import { fixtures } from '$lib/fixtures';
import type { RequestHandler } from './$types';

export const prerender = true;
export function entries() {
  return Object.entries(fixtures).flatMap(([id, rows]) =>
    rows.map((_, i) => ({ id, sequence: String(i + 1) }))
  );
}

export const GET: RequestHandler = ({ params }) => {
  const { id } = params;
  const sequence = Number(params.sequence);
  const rows = fixtures[id];
  const entry = rows?.[sequence - 1];
  if (!entry || !rows) error(404, 'Update unavailable');
  return json({ id, sequence, ...entry, final: sequence === rows.length });
};
