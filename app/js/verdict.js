// The "is it really a deal?" signal. Each deal carries a signal the agent set from the evidence it read
// (price history noted by the source, or the store's own reference price), and this module turns it into a
// label, a one-line explanation and the Lowball score used for the default sort.

export const VERDICTS = {
  'new-low': {
    label: 'New low',
    blurb: 'At or below the lowest price the source has recorded for it.',
    bonus: 28,
  },
  strong: {
    label: 'Strong price',
    blurb: 'Not a record, but near the best price seen and well under what it usually sells for.',
    bonus: 14,
  },
  routine: {
    label: 'Routine sale',
    blurb: 'A real markdown, but nothing in the evidence shows it is unusually low, or a better price exists elsewhere. Fine to buy; no need to rush.',
    bonus: 0,
  },
  inflated: {
    label: 'Inflated “was”',
    blurb: 'The crossed-out price is a list price it rarely sells at, so the real saving is smaller than shown.',
    bonus: -22,
  },
};

export const VERDICT_ORDER = ['new-low', 'strong', 'routine', 'inflated'];

export function verdictOf(deal) {
  return VERDICTS[deal.signal] ?? VERDICTS.routine;
}

// 0–99: mostly the real percentage saved, nudged up for record lows and down for padded reference prices.
export function lowballScore(deal) {
  const pct = (1 - deal.price / deal.was) * 100;
  const raw = pct * 1.05 + verdictOf(deal).bonus;
  return Math.max(1, Math.min(99, Math.round(raw)));
}
