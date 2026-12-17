  // Market news tab.
  (() => {
    const sec = (name) => (hx.rows('news') || []).filter((r) => r.section === name);
    const meta = () => sec('meta')[0] || {};
    const first = () => (hx.rows('news') || [])[0] || {};
    const pct = (v) => (v == null ? '—' : (+v).toFixed(2) + '%');
    const day = (d) => { const t = hx.parse(d); return t ? hx.fmtDate(t) + ', ' + t.getUTCFullYear() : d; };
    const empty = (el, tag) => { if (!hx.rows('news')) { hx.placeholder(el, tag); return true; } return false; };

    dash.draw('nw-headline', (el) => { el.textContent = meta().headline || '—'; });
    dash.draw('nw-lede', (el) => { el.textContent = meta().lede || ''; });
    dash.draw('nw-plain', (el) => {
      if (empty(el)) return;
      el.replaceChildren(...sec('plain').map((r) => hx.el('li', null, r.text)));
    });
    dash.draw('nw-say', (el) => {
      if (empty(el, 'p')) return;
      el.replaceChildren(...sec('say').map((r) => {
        const d = hx.el('div'); d.append(hx.el('h3', null, r.who), hx.el('blockquote', null, '\u201C' + r.line + '\u201D'));
        return d;
      }));
    });
    dash.draw('nw-asof', (el) => {
      const r = first();
      if (!r.as_of) { el.replaceChildren(); return; }
      const kids = [hx.chip('Updated ' + day(r.as_of))];
      if (r.next_refresh) kids.push(hx.chip('Next refresh ' + day(r.next_refresh)));
      el.replaceChildren(...kids);
    });

    dash.draw('nw-rates-tiles', (el) => {
      if (empty(el, 'p')) return;
      el.replaceChildren(...sec('rate').map((r) => {
        const t = hx.el('div', 'hx-tile');
        t.append(hx.el('span', 'hx-tile-label', r.label), hx.el('span', 'hx-tile-value', pct(r.value)));
        if (r.prev != null && r.value != null) {
          const dlt = +(r.value - r.prev).toFixed(2);
          const cls = dlt > 0 ? 'nw-up' : dlt < 0 ? 'nw-down' : 'flat';
          t.append(hx.el('span', 'hx-delta ' + cls, dlt === 0 ? 'No change' : (dlt > 0 ? '▲ ' : '▼ ') + Math.abs(dlt).toFixed(2) + ' pts'));
        }
        if (r.note) t.append(hx.el('span', 'hx-tile-meta', r.note));
        return t;
      }));
    });

    dash.draw('nw-best', (el) => {
      if (empty(el, 'p')) return;
      el.replaceChildren(...sec('best_rate').map((r) => {
        const c = hx.el('div', 'nw-rate');
        c.append(hx.el('span', 'hx-sub', r.term), hx.el('b', null, pct(r.rate)));
        if (r.detail) c.append(hx.el('span', 'hx-sub', r.detail));
        return c;
      }));
    });
    dash.draw('nw-best-src', (el) => {
      const r = sec('best_rate')[0];
      el.textContent = r ? 'From ' + r.source + ', ' + day(r.date) + '. Variable rates move with prime.' : '';
    });

    const payment = (amt, rate) => {
      const r = Math.pow(1 + rate / 200, 1 / 6) - 1; const n = 300;
      return r === 0 ? amt / n : (amt * r) / (1 - Math.pow(1 + r, -n));
    };
    dash.draw('nw-pay', (el) => {
      if (empty(el, 'p')) return;
      const inp = document.getElementById('nw-amt');
      if (inp && !inp.dataset.wired) { inp.dataset.wired = '1'; inp.addEventListener('input', () => dash.draw('nw-pay')); }
      const amt = Math.max(0, +(inp && inp.value) || 600000);
      const base = (sec('best_rate').find((r) => /variable/i.test(r.term) && /5/.test(r.term)) || sec('best_rate')[0] || {}).rate;
      if (base == null) { hx.placeholder(el, 'p'); return; }
      const p0 = payment(amt, base);
      const money = (v) => '$' + Math.round(v).toLocaleString('en-CA');
      el.replaceChildren(...[0, 0.25, 0.5, 0.75].map((bump) => {
        const p = payment(amt, base + bump);
        const d = hx.el('div');
        d.append(hx.el('small', null, bump ? '+' + bump.toFixed(2) + ' pts (' + (base + bump).toFixed(2) + '%)' : 'Today (' + base.toFixed(2) + '% variable)'), hx.el('b', null, money(p)), hx.el('small', null, bump ? '+' + money(p - p0) + ' a month' : 'per month'));
        return d;
      }));
    });

    dash.draw('nw-timeline', (el) => {
      if (empty(el)) return;
      el.replaceChildren(...sec('timeline').map((r) => {
        const li = hx.el('li', r.state || '');
        li.append(hx.el('span', 'nw-date', day(r.date)), hx.el('strong', null, r.title), hx.el('p', null, r.note || ''));
        return li;
      }));
    });

    const cols = ['#6f7cc4', '#c8102e', '#e3a33b'];
    document.documentElement.style.setProperty('--nw-c0', cols[0]);
    document.documentElement.style.setProperty('--nw-c1', cols[1]);
    document.documentElement.style.setProperty('--nw-c2', cols[2]);

    dash.draw('nw-prime', (el) => {
      if (empty(el, 'p')) return;
      const rows = sec('prime_path');
      if (!rows.length || !el.offsetParent) { if (!rows.length) el.replaceChildren(hx.el('p', 'hx-placeholder', 'No prime outlook yet.')); return; }
      const W = el.clientWidth || 640, H = 240, m = { top: 16, right: 54, bottom: 26, left: 44 };
      const keys = ['low', 'mid', 'high'];
      const vals = rows.flatMap((r) => keys.map((k) => +r[k]));
      const y = d3.scaleLinear().domain([d3.min(vals) - 0.15, d3.max(vals) + 0.15]).range([H - m.bottom, m.top]);
      const x = d3.scalePoint().domain(rows.map((r) => r.date)).range([m.left, W - m.right]).padding(0.2);
      const svg = d3.create('svg').attr('width', '100%').attr('viewBox', `0 0 ${W} ${H}`).attr('role', 'img').attr('aria-label', 'Prime rate scenarios to June');
      y.ticks(5).forEach((t) => {
        svg.append('line').attr('x1', m.left).attr('x2', W - m.right).attr('y1', y(t)).attr('y2', y(t)).style('stroke', 'var(--color-border-line)');
        svg.append('text').attr('x', m.left - 6).attr('y', y(t) + 4).attr('text-anchor', 'end').text(t.toFixed(2) + '%');
      });
      rows.forEach((r) => svg.append('text').attr('x', x(r.date)).attr('y', H - 6).attr('text-anchor', 'middle').text(r.date));
      keys.forEach((k, i) => {
        const line = d3.line().x((r) => x(r.date)).y((r) => y(+r[k]) + (i - 1) * 1.5);
        svg.append('path').attr('d', line(rows)).style('fill', 'none').style('stroke', cols[i]).style('stroke-width', k === 'mid' ? 3 : 2);
        rows.forEach((r) => svg.append('circle').attr('cx', x(r.date)).attr('cy', y(+r[k]) + (i - 1) * 1.5).attr('r', k === 'mid' ? 4 : 3).style('fill', cols[i]));
      });
      const last = rows[rows.length - 1];
      svg.append('text').attr('class', 'hx-val').attr('x', x(last.date) + 8).attr('y', y(+last.mid) + 4).text((+last.mid).toFixed(2) + '%');
      el.replaceChildren(svg.node());
    });

    dash.draw('nw-local', (el) => {
      if (empty(el, 'p')) return;
      el.replaceChildren(...sec('local').map((r) => {
        const t = hx.el('div', 'hx-tile');
        t.append(hx.el('span', 'hx-tile-label', r.label), hx.el('span', 'hx-tile-value', r.value));
        if (r.change != null) t.append(hx.el('span', 'hx-delta ' + (r.change > 0 ? 'good' : r.change < 0 ? 'bad' : 'flat'), (r.change > 0 ? '▲ ' : r.change < 0 ? '▼ ' : '') + Math.abs(r.change).toFixed(1) + '% vs last year'));
        if (r.note) t.append(hx.el('span', 'hx-tile-meta', r.note));
        return t;
      }));
    });

    dash.draw('nw-types', (el) => {
      if (empty(el, 'p')) return;
      const rows = sec('local_type');
      if (!rows.length || !el.offsetParent) return;
      const W = el.clientWidth || 640, narrow = W < 520, rowH = narrow ? 50 : 34;
      const labelW = narrow ? 0 : 120, m = { top: 8, right: 16, bottom: 8 };
      const H = rows.length * rowH + m.top + m.bottom;
      const max = Math.max(1, d3.max(rows, (r) => Math.abs(r.change)));
      const x = d3.scaleLinear().domain([-max, max]).range([labelW + 10, W - m.right - (narrow ? 0 : 230)]);
      const svg = d3.create('svg').attr('width', '100%').attr('viewBox', `0 0 ${W} ${H}`).attr('role', 'img').attr('aria-label', 'Benchmark price change vs last year by property type');
      svg.append('line').attr('x1', x(0)).attr('x2', x(0)).attr('y1', 0).attr('y2', H).style('stroke', 'var(--color-border-line)');
      rows.forEach((r, i) => {
        const y0 = m.top + i * rowH, barY = narrow ? y0 + 20 : y0 + 8, bh = 16;
        svg.append('text').attr('x', 0).attr('y', narrow ? y0 + 13 : barY + 12).style('fill', 'var(--color-fg)').text(r.type);
        svg.append('rect').attr('x', Math.min(x(0), x(r.change))).attr('y', barY).attr('height', bh).attr('rx', 3)
          .attr('width', Math.max(2, Math.abs(x(r.change) - x(0)))).style('fill', r.change >= 0 ? 'var(--color-ok)' : 'var(--color-bad)');
        svg.append('text').attr('class', 'hx-val').attr('x', r.change >= 0 ? x(r.change) + 6 : x(r.change) - 6).attr('text-anchor', r.change >= 0 ? 'start' : 'end').attr('y', barY + 12)
          .text((r.change > 0 ? '+' : '') + r.change.toFixed(1) + '%');
        if (!narrow) svg.append('text').attr('x', W - 230).attr('y', barY + 12).text(r.months != null ? r.months.toFixed(2) + ' months of supply' : '');
      });
      const notes = hx.el('ul', 'hx-list');
      rows.filter((r) => r.note).forEach((r) => { const li = hx.el('li'); li.append(hx.el('p', null, r.type + ': ' + r.note)); notes.append(li); });
      el.replaceChildren(hx.el('p', 'hx-sub', 'Benchmark price change vs last year, by type'), svg.node(), notes);
    });

    dash.draw('nw-economy', (el) => {
      if (empty(el)) return;
      const arrow = { up: '▲', down: '▼', flat: '▬' };
      el.replaceChildren(...sec('economy').map((r) => {
        const li = hx.el('li'); const top = hx.el('div', 'hx-list-top');
        top.append(hx.el('b', null, r.label), hx.el('span', null, r.value + ' ' + (arrow[r.trend] || '')));
        li.append(top, hx.el('p', null, r.note || ''));
        return li;
      }));
    });

    dash.draw('nw-points', (el) => {
      if (empty(el, 'p')) return;
      const rows = sec('point');
      const groups = [...new Set(rows.map((r) => r.group))];
      el.replaceChildren(...groups.map((g) => {
        const box = hx.el('div'); box.append(hx.el('h3', null, g));
        const ul = hx.el('ul'); rows.filter((r) => r.group === g).forEach((r) => ul.append(hx.el('li', null, r.text)));
        box.append(ul); return box;
      }));
    });

    const link = (url, text) => { const a = document.createElement('a'); a.href = url; a.target = '_blank'; a.rel = 'noopener'; a.textContent = text; return a; };
    dash.draw('nw-headlines', (el) => {
      if (empty(el)) return;
      el.replaceChildren(...sec('headline').map((r) => {
        const li = hx.el('li'); const top = hx.el('div', 'hx-list-top');
        top.append(r.url ? link(r.url, r.title) : hx.el('b', null, r.title), hx.el('span', 'hx-sub', day(r.date)));
        li.append(top, hx.el('p', null, r.why + (r.source ? ' (' + r.source + ')' : '')));
        return li;
      }));
    });
    dash.draw('nw-upcoming', (el) => {
      if (empty(el)) return;
      el.replaceChildren(...sec('upcoming').map((r) => {
        const li = hx.el('li'); const top = hx.el('div', 'hx-list-top');
        top.append(hx.el('b', null, r.label), hx.el('span', 'hx-sub', day(r.date)));
        li.append(top); return li;
      }));
    });
    dash.draw('nw-sources', (el) => {
      const rows = sec('source');
      if (!rows.length) { el.replaceChildren(); return; }
      const kids = [document.createTextNode('Sources: ')];
      rows.forEach((r, i) => { if (i) kids.push(document.createTextNode(' · ')); kids.push(link(r.url, r.label)); });
      el.replaceChildren(...kids);
    });

    // Charts measure their width, so redraw when the tab opens.
    document.querySelectorAll('.hx-nav[data-view="news"]').forEach((b) => b.addEventListener('click', () => setTimeout(() => { dash.draw('nw-prime'); dash.draw('nw-types'); }, 0)));
  })();

