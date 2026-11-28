// The main page: the summary strip, the filter rail, the search-and-sort bar and the deal ledger.
// Returns HTML strings; app.js puts them on screen and wires the controls.

import { esc, money, percentOff, dollarsOff, checkedAt, hostOf } from './format.js';
import { VERDICTS, VERDICT_ORDER, verdictOf, lowballScore } from './verdict.js';
import { DISCOUNT_STEPS, SORTS, activeFilterCount } from './filters.js';

function ordered(counts, all) {
  return [...all].sort((a, b) => (counts.get(b) ?? 0) - (counts.get(a) ?? 0) || a.localeCompare(b));
}

export function summaryStrip(deals, sweep) {
  const stores = new Set(deals.map((d) => d.store)).size;
  const lows = deals.filter((d) => d.signal === 'new-low').length;
  const pcts = deals.map(percentOff).sort((a, b) => a - b);
  const median = pcts[Math.floor(pcts.length / 2)];
  return `
    <dl class="strip">
      <div><dt>Deals checked</dt><dd>${deals.length}</dd></div>
      <div><dt>Stores</dt><dd>${stores}</dd></div>
      <div><dt>At a new low</dt><dd>${lows}</dd></div>
      <div><dt>Median discount</dt><dd>${median}%</dd></div>
      <div class="strip-wide"><dt>Price sweep</dt><dd class="small">${esc(checkedAt(sweep.from))} – ${esc(checkedAt(sweep.to))}</dd></div>
    </dl>`;
}

export function filterRail(deals, state, counts) {
  const categories = ordered(counts.cat, new Set(deals.map((d) => d.category)));
  const stores = ordered(counts.store, new Set(deals.map((d) => d.store)));
  const n = (map, key) => map.get(key) ?? 0;
  return `
    <form class="rail" id="rail" aria-label="Filters">
      <fieldset>
        <legend>Category</legend>
        <label class="opt${state.cat === '' ? ' on' : ''}"><input type="radio" name="cat" value=""${state.cat === '' ? ' checked' : ''}> All categories</label>
        ${categories.map((c) => `
          <label class="opt${state.cat === c ? ' on' : ''}${n(counts.cat, c) ? '' : ' none'}">
            <input type="radio" name="cat" value="${esc(c)}"${state.cat === c ? ' checked' : ''}> ${esc(c)} <span class="n">${n(counts.cat, c)}</span>
          </label>`).join('')}
      </fieldset>
      <fieldset>
        <legend>Store</legend>
        ${stores.map((s) => `
          <label class="opt${state.stores.includes(s) ? ' on' : ''}${n(counts.store, s) ? '' : ' none'}">
            <input type="checkbox" name="store" value="${esc(s)}"${state.stores.includes(s) ? ' checked' : ''}> ${esc(s)} <span class="n">${n(counts.store, s)}</span>
          </label>`).join('')}
      </fieldset>
      <fieldset>
        <legend>Discount</legend>
        <div class="steps">
          ${DISCOUNT_STEPS.map((step) => `
            <label class="step${state.min === step ? ' on' : ''}">
              <input type="radio" name="min" value="${step}"${state.min === step ? ' checked' : ''}>
              ${step ? `${step}%+` : 'Any'}<span class="n">${counts.min.get(step)}</span>
            </label>`).join('')}
        </div>
      </fieldset>
      <fieldset>
        <legend>Is it really a deal?</legend>
        ${VERDICT_ORDER.map((v) => `
          <label class="opt${state.verdicts.includes(v) ? ' on' : ''}${n(counts.v, v) ? '' : ' none'}">
            <input type="checkbox" name="v" value="${v}"${state.verdicts.includes(v) ? ' checked' : ''}>
            <span class="verdict v-${v}">${esc(VERDICTS[v].label)}</span> <span class="n">${n(counts.v, v)}</span>
          </label>`).join('')}
      </fieldset>
      ${activeFilterCount(state) ? '<button type="button" class="reset" data-reset>Clear all filters</button>' : ''}
    </form>`;
}

export function toolbar(state, shown, total) {
  const filters = activeFilterCount(state);
  return `
    <div class="toolbar">
      <label class="search">
        <span class="sr">Search deals</span>
        <input id="q" type="search" placeholder="Search a product, brand or store" value="${esc(state.q)}" autocomplete="off">
      </label>
      <button type="button" class="rail-toggle" data-rail aria-controls="rail">Filters${filters ? ` · ${filters}` : ''}</button>
      <label class="sort">
        <span>Sort</span>
        <select id="sort">
          ${Object.entries(SORTS).map(([key, s]) => `<option value="${key}"${state.sort === key ? ' selected' : ''}>${esc(s.label)}</option>`).join('')}
        </select>
      </label>
    </div>
    <p class="count" aria-live="polite"><strong>${shown}</strong> of ${total} deals${chips(state)}</p>`;
}

function chips(state) {
  const list = [];
  if (state.q) list.push(['q', '', `“${state.q}”`]);
  if (state.cat) list.push(['cat', '', state.cat]);
  for (const s of state.stores) list.push(['store', s, s]);
  if (state.min) list.push(['min', '', `${state.min}%+ off`]);
  for (const v of state.verdicts) list.push(['v', v, VERDICTS[v].label]);
  return list
    .map(([key, value, label]) => ` <button type="button" class="chip" data-drop="${key}" data-value="${esc(value)}" aria-label="Remove ${esc(label)}">${esc(label)} <span aria-hidden="true">×</span></button>`)
    .join('');
}

export function dealRow(deal) {
  const v = verdictOf(deal);
  const pct = percentOff(deal);
  return `
    <li class="deal">
      <div class="d-main">
        <span class="verdict v-${deal.signal}" title="${esc(v.blurb)}">${esc(v.label)}</span>
        <a class="d-name" href="#/deal/${esc(deal.id)}">${esc(deal.product)}</a>
        <p class="d-meta">${esc(deal.category)}${deal.condition ? ` · <span class="cond">${esc(deal.condition)}</span>` : ''}</p>
        <p class="d-why">${esc(deal.evidence)}</p>
      </div>
      <div class="d-store"><b>${esc(deal.store)}</b><small>price read on ${esc(hostOf(deal.readFrom))}</small></div>
      <div class="d-price">
        <b>${money(deal.price)}</b> <s title="${esc(deal.wasLabel)}">${money(deal.was)}</s>
        <span class="bar" aria-hidden="true"><i style="width:${100 - pct}%"></i></span>
      </div>
      <div class="d-off"><b>−${pct}%</b><small>save ${money(dollarsOff(deal))}</small></div>
      <div class="d-score" title="Lowball score: % saved, adjusted for the verdict"><b>${lowballScore(deal)}</b><small>score</small></div>
      <div class="d-checked"><small>Checked</small>${esc(checkedAt(deal.readAt))}</div>
      <a class="d-go" href="${esc(deal.url)}" target="_blank" rel="noopener">At ${esc(deal.store)} <span aria-hidden="true">↗</span></a>
    </li>`;
}

export function ledger(rows) {
  if (!rows.length) {
    return `<div class="nothing"><p>No deal matches every filter you picked.</p><button type="button" data-reset>Clear filters</button></div>`;
  }
  return `
    <div class="ledger-head" aria-hidden="true">
      <span>Product &amp; verdict</span><span>Store</span><span>Price</span><span>Off</span><span>Score</span><span>Checked</span><span></span>
    </div>
    <ol class="ledger">${rows.map(dealRow).join('')}</ol>`;
}
