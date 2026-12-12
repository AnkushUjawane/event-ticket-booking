export const clampTickets = (value: number, max: number) => {
  if (!Number.isFinite(value)) return 1;
  return Math.max(1, Math.min(Math.floor(value), max));
};
