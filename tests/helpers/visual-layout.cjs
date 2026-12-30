'use strict';

// Serialized by Playwright. Measure the actual page, including the two open
// shadow roots, not just the bounding box of a dialog or a full-page PNG.
module.exports = function inspect({state, width, height, resumed = false}) {
  const errors = new Set(), boxes = {}, scrolled = [], peers = [];
  const expect = (ok, message) => { if (!ok) errors.add(message); };
  const root = document.scrollingElement;
  const viewport = {left: 0, top: 0, right: width, bottom: height};
  const parent = el => el.parentElement || el.getRootNode().host;
  const rect = el => el.getBoundingClientRect();
  const id = el => el.id ? '#' + el.id : el.localName;
  const coords = r => [r.x, r.y, r.width, r.height].map(n => Math.round(n * 10) / 10);
  const fitsX = (r, b) => r.left >= b.left - 1 && r.right <= b.right + 1;
  const fitsY = (r, b) => r.top >= b.top - 1 && r.bottom <= b.bottom + 1;
  const overlaps = (a, b) => Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 &&
    Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1;
  expect(innerWidth === width && innerHeight === height, `viewport ${innerWidth}×${innerHeight}`);
  expect(root.scrollWidth <= width + 1, `horizontal overflow: document ${root.scrollWidth} > ${width}`);

  // scrollIntoView can move even an overflow:hidden ancestor. Only move a
  // real vertical scroller, then recheck clipping AND hit targets (sticky UI).
  function reveal(el, key) {
    const offsets = [];
    for (let p = parent(el); p; p = parent(p)) {
      const overflow = getComputedStyle(p).overflowY;
      const page = p === root && overflow === 'visible' && !/hidden|clip/.test(getComputedStyle(document.body).overflowY);
      if (!(page || /auto|scroll/.test(overflow)) || p.scrollHeight <= p.clientHeight + 1) continue;
      const top = p === root ? 0 : rect(p).top + p.clientTop;
      const bottom = top + p.clientHeight;
      const r = rect(el);
      if (fitsY(r, {top, bottom})) continue;
      offsets.push([p, p.scrollTop]);
      p.scrollBy({top: r.bottom > bottom ? r.bottom - bottom : r.top - top, behavior: 'instant'});
      scrolled.push({key, container: id(p), top: p.scrollTop});
    }
    return () => { for (const [p, top] of offsets.reverse()) p.scrollTo({top, behavior: 'instant'}); };
  }

  function visible(el) {
    for (let p = el; p; p = parent(p)) {
      const s = getComputedStyle(p);
      if (Number(s.opacity) === 0 || s.visibility !== 'visible' || p.inert) return false;
    }
    return true;
  }

  function bounds(el, r, key) {
    expect(fitsX(r, viewport) && fitsY(r, viewport), `${key}: outside viewport (${coords(r)})`);
    for (let p = parent(el); p && p !== root; p = parent(p)) {
      const s = getComputedStyle(p);
      if (s.overflowX === 'visible' && s.overflowY === 'visible') continue;
      const b = rect(p);
      expect((s.overflowX === 'visible' || fitsX(r, b)) && (s.overflowY === 'visible' || fitsY(r, b)),
        `${key}: clipped by ${id(p)} (${coords(r)})`);
    }
  }

  function hit(el, r, key, fraction = .5) {
    const x = r.left + r.width * fraction, y = r.top + r.height / 2;
    let top = document.elementFromPoint(x, y);
    if (top?.shadowRoot && el.getRootNode() === top.shadowRoot) top = top.shadowRoot.elementFromPoint(x, y);
    const decorative = getComputedStyle(el).pointerEvents === 'none' && !el.matches('button,select,a,summary');
    expect(el.contains(top) || (decorative && top?.contains(el)), `${key}: covered by ${top ? id(top) : 'viewport edge'}`);
  }

  function textRects(el, key) {
    const lines = [], walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    for (let t; (t = walker.nextNode());) {
      if (!t.data.trim() || t.parentElement.closest('svg')) continue;
      const range = document.createRange();
      range.selectNodeContents(t);
      for (const r of range.getClientRects()) {
        if (!r.width) continue;
        lines.push(r);
        const style = getComputedStyle(t.parentElement);
        const clear = value => /^(?:transparent|rgba\(.*?,\s*0\)|.*\/\s*0\))$/.test(value);
        expect(r.height >= 7 && visible(t.parentElement) && !clear(style.color) && !clear(style.webkitTextFillColor),
          `${key}: invisible text`);
        bounds(t, r, key + ' text');
        hit(el, r, key + ' text', .15);
        hit(el, r, key + ' text', .85);
      }
    }
    return lines;
  }

  function check(selector, {count = 1, scroll = false, frame = false, icon = false, transparent = false, minW = 1, minH = 1, pattern} = {}) {
    const [host, inside] = selector.split(' >>> ');
    const scope = inside ? document.querySelector(host)?.shadowRoot : document;
    const nodes = [...(scope?.querySelectorAll(inside || host) || [])];
    expect(count === 'many' ? nodes.length > 0 : nodes.length === count, `${selector}: found ${nodes.length}, expected ${count}`);
    nodes.forEach((el, i) => {
      const key = nodes.length === 1 ? selector : `${selector}[${i}]`;
      const initial = rect(el);
      boxes[key] = coords(initial);
      if (!initial.width || !initial.height) { errors.add(`${key}: hidden or empty`); return; }
      const restore = scroll && reveal(el, key);
      const r = rect(el);
      bounds(el, r, key);
      expect(visible(el), `${key}: invisible or inert`);
      const control = el.matches('button,select,a,summary');
      if (control) {
        expect(!el.matches(':disabled,[aria-disabled=true],[aria-hidden=true]'), `${key}: disabled or hidden`);
        if (el.matches('button,summary')) { minH = Math.max(minH, 24); minW = Math.max(minW, 24); }
      }
      expect(r.width >= minW && r.height >= minH, `${key}: ${coords(r).slice(2).join('×')} < minimum ${minW}×${minH}`);
      hit(el, r, key);
      let lines = [];
      if (frame) {
        expect(el.scrollWidth <= el.clientWidth + 1, `${key}: horizontal overflow ${el.scrollWidth} > ${el.clientWidth}`);
      } else if (el.matches('select')) {
        expect(el.selectedOptions[0]?.text.trim() && (el.labels.length || el.getAttribute('aria-label')), `${key}: unnamed select`);
      } else if (icon) {
        expect(el.getAttribute('aria-label')?.trim(), `${key}: missing accessible name`);
      } else {
        lines = textRects(el, key);
        expect(lines.length > 0, `${key}: missing visible text`);
        if (pattern) expect(pattern.test(el.innerText), `${key}: expected ${pattern}`);
      }
      // Compare peers in their original positions. For headings use glyphs,
      // not the empty padding reserved e.g. for the summary close button.
      if (!frame || el.id === 'ice' || el.id === 'answer') {
        const regions = (control && !transparent) || !lines.length ? [initial] :
          lines.map(l => new DOMRect(l.x, l.y + initial.y - r.y, l.width, l.height));
        for (const other of peers) {
          if (el.contains(other.el) || other.el.contains(el)) continue;
          expect(!regions.some(a => other.regions.some(b => overlaps(a, b))), `${key}: overlaps ${other.key}`);
        }
        peers.push({el, key, regions});
      }
      if (restore) restore();
    });
  }

  const see = (...selectors) => selectors.forEach(s => check(s));
  const reachable = (...selectors) => selectors.forEach(s => check(s, {scroll: true}));
  const frame = selector => check(selector, {frame: true});
  function rink() {
    check('#ice', {frame: true, minW: width * .75, minH: Math.min(200, width * .24)});
    const ice = document.querySelector('#ice');
    if (!ice) return;
    // A panel background can hide the lower board even before its text does.
    for (const panel of document.querySelectorAll('#rail, #challenge:not([hidden])')) {
      expect(rect(ice).bottom <= rect(panel).top + 1, `rink: ${id(panel)} overlaps #ice`);
    }
    for (const s of ['#figures > g', '.iw-net', '#disk']) {
      expect([...ice.querySelectorAll(s)].some(el => visible(el) && overlaps(rect(el), rect(ice))), `rink: no visible ${s}`);
    }
  }
  function shopHeader() {
    frame('#profile[open]');
    reachable('#shopTitle', '#shopStars', '#shop form button');
  }

  switch (state) {
    case 'plaza':
      frame('#profile[open]'); frame('#plaza');
      see('#shopTitle', '#shopStars', '#plazaPause[aria-pressed=true]', '#plaza >>> select');
      check('#plaza >>> .place', {count: 6});
      break;
    case 'coach':
      frame('#coach[open]');
      see('#coachTitle', '#coachTrack', '#coachGo', '#coachFree', '#coachLeague', '#coachTips', '#coachPlan');
      expect(!document.querySelector('#coachSchedule').getClientRects().length, 'calendar already open');
      expect(!document.querySelector('#coachWords').getClientRects().length, 'words already open');
      break;
    case 'coachGuide':
      see('#coachWords', '#coachGuide .coach-return');
      break;
    case 'coachPlan':
      see('#coachSchedule .coach-return');
      reachable('#coachTotals', '#coachList [aria-current=step]');
      check('#coachList summary', {count: 'many', scroll: true});
      break;
    case 'drills':
      frame('#drillBoard[open]');
      check('#drillHeading', {pattern: /^Эпизоды$/});
      check('#drillBoard form button', {pattern: /^← На лёд$/, minW: 44, minH: 44});
      check('#drillBoard .drillSheet button', {count: 26, minW: 44, minH: 44, scroll: true});
      break;
    case 'training': case 'free': case 'match': case 'match-large': case 'pause': case 'final': {
      rink();
      if (width > 740) see('#title');
      check('#status', {pattern: {pause: /Перерыв/, final: /Матч окончен/}[state]});
      see('#action');
      if (state !== 'final') see('#count');
      if (state !== 'pause') see('#number');
      if (state === 'free' || state === 'training') see('#points', '#club', 'header [data-shop]', '#coachBack');
      else see('#cupExit', '#cupScore', '#cupStars');
      if (state === 'pause' || state === 'final') {
        expect(!document.querySelector('#challenge')?.getClientRects().length, 'challenge still visible');
        if (state === 'pause') see('#cupContinue');
        else see('#cupReplay', '#explain');
        break;
      }
      frame('#challenge');
      see('#question', '#help');
      reachable('#explain');
      if (state === 'training') {
        check('#activities button', {count: 3, minH: 44});
      } else {
        if (state === 'free') {
          see('#topic', '#restart', '#preview');
          check('#modes button', {count: resumed ? 6 : 5, minW: 44, minH: 44});
        } else see('#feedback');
        frame('#answer');
        check('#answer .flap', {frame: true, count: 4});
        if (state === 'match-large' || (state === 'free' && resumed)) {
          // SplitFlap's first text node is the live value. Neither aria-label
          // nor the decorative half-cards prove that a letter was painted.
          check('#answer .flap.filled', {pattern: /^p$/i});
          const first = document.querySelector('#answer .flap');
          expect(first?.classList.contains('filled') && /^p$/i.test(first.firstChild?.nodeValue), 'first flap: expected P');
        }
        check('#keys button', {count: 28, minH: state === 'match-large' ? 44 : 28});
        see(`#size[aria-pressed=${state === 'match-large'}]`);
      }
      break;
    }
    case 'summary':
      frame('#summary[open]');
      // The transparent 48px close target includes space around the × glyph.
      check('#summary form button', {scroll: true, transparent: true, minW: 44, minH: 44});
      reachable('#result', '#report', '#resultLevel', '#repeat', '#next', '#summary [data-shop]');
      check('.rw-score > div', {count: 'many', scroll: true});
      check('.rw-score > div:last-child b', {pattern: /\d/, scroll: true});
      break;
    case 'shop': case 'checkout':
      shopHeader();
      reachable('#plazaBack', '#equipment >>> output');
      check('#shopGrid button', {count: 2, scroll: true, minH: 44});
      check('#equipment >>> .slot', {count: 10, scroll: true, minH: 44});
      if (state === 'checkout') {
        frame('#checkout'); see('#checkout strong'); check('#buy', {pattern: /Купить.*\d/, minH: 44});
      }
      break;
    case 'locker':
      shopHeader();
      check('#roomSquad button', {count: 6, icon: true, scroll: true});
      check('#roomStage', {frame: true, scroll: true});
      reachable('#roomKit', '#roomBench [data-bay=sticks]', '#roomSection', '#roomStatus', '#roomBack', '#roomShop');
      check('#locker .delivered', {icon: true, scroll: true});
      break;
    case 'workshop':
      see('header a', '#motions[aria-pressed=true]', '#library', '#attacks summary', '#resetKit', '#check:not(.bad)');
      rink();
      see('#title', '#bar label', '#replay', '#info');
      for (const [selector, minW] of [['#skin', 44], ['#sticks', 44], ['#pucks', 44], ['#speed', 112], ['#power', 146]]) {
        check(selector, {minW, minH: 44});
      }
      check('#catalog button', {count: 'many', scroll: true});
      break;
    default: throw Error(`Unknown state: ${state}`);
  }
  return {boxes, scrolled, errors: [...errors]};
};
