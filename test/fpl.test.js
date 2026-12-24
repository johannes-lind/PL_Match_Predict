/** @file Tests for the fixture import, using a sample in the API's format. */
import { describe, expect, it, vi } from 'vitest';
import { syncMatches, toMatch } from '../src/fpl.js';

const teams = new Map([[1, 'Arsenal'], [2, 'Chelsea']]);
const finished = {
  code: 100, event: 5, kickoff_time: '2026-09-19T14:00:00Z', team_h: 1, team_a: 2,
  team_h_score: 2, team_a_score: 1, started: true, finished: true,
  stats: [{ identifier: 'yellow_cards', h: [{ value: 1 }, { value: 1 }], a: [{ value: 1 }] }],
};

describe('toMatch', () => {
  it('converts a result and totals the cards', () => {
    expect(toMatch(finished, teams)).toMatchObject({
      externalId: 'fpl-100', homeTeam: 'Arsenal', awayTeam: 'Chelsea', status: 'finished',
      homeGoals: 2, awayGoals: 1, yellowCards: 3, redCards: 0,
    });
  });

  it('has no result before kickoff', () => {
    const match = toMatch({ ...finished, started: false, finished: false, stats: [] }, teams);
    expect(match).toMatchObject({ status: 'scheduled', homeGoals: null, yellowCards: null });
  });

  it('marks an unscheduled fixture as postponed', () => {
    expect(toMatch({ ...finished, event: null }, teams).status).toBe('postponed');
  });
});

describe('syncMatches', () => {
  it('fails clearly, without writing, when the API is down', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue({ ok: false, status: 503 });
    const pool = { query: vi.fn() };
    await expect(syncMatches(pool)).rejects.toThrow('503');
    expect(pool.query).not.toHaveBeenCalled();
  });
});
