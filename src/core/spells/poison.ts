import type { UnitStatusEffects } from '../types';

const NO_POISON = { power: 0 } as const;

export function getActivePoison(se: UnitStatusEffects): { power: number; sourceId?: string; rounds?: number } {
  const strongest = se.arcanePoisons?.[0];
  if (strongest && strongest.power > (se.poisonPower ?? 0)) return strongest;
  return se.poisonPower ? { power: se.poisonPower, sourceId: se.poisonSourceId } : NO_POISON;
}

export function addTimedPoison(se: UnitStatusEffects, power: number, sourceId: string, rounds: number): void {
  if (power <= (se.poisonPower ?? 0)) return;
  const doses = se.arcanePoisons ?? [];
  if (doses.some(dose => dose.power > power && dose.rounds >= rounds)) return;
  // 较强的旧毒先结算，到期后仍可回落到较弱的新毒。
  se.arcanePoisons = [...doses.filter(dose => dose.power > power || dose.rounds > rounds), { power, sourceId, rounds }]
    .sort((a, b) => b.power - a.power || b.rounds - a.rounds);
}

export function advanceTimedPoison(se: UnitStatusEffects): void {
  if (!se.arcanePoisons) return;
  se.arcanePoisons = se.arcanePoisons.filter(dose => --dose.rounds > 0);
  if (!se.arcanePoisons.length) delete se.arcanePoisons;
}

export function clearPoison(se: UnitStatusEffects): void {
  se.poisonPower = 0;
  delete se.poisonSourceId;
  delete se.arcanePoisons;
}
