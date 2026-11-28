// Search, filters and sorting over the deal list, plus the URL state that holds them, so a filtered view can be
// bookmarked or shared: #/?q=sony&cat=Audio&store=Amazon,Best%20Buy&min=30&v=new-low&sort=pct

import { percentOff, dollarsOff } from './format.js';
import { lowballScore } from './verdict.js';

export const DISCOUNT_STEPS = [0, 20, 30, 40, 50];

export const SORTS = {
  score: { label: 'Best deal first', by: (a, b) => lowballScore(b) - lowballScore(a) },
  pct: { label: 'Biggest % off', by: (a, b) => percentOff(b) - percentOff(a) },
  dollars: { label: 'Most $ saved', by: (a, b) => dollarsOff(b) - dollarsOff(a) },
  price: { label: 'Lowest price', by: (a, b) => a.price - b.price },
  checked: { label: 'Checked most recently', by: (a, b) => b.readAt.localeCompare(a.readAt) },
};

export function emptyState() {
  return { q: '', cat: '', stores: [], min: 0, verdicts: [], sort: 'score' };
}

export function stateFromHash(hash) {
  const state = emptyState();
  const query = hash.split('?')[1];
  if (!query) return state;
  const p = new URLSearchParams(query);
  state.q = p.get('q') ?? '';
  state.cat = p.get('cat') ?? '';
  state.stores = (p.get('store') ?? '').split(',').filter(Boolean);
  state.min = DISCOUNT_STEPS.includes(Number(p.get('min'))) ? Number(p.get('min')) : 0;
  state.verdicts = (p.get('v') ?? '').split(',').filter(Boolean);
  state.sort = SORTS[p.get('sort')] ? p.get('sort') : 'score';
  return state;
}

export function hashFromState(state) {
  const p = new URLSearchParams();
  if (state.q) p.set('q', state.q);
  if (state.cat) p.set('cat', state.cat);
  if (state.stores.length) p.set('store', state.stores.join(','));
  if (state.min) p.set('min', String(state.min));
  if (state.verdicts.length) p.set('v', state.verdicts.join(','));
  if (state.sort !== 'score') p.set('sort', state.sort);
  const query = p.toString();
  return query ? `#/?${query}` : '#/';
}

function searchText(deal) {
  return `${deal.product} ${deal.brand} ${deal.category} ${deal.store} ${deal.condition ?? ''}`.toLowerCase();
}

function matchesQuery(deal, q) {
  if (!q) return true;
  const text = searchText(deal);
  return q.toLowerCase().split(/\s+/).filter(Boolean).every((word) => text.includes(word));
}

// Every filter but the one named in `skip`, so each facet's counts show what picking it would leave.
function passes(deal, state, skip) {
  if (!matchesQuery(deal, state.q)) return false;
  if (skip !== 'cat' && state.cat && deal.category !== state.cat) return false;
  if (skip !== 'store' && state.stores.length && !state.stores.includes(deal.store)) return false;
  if (skip !== 'min' && percentOff(deal) < state.min) return false;
  if (skip !== 'v' && state.verdicts.length && !state.verdicts.includes(deal.signal)) return false;
  return true;
}

export function applyFilters(deals, state) {
  return deals.filter((d) => passes(d, state)).sort(SORTS[state.sort].by);
}

export function facetCounts(deals, state) {
  const count = (skip, key) => {
    const counts = new Map();
    for (const d of deals) if (passes(d, state, skip)) counts.set(key(d), (counts.get(key(d)) ?? 0) + 1);
    return counts;
  };
  return {
    cat: count('cat', (d) => d.category),
    store: count('store', (d) => d.store),
    v: count('v', (d) => d.signal),
    min: new Map(DISCOUNT_STEPS.map((step) => [step, deals.filter((d) => passes(d, state, 'min') && percentOff(d) >= step).length])),
  };
}

export function activeFilterCount(state) {
  return (state.cat ? 1 : 0) + state.stores.length + (state.min ? 1 : 0) + state.verdicts.length;
}

// Other stores selling the same product (deals share a `match` key), cheapest first.
export function sameProductElsewhere(deals, deal) {
  if (!deal.match) return [];
  return deals.filter((d) => d.match === deal.match && d.id !== deal.id).sort((a, b) => a.price - b.price);
}
