/* Turns Sales Report rows (objects keyed by the CSV's own headers) into Wrapped stats. Pure, no DOM. */
(function (root) {
  const num = v => { const n = parseFloat(String(v ?? '').replace(/[$,]/g, '')); return isFinite(n) ? n : 0; };
  const clean = (s, set) => {
    let n = String(s || '').trim()
      .replace(/^(magic|pok[eé]mon|one piece|yu-gi-oh!?|lorcana)\s+-\s+/i, '')
      .replace(/\s+-\s+(near mint|lightly played|moderately played|heavily played|damaged|unopened|sealed)(\s+foil)?$/i, '');
    const sl = (set || '').toLowerCase();
    if (sl && n.toLowerCase().startsWith(sl + ': ')) n = n.slice(sl.length + 2);
    else if (sl && n.toLowerCase().startsWith(sl + ' ')) n = n.slice(sl.length + 1).replace(/\s+#?\d+[a-z]?$/i, '');
    n = n.replace(/\s+\(\d{2,4}\)$/, '');
    return n.replace(/\s+-\s+#?\d+[a-z]?\/\d+.*$/i, '').replace(/\s+-\s+#?\d+[a-z]?(?=\s|$)/i, '').replace(/\s+\(\d{2,4}\)$/, '').trim();
  };
  const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const top = (m, k = 'v') => [...m.entries()].sort((a, b) => b[1][k] - a[1][k]);
  const add = (m, key, o) => { if (!key) return; const c = m.get(key) || { v: 0, u: 0, n: new Set() }; c.v += o.v; c.u += o.u; if (o.n) c.n.add(o.n); m.set(key, c); };

  function compute(rows) {
    const need = ['Date', 'Platform', 'Order ID', 'Product', 'Quantity', 'Line Total (USD)'];
    const miss = need.filter(h => !rows.length || !(h in rows[0]));
    if (miss.length) throw new Error('This file is missing ' + miss.join(', ') + '. Export it from Reports, then Sales Report, in SortSwift.');
    const ch = new Map(), game = new Map(), card = new Map(), set = new Map(), ord = new Map(), mon = new Map(), state = new Map();
    const dow = Array(7).fill(0).map(() => new Set()), hr = Array(24).fill(0).map(() => new Set());
    let rev = 0, units = 0, nm = 0, lines = 0, first = null, last = null, big = null;
    for (const r of rows) {
      const t = new Date(r['Date']); if (isNaN(t)) continue;
      const q = num(r['Quantity']) || 1, v = num(r['Line Total (USD)']) - num(r['Refunded Amount (USD)']);
      const id = r['Order ID'] || r['Date'], name = clean(r['Product'], r['Set']) || 'Unnamed item';
      lines++; rev += v; units += q;
      if (!first || t < first) first = t; if (!last || t > last) last = t;
      if (r['Condition'] === 'NM') nm += q;
      add(ch, r['Platform'], { v, u: q, n: id }); add(game, r['Game'], { v, u: q, n: id });
      const tid = String(r['TCGplayer Id'] || '').trim(), hasId = /^\d+$/.test(tid);
      const ck = hasId ? 'id:' + tid : 'n:' + name.toLowerCase();
      add(card, ck, { v, u: q }); const cc = card.get(ck);
      cc.id = hasId ? tid : ''; cc.game = cc.game || r['Game'] || ''; cc.set = cc.set || r['Set'] || '';
      cc.names = cc.names || new Map(); cc.names.set(name, (cc.names.get(name) || 0) + q);
      add(set, r['Set'], { v, u: q });
      add(state, r['Buyer Region'], { v, u: q, n: id });
      const mk = t.getFullYear() * 100 + t.getMonth(); add(mon, mk, { v, u: q, n: id });
      const o = ord.get(id) || { v: 0, u: 0, p: r['Platform'], t }; o.v += v; o.u += q; ord.set(id, o);
      dow[t.getDay()].add(id); hr[t.getHours()].add(id);
      const up = num(r['Unit Price (USD)']) || v / q;
      if (!big || up > big.price) big = { name, set: r['Set'] || '', price: up, platform: r['Platform'], t, id: /^\d+$/.test(String(r['TCGplayer Id'] || '').trim()) ? String(r['TCGplayer Id']).trim() : '', game: r['Game'] || '' };
    }
    if (!lines) throw new Error('No sales with a readable date were found in this file.');
    const orders = [...ord.values()], nOrd = orders.length;
    const bigOrd = orders.sort((a, b) => b.u - a.u || b.v - a.v)[0];
    const months = [...mon.entries()].sort((a, b) => a[0] - b[0]).map(([k, c]) => ({ label: MONTHS[k % 100], year: Math.floor(k / 100), v: c.v, o: c.n.size }));
    const dCount = dow.map(s => s.size), hCount = hr.map(s => s.size);
    const bestDay = dCount.indexOf(Math.max(...dCount)), bestHr = hCount.indexOf(Math.max(...hCount));
    const channels = [...ch.entries()].map(([k, c]) => ({ name: k, v: c.v, u: c.u, o: c.n.size })).sort((a, b) => b.o - a.o);
    const games = top(game, 'u').map(([k, c]) => ({ name: k, v: c.v, u: c.u }));
    const pick = m => [...m.entries()].sort((a, b) => b[1] - a[1] || a[0].length - b[0].length)[0][0];
    const cards = top(card, 'u').map(([k, c]) => ({ name: pick(c.names), u: c.u, v: c.v, game: c.game, set: c.set, id: c.id }));
    const sets = top(set, 'u').map(([k, c]) => ({ name: k, v: c.v, u: c.u }));
    const states = [...state.entries()].map(([k, c]) => ({ name: k, o: c.n.size })).sort((a, b) => b.o - a.o);
    const bestMonth = [...months].sort((a, b) => b.o - a.o)[0];
    return {
      first, last, rev, units, lines, orders: nOrd, avg: rev / nOrd, nmShare: nm / units,
      channels, games, cards, sets, states, months, bestMonth, big, bigOrd,
      bestDay: DAYS[bestDay], bestDayOrders: dCount[bestDay], bestHr, bestHrOrders: hCount[bestHr], dCount
    };
  }
  root.WrappedCompute = compute;
})(typeof window !== 'undefined' ? window : globalThis);
