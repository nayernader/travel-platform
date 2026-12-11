// Shared helpers for the evaluation scripts (seed:eval, reset:eval, prepare:slot).
// Dates: D is the evaluation day (YYYY-MM-DD). Hotel dates are whole days at UTC midnight (stay.util).
import { INestApplicationContext } from '@nestjs/common';
import { getModelToken } from '@nestjs/mongoose';
import { DateTime } from 'luxon';
import { Model } from 'mongoose';

export const DAY_MS = 24 * 60 * 60 * 1000;

/** Password of every seeded evaluation account (except the admin, which uses ADMIN_PASSWORD). */
export const EVAL_PASSWORD = process.env.EVAL_PASSWORD || 'Eval2026pass';

export const EMAILS = {
  U1: 'u1.main@travel-eval.com',
  U2: 'u2.second@travel-eval.com',
  U3: 'u3.suspended@travel-eval.com',
  U4: 'u4.locked@travel-eval.com',
  U5: 'u5.disposable@travel-eval.com',
  U6: 'u6.suspension@travel-eval.com',
  U7: 'u7.reset@travel-eval.com',
  M1: 'm1.airline@travel-eval.com',
  M2: 'm2.airline@travel-eval.com',
  M3: 'm3.hotel@travel-eval.com',
  M4: 'm4.hotel@travel-eval.com',
  M5: 'm5.airline@travel-eval.com',
} as const;

/** Reads D from the command line: npm run seed:eval -- 2026-12-16 */
export function readEvalDate(): string {
  const arg = process.argv.slice(2).find((a) => /^\d{4}-\d{2}-\d{2}$/.test(a));
  const d = arg ?? process.env.EVAL_DATE;
  if (!d || !/^\d{4}-\d{2}-\d{2}$/.test(d)) {
    throw new Error('Give the evaluation date D, for example: npm run seed:eval -- 2026-12-16');
  }
  return d;
}

/** D+n as YYYY-MM-DD. */
export function dayStr(D: string, n: number): string {
  return DateTime.fromISO(D, { zone: 'utc' }).plus({ days: n }).toFormat('yyyy-LL-dd');
}

/** D+n at UTC midnight (hotel check-in/out, availability ranges, itinerary start). */
export function day(D: string, n: number): Date {
  return new Date(`${dayStr(D, n)}T00:00:00.000Z`);
}

/** A local time at an airport on D+n, returned as a luxon DateTime in that zone. */
export function local(D: string, n: number, hhmm: string, zone: string): DateTime {
  return DateTime.fromISO(`${dayStr(D, n)}T${hhmm}`, { zone });
}

export function model<T = any>(app: INestApplicationContext, name: string): Model<T> {
  return app.get(getModelToken(name), { strict: false });
}

/** The scripts only run on a database whose name contains "eval", so the dev data can never be wiped. */
export function assertEvalDatabase(dbName: string) {
  if (!/eval/i.test(dbName) && !process.argv.includes('--force')) {
    throw new Error(
      `Refusing to run on database "${dbName}". Point MONGODB_URI to a database whose name contains "eval" ` +
        '(for example .../travel_eval?...) or add --force if you really mean it.',
    );
  }
}
