// One deal's page: price and saving, the verdict with its evidence, where and when the price was read,
// conditions to know before buying, and the same product at other stores.

import { esc, money, percentOff, dollarsOff, checkedAt, hostOf } from './format.js';
import { verdictOf, lowballScore } from './verdict.js';
import { sameProductElsewhere } from './filters.js';

function compareTable(deal, others) {
  if (!others.length) return '';
  const all = [deal, ...others].sort((a, b) => a.price - b.price);
  const low = all[0].price;
  const allSame = all.every((d) => d.price === low);
  return `
    <section class="panel">
      <h2>Same product, other stores</h2>
      <p class="note top">${allSame
        ? `Every store we checked has it at ${money(low)}: pick the one you already shop at.`
        : `${esc(all[0].store)} is ${money(all[all.length - 1].price - low)} cheaper than the priciest store we checked.`}</p>
      <table class="compare">
        <thead><tr><th>Store</th><th>Price</th><th>Off</th><th>Checked</th><th></th></tr></thead>
        <tbody>
          ${all.map((d) => `
            <tr${d.id === deal.id ? ' class="here"' : ''}>
              <td>${esc(d.store)}${!allSame && d.price === low ? ' <span class="best">cheapest</span>' : ''}</td>
              <td><b>${money(d.price)}</b></td>
              <td>−${percentOff(d)}%</td>
              <td>${esc(checkedAt(d.readAt))}</td>
              <td>${d.id === deal.id ? 'this deal' : `<a href="#/deal/${esc(d.id)}">view</a>`}</td>
            </tr>`).join('')}
        </tbody>
      </table>
    </section>`;
}

export function dealPage(deal, deals, backHash) {
  const v = verdictOf(deal);
  const pct = percentOff(deal);
  const related = deals
    .filter((d) => d.category === deal.category && d.id !== deal.id && d.match !== deal.match)
    .sort((a, b) => lowballScore(b) - lowballScore(a))
    .slice(0, 4);
  return `
    <nav class="crumbs"><a href="${esc(backHash)}">← All deals</a> / ${esc(deal.category)}</nav>
    <article class="deal-page">
      <header class="dp-head">
        <p class="dp-store">${esc(deal.brand)} at <b>${esc(deal.store)}</b></p>
        <h1>${esc(deal.product)}</h1>
      </header>
      <div class="dp-grid">
        <section class="dp-buy">
          <p class="dp-price"><b>${money(deal.price)}</b> <s>${money(deal.was)}</s></p>
          <p class="dp-save">−${pct}% · you save ${money(dollarsOff(deal))} against the ${esc(deal.wasLabel)}</p>
          <span class="bar big" aria-hidden="true"><i style="width:${100 - pct}%"></i></span>
          ${deal.condition ? `<p class="dp-cond"><b>Before you buy:</b> ${esc(deal.condition)}</p>` : ''}
          <a class="go-big" href="${esc(deal.url)}" target="_blank" rel="noopener">Go to ${esc(deal.store)} <span aria-hidden="true">↗</span></a>
          <p class="dp-url">${esc(hostOf(deal.url))}</p>
        </section>
        <section class="dp-verdict v-box-${deal.signal}">
          <p class="eyebrow">Is it really a deal?</p>
          <p class="dp-v"><span class="verdict v-${deal.signal}">${esc(v.label)}</span> <span class="score">Lowball score <b>${lowballScore(deal)}</b>/99</span></p>
          <p>${esc(v.blurb)}</p>
          <p class="evidence"><b>Evidence:</b> ${esc(deal.evidence)}</p>
        </section>
      </div>
      <section class="panel provenance">
        <h2>Where this price was read</h2>
        <dl>
          <div><dt>Checked</dt><dd>${esc(checkedAt(deal.readAt))}</dd></div>
          <div><dt>Read on</dt><dd><a href="${esc(deal.readFrom)}" target="_blank" rel="noopener">${esc(deal.sourceName)}</a> <small>${esc(hostOf(deal.readFrom))}</small></dd></div>
          <div><dt>Reference price</dt><dd>${money(deal.was)} (${esc(deal.wasLabel)})</dd></div>
        </dl>
        <p class="note">Black Friday prices move by the hour. If the store shows a different price, the store is right.</p>
      </section>
      ${compareTable(deal, sameProductElsewhere(deals, deal))}
      ${related.length ? `
        <section class="panel">
          <h2>More in ${esc(deal.category)}</h2>
          <ul class="related">
            ${related.map((d) => `<li><a href="#/deal/${esc(d.id)}">${esc(d.product)}</a> <span>${money(d.price)} at ${esc(d.store)} · −${percentOff(d)}%</span></li>`).join('')}
          </ul>
        </section>` : ''}
    </article>`;
}

export function notFound() {
  return `<div class="nothing"><p>That deal isn’t in this list.</p><a href="#/">Back to all deals</a></div>`;
}
