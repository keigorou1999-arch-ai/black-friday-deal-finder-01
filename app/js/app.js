// Boots the site and routes between the deal list (#/ with filter state in the query) and a deal's page
// (#/deal/<id>). Everything shown comes from data/deals.js; nothing is fetched.

import { deals, sweep } from '../data/deals.js';
import { stateFromHash, hashFromState, applyFilters, facetCounts, emptyState } from './filters.js';
import { summaryStrip, filterRail, toolbar, ledger } from './list-view.js';
import { dealPage, notFound } from './deal-view.js';

const root = document.getElementById('app');
let lastListHash = '#/';
let railOpen = false;

function renderList(state) {
  const rows = applyFilters(deals, state);
  root.innerHTML = `
    ${summaryStrip(deals, sweep)}
    <div class="layout${railOpen ? ' rail-open' : ''}">
      ${filterRail(deals, state, facetCounts(deals, state))}
      <section class="results">
        ${toolbar(state, rows.length, deals.length)}
        <div id="ledger">${ledger(rows)}</div>
      </section>
    </div>`;
  document.title = 'Lowball · Black Friday & Cyber Monday deals, price-checked';
  wireList(state);
}

function go(state) {
  const hash = hashFromState(state);
  if (hash === location.hash || (hash === '#/' && !location.hash)) render();
  else location.hash = hash;
}

function wireList(state) {
  const rail = root.querySelector('#rail');
  rail.addEventListener('change', () => {
    const form = new FormData(rail);
    go({
      ...state,
      cat: form.get('cat') ?? '',
      stores: form.getAll('store'),
      min: Number(form.get('min') ?? 0),
      verdicts: form.getAll('v'),
    });
  });
  root.querySelector('#sort').addEventListener('change', (e) => go({ ...state, sort: e.target.value }));

  const search = root.querySelector('#q');
  let timer;
  search.addEventListener('input', () => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      history.replaceState(null, '', hashFromState({ ...state, q: search.value.trim() }));
      lastListHash = location.hash || '#/';
      renderListKeepingFocus(stateFromHash(location.hash));
    }, 120);
  });

  root.addEventListener('click', onListClick);
}

function renderListKeepingFocus(state) {
  const input = root.querySelector('#q');
  const caret = input?.selectionStart ?? null;
  root.removeEventListener('click', onListClick);
  renderList(state);
  const next = root.querySelector('#q');
  next.focus();
  if (caret !== null) next.setSelectionRange(caret, caret);
}

function onListClick(e) {
  const state = stateFromHash(location.hash);
  const reset = e.target.closest('[data-reset]');
  if (reset) return go({ ...emptyState(), sort: state.sort });
  if (e.target.closest('[data-rail]')) {
    railOpen = !railOpen;
    root.querySelector('.layout').classList.toggle('rail-open', railOpen);
    return;
  }
  const chip = e.target.closest('[data-drop]');
  if (!chip) return;
  const { drop, value } = chip.dataset;
  if (drop === 'q') state.q = '';
  if (drop === 'cat') state.cat = '';
  if (drop === 'min') state.min = 0;
  if (drop === 'store') state.stores = state.stores.filter((s) => s !== value);
  if (drop === 'v') state.verdicts = state.verdicts.filter((v) => v !== value);
  go(state);
}

function render() {
  window.__shotReady = false;
  root.removeEventListener('click', onListClick);
  const match = location.hash.match(/^#\/deal\/([^/?]+)/);
  if (match) {
    const deal = deals.find((d) => d.id === decodeURIComponent(match[1]));
    root.innerHTML = deal ? dealPage(deal, deals, lastListHash) : notFound();
    document.title = deal ? `${deal.product} at ${deal.store} · Lowball` : 'Not found · Lowball';
    window.scrollTo(0, 0);
  } else {
    lastListHash = location.hash || '#/';
    renderList(stateFromHash(location.hash));
  }
  window.__shotReady = true;
}

window.addEventListener('hashchange', render);
render();
