/** Money helpers — `NUMERIC(10,2)` never travels as a float. */

/** Rounds to 2 decimal places using half-up semantics. */
export const roundMoney = (value: number): number => Math.round((value + Number.EPSILON) * 100) / 100;

/** Formats an amount the way PostgreSQL renders `NUMERIC(10,2)`. */
export const formatMoney = (value: number): string => roundMoney(value).toFixed(2);