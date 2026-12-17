
  const one = (field) => (el) => {
    const r = hx.rows('summary');
    el.textContent = r && r[0] && r[0][field] ? r[0][field] : '—';
  };
  // The full morning briefing (summary.briefing, Markdown from briefings/<date>.md).
  // Built with textContent only, never innerHTML, so nothing in the text can run.
  dash.draw('briefing', (el) => {
    const sum = hx.rows('summary');
    if (!sum) { hx.placeholder(el, 'p'); return; }
    const md = (sum[0] && sum[0].briefing) || '';
    if (!md.trim()) { el.replaceChildren(hx.el('p', 'hx-brief-empty', "This morning's briefing isn't on the page yet. It arrives with the 9 AM refresh.")); return; }
    const inline = (parent, text) => {
      String(text).split(/(\*\*[^*]+\*\*)/).forEach((part) => {
        if (/^\*\*[^*]+\*\*$/.test(part)) parent.append(hx.el('strong', null, part.slice(2, -2)));
        else if (part) parent.append(document.createTextNode(part.replace(/`/g, '')));
      });
      return parent;
    };
    const out = [];
    let sec = null, list = null, sub = null;
    const newSec = (title) => {
      sec = hx.el('div', 'hx-brief-sec');
      if (title) sec.append(hx.el('h3', null, title));
      if (/^top 3|^bottom line|^did you forget/i.test(title || '')) sec.classList.add('is-wide');
      out.push(sec); list = null; sub = null;
    };
    md.split('\n').forEach((raw) => {
      const line = raw.replace(/\s+$/, '');
      if (/^# /.test(line)) return;
      if (/^#{2,3} /.test(line)) { newSec(line.replace(/^#+\s*/, '')); return; }
      if (!line.trim()) { list = null; sub = null; return; }
      if (!sec) newSec('');
      const m = line.match(/^(\s*)([-*]|\d+\.)\s+(.*)$/);
      if (m) {
        const nested = m[1].length >= 2 && list;
        const ordered = /\d/.test(m[2]);
        if (nested) {
          if (!sub) { sub = hx.el('ul'); (list.lastElementChild || list).append(sub); }
          sub.append(inline(hx.el('li'), m[3]));
        } else {
          if (!list || (list.tagName === 'OL') !== ordered) { list = hx.el(ordered ? 'ol' : 'ul'); sec.append(list); }
          sub = null;
          list.append(inline(hx.el('li'), m[3]));
        }
        return;
      }
      list = null; sub = null;
      sec.append(inline(hx.el('p'), line.trim()));
    });
    el.replaceChildren(...out);
  });
  dash.draw('day', one('day_label'));
  dash.draw('where', one('where'));
  dash.draw('headline', one('headline'));

  dash.draw('stats', (el) => {
    const rows = hx.rows('stats');
    if (!rows) { hx.placeholder(el, 'div'); return; }
    el.replaceChildren(...rows.map((r, i) => {
      const t = hx.el('div', 'hx-tile');
      t.id = 'stat-' + r.id;
      t.append(hx.el('span', 'hx-tile-label', r.label));
      if (r.value == null) {
        t.append(hx.mark(hx.el('span', 'hx-tile-value is-empty', 'Not logged'), 'stats', 'value', i));
      } else {
        const v = hx.mark(hx.el('span', 'hx-tile-value', d3.format(',')(r.value)), 'stats', 'value', i);
        t.append(v);
        if (r.target) {
          const bar = hx.el('div', 'hx-bar'); const fill = hx.el('span');
          fill.style.width = Math.min(100, (r.value / r.target) * 100) + '%';
          bar.append(fill); t.append(bar);
        }
        if (r.prev != null && r.good !== 'none') {
          const diff = r.value - r.prev;
          const better = r.good === 'down' ? diff < 0 : diff > 0;
          const tone = diff === 0 ? 'flat' : better ? 'good' : 'bad';
          const txt = diff === 0 ? 'No change ' : (diff > 0 ? '▲ ' : '▼ ') + d3.format(',')(Math.abs(diff)) + ' ';
          const d = hx.el('span', 'hx-delta ' + tone, txt);
          d.append(hx.mark(hx.el('span', 'hx-muted', 'from ' + d3.format(',')(r.prev)), 'stats', 'prev', i));
          t.append(d);
        }
      }
      t.append(hx.mark(hx.el('span', 'hx-tile-meta', r.window), 'stats', 'window', i));
      if (r.note) t.append(hx.mark(hx.el('span', 'hx-tile-meta', r.note), 'stats', 'note', i));
      return t;
    }));
  });

  dash.draw('actions', (el) => {
    const rows = hx.rows('actions');
    if (!rows) { hx.placeholder(el); return; }
    el.replaceChildren(...rows.map((r, i) => {
      const date = r.date || '';
      if (date) hxTicks.watch(date, () => dash.draw('actions'), 'actions');
      const done = !!((hxTicks.get(date).actions || {})['a' + r.rank] || {}).done;
      const li = hx.el('li', 'hx-action' + (done ? ' is-done' : ''));
      li.append(hx.mark(hx.el('span', 'hx-num', String(r.rank)), 'actions', 'rank', i));
      const body = hx.el('div');
      body.append(hx.mark(hx.el('p', 'hx-action-title', r.action), 'actions', 'action', i));
      body.append(hx.mark(hx.el('p', 'hx-action-why', r.why), 'actions', 'why', i));
      const chips = hx.el('div', 'hx-chips');
      if (r.when) chips.append(hx.mark(hx.chip(r.when, 'red'), 'actions', 'when', i));
      if (r.owner) chips.append(hx.mark(hx.chip(r.owner), 'actions', 'owner', i));
      body.append(chips);
      li.append(body);
      const box = hx.el('input', 'hx-tick');
      box.type = 'checkbox';
      box.id = 'action-tick-' + r.rank;
      box.checked = done;
      box.disabled = !date || hxTicks.available === false;
      box.setAttribute('aria-label', 'Mark done: ' + r.action);
      box.onchange = () => hxTicks.write(date, 'actions', 'a' + r.rank, { done: box.checked, action: r.action });
      li.append(box);
      return li;
    }));
    if (window.hxCap) hxCap(el, 'actions');
    setTimeout(() => dash.draw('bottom_line'), 0);
  });

  dash.draw('schedule', (el) => {
    const rows = hx.rows('schedule');
    if (!rows) { hx.placeholder(el); return; }
    if (!rows.length) { const li = hx.el('li', 'hx-placeholder', 'Nothing on the calendar today.'); el.replaceChildren(li); return; }
    el.replaceChildren(...rows.map((r, i) => {
      const li = hx.el('li');
      li.append(hx.mark(hx.el('span', 'hx-time', r.time), 'schedule', 'time', i));
      li.append(hx.el('span', 'hx-dot' + (r.flag ? ' flag' : '')));
      const b = hx.el('div');
      b.append(hx.mark(hx.el('p', 'hx-ev-title', r.title), 'schedule', 'title', i));
      if (r.note) b.append(hx.mark(hx.el('p', 'hx-ev-note', r.note), 'schedule', 'note', i));
      if (r.flag) { const c = hx.el('div', 'hx-chips'); c.append(hx.mark(hx.chip(r.flag, 'warn'), 'schedule', 'flag', i)); b.append(c); }
      li.append(b);
      return li;
    }));
  });

  dash.draw('clients', (el) => {
    const rows = hx.rows('clients');
    if (!rows) { hx.placeholder(el, 'div'); return; }
    // the agent ticks each client once their update is sent. Ticks save to ticks/<date>.clients.<key>.
    const sum = hx.rows('summary');
    const date = (sum && sum[0] && sum[0].date) || new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Edmonton', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
    hxTicks.watch(date, () => dash.draw('clients'), 'clients');
    const ticks = hxTicks.get(date).clients || {};
    const can = hxTicks.available !== false;
    const keyOf = (r) => (r.type + '-' + r.name).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
    const isSent = (r) => { const t = ticks[keyOf(r)]; return t ? !!t.done : r.status === 'sent'; };
    const label = { draft: 'Draft ready', to_do: '' };
    const groups = [['Seller', 'Sellers: weekly update'], ['Buyer', 'Buyers: market touch-base']];
    el.replaceChildren(...groups.map(([type, title]) => {
      const g = hx.el('div');
      const list = rows.map((r, i) => [r, i]).filter(([r]) => r.type === type);
      const done = list.filter(([r]) => isSent(r)).length;
      g.append(hx.el('h3', null, title));
      const bar = hx.el('div', 'hx-bar'); const fill = hx.el('span');
      fill.style.width = (list.length ? (done / list.length) * 100 : 0) + '%';
      bar.append(fill); g.append(bar);
      g.append(hx.el('p', 'hx-count', done + ' of ' + list.length + ' sent'));
      const ul = hx.el('ul', 'hx-todo-list');
      list.forEach(([r, i]) => {
        const k = keyOf(r);
        const on = isSent(r);
        const li = hx.el('li', 'hx-todo' + (on ? ' is-done' : ''));
        const box = document.createElement('input');
        box.className = 'hx-tick';
        box.type = 'checkbox'; box.id = 'client-' + k; box.checked = on; box.disabled = !can;
        box.setAttribute('aria-label', (type === 'Seller' ? 'Weekly update sent: ' : 'Touch-base sent: ') + r.name);
        box.onchange = () => hxTicks.write(date, 'clients', k, { done: box.checked, name: r.name, type: r.type });
        const lab = document.createElement('label');
        lab.htmlFor = box.id;
        lab.append(hx.mark(hx.el('b', null, r.name), 'clients', 'name', i));
        const meta = on ? 'Sent' : (label[r.status] || '');
        if (meta) lab.append(hx.el('span', null, meta));
        li.append(box, lab);
        ul.append(li);
      });
      g.append(ul);
      return g;
    }));
  });

  // MLS hit counters: each listing's searches, favourites and possibilities, read each morning.
  dash.draw('hit_counters', (el) => {
    const rows = hx.rows('hit_counters');
    if (!rows) { hx.placeholder(el, 'div'); return; }
    if (!rows.length) { el.replaceChildren(hx.el('p', 'hx-sub', 'Not pulled today (MLS needs to be signed in, in Chrome).')); return; }
    const cols = [['portals', 'In searches'], ['favs', 'Favourites'], ['poss', 'Possibilities'], ['views', 'Client views']];
    const fmt = (n) => Number(n).toLocaleString('en-CA');
    const day = (d) => d ? new Date(d + 'T12:00:00').toLocaleDateString('en-CA', { month: 'short', day: 'numeric' }) : '';
    const table = hx.el('table', 'hx-table hx-hits');
    const head = hx.el('tr');
    head.append(hx.el('th', null, 'Listing'), ...cols.map(([, l]) => hx.el('th', 'num', l)));
    const thead = hx.el('thead'); thead.append(head);
    const tbody = hx.el('tbody');
    [...rows].map((r, i) => [r, i]).sort((x, y) => (y[0].portals || 0) - (x[0].portals || 0)).forEach(([r, i]) => {
      const tr = hx.el('tr');
      const a = hx.el('td', 'addr');
      a.append(hx.mark(hx.el('b', null, r.address), 'hit_counters', 'address', i));
      if (r.since) a.append(hx.el('span', null, 'Change since ' + day(r.since)));
      tr.append(a);
      cols.forEach(([k]) => {
        const td = hx.el('td', 'num');
        td.append(hx.mark(hx.el('b', null, r[k] == null ? '—' : fmt(r[k])), 'hit_counters', k, i));
        const d = r['d_' + k];
        if (d != null) td.append(hx.el('span', 'd' + (d > 0 ? ' up' : d < 0 ? ' down' : ''), d === 0 ? 'no change' : (d > 0 ? '+' : '') + fmt(d)));
        tr.append(td);
      });
      tbody.append(tr);
    });
    table.append(thead, tbody);
    el.replaceChildren(table);
  });
  dash.draw('hit_counters_note', (el) => {
    const rows = hx.rows('hit_counters');
    const when = rows && rows[0] && rows[0].as_of ? ' Read ' + new Date(rows[0].as_of + 'T12:00:00').toLocaleDateString('en-CA', { weekday: 'short', month: 'short', day: 'numeric' }) + '.' : '';
    el.textContent = 'In searches: buyer saved searches (client portals) your listing shows up in. Favourites and possibilities: buyers who marked it.' + when;
  });

  dash.draw('goals', (el) => {
    const rows = hx.rows('goals');
    if (!rows) { hx.placeholder(el); return; }
    const pill = { on_track: ['On track', 'ok'], improving: ['Improving', 'ok'], in_progress: ['In progress', ''], at_risk: ['At risk', 'warn'], behind: ['Behind', 'bad'], not_started: ['Not started', ''], done: ['Done', 'ok'] };
    el.replaceChildren(...rows.map((r, i) => {
      const li = hx.el('li', 'hx-goal');
      const top = hx.el('div', 'hx-goal-top');
      top.append(hx.mark(hx.el('p', 'hx-goal-name', r.goal), 'goals', 'goal', i));
      const p = pill[r.status] || [r.status, ''];
      top.append(hx.mark(hx.chip(p[0], p[1]), 'goals', 'status', i));
      li.append(top);
      if (r.current != null && r.target) {
        const bar = hx.el('div', 'hx-bar'); const fill = hx.el('span');
        fill.style.width = Math.min(100, (r.current / r.target) * 100) + '%';
        bar.append(fill); li.append(bar);
        const c = hx.el('p', 'hx-goal-note');
        c.append(hx.mark(hx.el('span', null, String(r.current)), 'goals', 'current', i), document.createTextNode(' of '), hx.mark(hx.el('span', null, String(r.target)), 'goals', 'target', i));
        li.append(c);
      }
      if (r.note) li.append(hx.mark(hx.el('p', 'hx-goal-note', r.note), 'goals', 'note', i));
      return li;
    }));
  });

  dash.draw('upcoming', (el) => {
    const rows = hx.rows('upcoming');
    if (!rows) { hx.placeholder(el); return; }
    el.replaceChildren(...rows.map((r, i) => {
      const li = hx.el('li');
      const d = hx.parse(r.date);
      const dt = hx.mark(hx.el('span', 'hx-date'), 'upcoming', 'date', i);
      if (d) { dt.append(hx.el('b', null, hx.fmtDay(d)), document.createTextNode(hx.fmtDate(d))); } else { dt.textContent = r.date; }
      li.append(dt);
      li.append(hx.mark(hx.el('p', 'hx-up-text', r.label), 'upcoming', 'label', i));
      return li;
    }));
  });

  dash.draw('content', (el) => {
    const rows = hx.rows('content');
    const sum = hx.rows('summary');
    if (!rows || !sum || !sum[0]) { hx.placeholder(el, 'div'); return; }
    const today = hx.parse(sum[0].date);
    const monday = d3.utcMonday.floor(today);
    const days = d3.range(7).map((k) => d3.utcDay.offset(monday, k));
    const key = d3.utcFormat('%Y-%m-%d');
    const channels = [...new Set(rows.map((r) => r.channel))];
    const color = (ch) => dash.colors[channels.indexOf(ch) % dash.colors.length];
    const post = (r, i) => {
      const p = hx.el('div', 'hx-post');
      p.style.setProperty('--hx-c', color(r.channel));
      p.append(hx.mark(hx.el('span', 'hx-post-ch', r.channel), 'content', 'channel', i));
      p.append(hx.mark(hx.el('p', 'hx-post-piece', r.piece), 'content', 'piece', i));
      p.append(hx.mark(hx.el('p', 'hx-post-who' + (r.status === 'needs_you' ? ' needs' : ''), r.status === 'needs_you' ? 'Needs you · ' + r.who : r.who), 'content', 'who', i));
      return p;
    };
    const cols = days.map((d) => {
      const c = hx.el('div', 'hx-day' + (key(d) === key(today) ? ' is-today' : ''));
      const n = hx.el('span', 'hx-day-name');
      n.append(hx.el('b', null, hx.fmtDay(d) + ' '), document.createTextNode(hx.fmtDate(d)));
      c.append(n);
      rows.forEach((r, i) => { if (r.date === key(d)) c.append(post(r, i)); });
      return c;
    });
    const later = rows.map((r, i) => [r, i]).filter(([r]) => !r.date || !days.some((d) => key(d) === r.date));
    if (later.length) {
      const c = hx.el('div', 'hx-day');
      c.append(hx.el('span', 'hx-day-name', 'Not scheduled yet'));
      later.forEach(([r, i]) => c.append(post(r, i)));
      cols.push(c);
    }
    el.replaceChildren(...cols);
  });

  dash.draw('emails', (el) => {
    const rows = hx.rows('emails');
    if (!rows) { hx.placeholder(el); return; }
    el.replaceChildren(...rows.map((r, i) => {
      const li = hx.el('li');
      const top = hx.el('div', 'hx-list-top');
      top.append(hx.mark(hx.el('b', null, r.from), 'emails', 'from', i));
      if (r.why) top.append(hx.mark(hx.chip(r.why, /reply|waiting/i.test(r.why) ? 'warn' : ''), 'emails', 'why', i));
      li.append(top);
      li.append(hx.mark(hx.el('p', null, r.summary), 'emails', 'summary', i));
      return li;
    }));
  });

  dash.draw('team', (el) => {
    const rows = hx.rows('team');
    if (!rows) { el.replaceChildren(); return; }
    const st = { remind: ['Remind her', 'warn'], your_call: ['Your call', 'warn'], waiting_on_you: ['Waiting on you', 'bad'], check_in: ['Check in', ''], in_progress: ['In progress', 'ok'], done: ['Done', 'ok'] };
    el.replaceChildren(...rows.map((r) => {
      const tr = hx.el('tr');
      tr.append(hx.el('td', null, r.task), hx.el('td', null, r.owner));
      const td = hx.el('td'); const s = st[r.status] || [r.status, ''];
      td.append(hx.chip(s[0], s[1])); tr.append(td);
      return tr;
    }));
  });

  dash.draw('listings', (el) => {
    const d = dash.data('listing_pulse');
    if (d.status === 'error') { el.replaceChildren(hx.el('p', 'hx-placeholder', 'Failed to load')); return; }
    if (d.status !== 'ok' || !Array.isArray(d.data)) { hx.placeholder(el, 'p'); return; }
    const rows = d.data;
    if (!rows.length) { el.replaceChildren(hx.el('p', 'hx-placeholder', 'No realtor.ca numbers logged this week yet.')); return; }
    const W = el.clientWidth || 600;
    const narrow = W < 520;
    const rowH = narrow ? 46 : 30;
    const labelW = narrow ? 0 : Math.min(200, W * 0.34);
    const m = { top: 4, right: 70, bottom: 4, left: labelW };
    const H = rows.length * rowH + m.top + m.bottom;
    const max = d3.max(rows, (r) => Math.max(r.rca_views_7d, r.rca_views_prev || 0)) || 1;
    const x = d3.scaleLinear().domain([0, max]).range([m.left, W - m.right]);
    const svg = d3.create('svg').attr('width', '100%').attr('viewBox', `0 0 ${W} ${H}`).attr('role', 'img')
      .attr('aria-label', 'realtor.ca views in the last 7 days for each listing, with the week before');
    const tip = hx.el('div', 'hx-tip'); tip.hidden = true;
    rows.forEach((r, i) => {
      const y0 = m.top + i * rowH;
      const barY = narrow ? y0 + 20 : y0 + 6;
      const bh = narrow ? 14 : 16;
      const g = svg.append('g');
      g.append('text').attr('x', narrow ? 0 : 0).attr('y', narrow ? y0 + 13 : barY + 12).text(r.address);
      g.append('rect').attr('x', x(0)).attr('y', barY).attr('height', bh).attr('rx', 3)
        .attr('width', Math.max(2, x(r.rca_views_7d) - x(0))).style('fill', dash.colors[0]);
      if (r.rca_views_prev != null) {
        g.append('line').attr('x1', x(r.rca_views_prev)).attr('x2', x(r.rca_views_prev)).attr('y1', barY - 3).attr('y2', barY + bh + 3)
          .style('stroke', 'var(--color-fg)').style('stroke-width', 2);
      }
      const diff = r.rca_views_prev != null ? r.rca_views_7d - r.rca_views_prev : null;
      g.append('text').attr('class', 'hx-val').attr('x', x(Math.max(r.rca_views_7d, r.rca_views_prev || 0)) + 6).attr('y', barY + 12)
        .text(r.rca_views_7d + (diff == null ? '' : diff >= 0 ? '  ▲' + diff : '  ▼' + Math.abs(diff)));
      g.append('rect').attr('x', 0).attr('y', y0).attr('width', W).attr('height', rowH).style('fill', 'transparent')
        .on('pointerenter pointermove', (ev) => {
          tip.replaceChildren(hx.el('b', null, r.address), hx.el('div', null, 'Views, 7 days: ' + r.rca_views_7d + (r.rca_views_prev != null ? ' (week before ' + r.rca_views_prev + ')' : '')),
            hx.el('div', null, 'MLS favourites: ' + (r.mls_fav ?? '—') + (r.mls_fav_prev != null ? ' (was ' + r.mls_fav_prev + ')' : '')), hx.el('div', null, 'Days on market: ' + (r.dom ?? '—')));
          tip.hidden = false;
          const b = el.getBoundingClientRect();
          const px = Math.min(ev.clientX - b.left + 12, b.width - 250);
          tip.style.left = Math.max(0, px) + 'px'; tip.style.top = (ev.clientY - b.top + 12) + 'px';
        })
        .on('pointerleave', () => { tip.hidden = true; });
    });
    el.replaceChildren(svg.node(), tip);
  });

  dash.draw('projects', (el) => {
    const rows = hx.rows('projects');
    if (!rows) { hx.placeholder(el, 'div'); return; }
    const groups = [
      ['waiting_on_you', 'Waiting on you'], ['moving', 'Moving'], ['waiting_on_others', 'Waiting on others'],
      ['stalled', 'Slipping'], ['not_started', 'Not started yet'], ['done', 'Done recently'],
    ];
    const tone = { waiting_on_you: 'red', moving: 'ok', waiting_on_others: '', stalled: 'warn', not_started: '', done: 'ok' };
    const out = [];
    groups.forEach(([key, label]) => {
      const list = rows.map((r, i) => [r, i]).filter(([r]) => r.status === key);
      if (!list.length) return;
      const g = hx.el('div', 'hx-proj-group');
      g.append(hx.el('h3', null, `${label} (${list.length})`));
      const wrap = hx.el('div', 'hx-proj-list');
      list.forEach(([r, i]) => {
        const it = hx.el('div', 'hx-proj-item' + (key === 'waiting_on_you' ? ' you' : ''));
        const top = hx.el('div', 'hx-list-top');
        top.append(hx.mark(hx.el('p', 'hx-proj-name', r.name), 'projects', 'name', i));
        if (r.area) top.append(hx.mark(hx.chip(r.area, tone[key]), 'projects', 'area', i));
        it.append(top);
        if (r.where) it.append(hx.mark(hx.el('p', null, r.where), 'projects', 'where', i));
        if (r.next_step) {
          const n = hx.el('p'); const b = hx.el('b', null, 'Next: ');
          n.append(b, document.createTextNode(r.next_step + (r.owner ? ` (${r.owner})` : '')));
          it.append(hx.mark(n, 'projects', 'next_step', i));
        }
        if (r.updated) it.append(hx.mark(hx.el('p', null, 'Last moved ' + hx.fmtDate(hx.parse(r.updated))), 'projects', 'updated', i));
        wrap.append(it);
      });
      g.append(wrap);
      out.push(g);
    });
    el.replaceChildren(...(out.length ? out : [hx.el('p', 'hx-sub', 'No projects listed.')]));
  });

  dash.draw('todos', (el) => {
    const rows = hx.rows('todos');
    if (!rows) { hx.placeholder(el); return; }
    if (!rows.length) { el.replaceChildren(hx.el('li', 'hx-sub', 'Nothing on your task calendar today.')); return; }
    const date = rows[0].date;
    if (date) hxTicks.watch(date, () => dash.draw('todos'), 'todos');
    const ticks = (date && hxTicks.get(date).todos) || {};
    const can = !!date && hxTicks.available !== false;
    const item = (r, i) => {
      const done = !!(ticks[r.id] && ticks[r.id].done);
      const li = hx.el('li', 'hx-todo' + (done ? ' is-done' : ''));
      const box = document.createElement('input');
      box.className = 'hx-tick';
      box.type = 'checkbox'; box.id = 'todo-' + r.id; box.checked = done; box.disabled = !can;
      box.onchange = () => hxTicks.write(date, 'todos', r.id, { done: box.checked, title: r.title });
      const lab = document.createElement('label');
      lab.htmlFor = box.id;
      lab.append(hx.mark(hx.el('b', null, r.title), 'todos', 'title', i));
      const meta = [r.time, r.kind === 'birthday' ? 'Birthday: call, text or card' : '', r.note].filter(Boolean).join(' · ');
      if (meta) lab.append(hx.el('span', null, meta));
      li.append(box, lab);
      return li;
    };
    // Today first. Overdue Google Tasks sit in a closed group so they don't bury today's list.
    const late = (r) => r.kind === 'gtask' && r.due && r.due < date;
    const now = rows.map((r, i) => [r, i]).filter(([r]) => !late(r));
    const old = rows.map((r, i) => [r, i]).filter(([r]) => late(r));
    const items = now.map(([r, i]) => item(r, i));
    if (!now.length) items.push(hx.el('li', 'hx-sub', 'Nothing due today.'));
    if (old.length) {
      const li = hx.el('li', 'hx-todo-late');
      const det = hx.el('details', 'hx-script');
      det.open = !!window.__hxLateOpen;
      det.ontoggle = () => { window.__hxLateOpen = det.open; };
      const left = old.filter(([r]) => !(ticks[r.id] && ticks[r.id].done)).length;
      det.append(hx.el('summary', null, `Overdue from Google Tasks (${left})`));
      const ul = hx.el('ul', 'hx-todo-list');
      old.forEach(([r, i]) => ul.append(item(r, i)));
      det.append(ul);
      li.append(det);
      items.push(li);
    }
    el.replaceChildren(...items);
    if (window.hxCap) hxCap(el, 'todos');
    setTimeout(() => dash.draw('bottom_line'), 0);
  });

  const hxTaskOpen = new Map();
  dash.draw('tasks', (el) => {
    const rows = hx.rows('tasks');
    const countEl = document.getElementById('task-count');
    const filterEl = document.getElementById('task-filter');
    if (!rows) { hx.placeholder(el, 'div'); return; }
    if (!rows.length) { el.replaceChildren(hx.el('p', 'hx-sub', 'Nothing open on your list.')); if (countEl) countEl.textContent = ''; return; }
    const date = rows[0].date;
    if (date) hxTicks.watch(date, () => dash.draw('tasks'), 'tasks');
    if (filterEl && !filterEl.dataset.wired) { filterEl.dataset.wired = '1'; filterEl.addEventListener('input', () => dash.draw('tasks')); }
    const q = (filterEl && filterEl.value || '').trim().toLowerCase();
    const ticks = (date && hxTicks.get(date).tasks) || {};
    const can = hxTicks.available !== false;
    const byId = Object.fromEntries(rows.map((r) => [r.id, r]));
    const hay = (r) => (r.section + ' ' + r.title + ' ' + r.detail).toLowerCase();
    const show = rows.filter((r) => !q || hay(r).includes(q) || (r.parent && byId[r.parent] && hay(byId[r.parent]).includes(q)));
    const sections = [...new Set(show.map((r) => r.section))];
    const doneCount = rows.filter((r) => ticks[r.id] && ticks[r.id].done).length;
    if (countEl) countEl.textContent = (q ? show.length + ' of ' : '') + rows.length + ' open' + (doneCount ? ' · ' + doneCount + ' ticked today' : '');
    const out = sections.map((sec) => {
      const items = show.filter((r) => r.section === sec);
      const det = hx.el('details', 'hx-task-sec');
      det.open = q ? true : (hxTaskOpen.has(sec) ? hxTaskOpen.get(sec) : true);
      det.ontoggle = () => { if (!q) hxTaskOpen.set(sec, det.open); };
      const sum = hx.el('summary', null, sec + ' ');
      sum.append(hx.el('span', null, '(' + items.length + ')'));
      det.append(sum);
      const ul = hx.el('ul', 'hx-task-list');
      items.forEach((r) => {
        const done = !!(ticks[r.id] && ticks[r.id].done);
        const li = hx.el('li', 'hx-task' + (r.depth ? ' sub' : '') + (done ? ' is-done' : ''));
        const box = document.createElement('input');
        box.className = 'hx-tick';
        box.type = 'checkbox'; box.id = 'task-' + r.id; box.checked = done; box.disabled = !can;
        box.onchange = () => hxTicks.write(date, 'tasks', r.id, { done: box.checked, text: (r.title ? r.title + ': ' : '') + r.detail });
        const lab = document.createElement('label');
        lab.htmlFor = box.id;
        if (r.title) lab.append(hx.el('b', null, r.title));
        if (r.detail) lab.append(r.title ? hx.el('span', null, r.detail.replace(/^[,:]\s*/, '')) : document.createTextNode(r.detail));
        li.append(box, lab);
        if (done) li.append(hx.el('span', 'hx-saved', 'Done'));
        ul.append(li);
      });
      det.append(ul);
      return det;
    });
    el.replaceChildren(...(out.length ? out : [hx.el('p', 'hx-sub', 'No tasks match.')]));
    setTimeout(() => dash.draw('bottom_line'), 0);
  });

  dash.draw('funnel', (el) => {
    const rows = hx.rows('funnel');
    if (!rows) { hx.placeholder(el, 'div'); return; }
    const top = d3.max(rows, (r) => r.q4 || 0) || 0;
    el.replaceChildren(...rows.map((r, i) => {
      const s = hx.el('div', 'hx-fstage');
      s.append(hx.mark(hx.el('span', 'hx-fname', r.stage), 'funnel', 'stage', i));
      const track = hx.el('div', 'hx-ftrack');
      const scale = r.target || top || 1;
      const fill = hx.el('span', 'hx-ffill');
      fill.style.width = r.q4 ? Math.min(100, (r.q4 / scale) * 100) + '%' : '0%';
      track.append(fill);
      if (!r.q4) track.append(hx.mark(hx.el('span', 'hx-fnote', r.target_note || ''), 'funnel', 'target_note', i));
      s.append(track);
      const n = hx.el('span', 'hx-fnum');
      n.append(hx.mark(hx.el('span', null, r.q4 == null ? '—' : d3.format(',')(r.q4)), 'funnel', 'q4', i));
      const sm = hx.el('small');
      if (r.target) sm.append(document.createTextNode('of '), hx.mark(hx.el('span', null, String(r.target)), 'funnel', 'target', i), document.createTextNode(' · '));
      sm.append(hx.mark(hx.el('span', null, (r.this_week == null ? '—' : r.this_week)), 'funnel', 'this_week', i), document.createTextNode(' this wk'));
      n.append(sm);
      s.append(n);
      return s;
    }));
  });

  dash.draw('top10', (el) => {
    const rows = hx.rows('top10');
    if (!rows) { el.replaceChildren(); return; }
    el.replaceChildren(...rows.map((r) => {
      const tr = hx.el('tr');
      tr.append(hx.el('td', null, String(r.rank)), hx.el('td', null, r.name), hx.el('td', null, r.type), hx.el('td', null, r.status), hx.el('td', null, r.next_step));
      return tr;
    }));
  });

  dash.draw('touches', (el) => {
    const rows = hx.rows('touches');
    if (!rows) { hx.placeholder(el); return; }
    if (!rows.length) { el.replaceChildren(hx.el('li', 'hx-placeholder', 'No birthdays, anniversaries or check-ins this week.')); return; }
    el.replaceChildren(...rows.map((r, i) => {
      const li = hx.el('li');
      const top = hx.el('div', 'hx-list-top');
      top.append(hx.mark(hx.el('b', null, r.name), 'touches', 'name', i));
      const d = hx.parse(r.date);
      top.append(hx.mark(hx.chip((r.kind || '') + ' · ' + (d ? hx.fmtDay(d) + ' ' + hx.fmtDate(d) : r.date), 'red'), 'touches', 'date', i));
      li.append(top);
      return li;
    }));
  });

  dash.draw('updated', (el) => {
    const r = hx.rows('summary');
    const iso = r && r[0] && r[0].generated_at;
    const d = iso ? new Date(iso) : null;
    el.textContent = d && !isNaN(d) ? 'Updated ' + d3.timeFormat('%a %b %-d, %-I:%M %p')(d) : '—';
  });

  dash.draw('bottom_line', (el) => {
    const rows = hx.rows('bottom_line');
    const sum = hx.rows('summary');
    if (!rows) { hx.placeholder(el); return; }
    if (!rows.length && sum && sum[0]) { el.replaceChildren(hx.mark(hx.el('li', null, sum[0].headline), 'summary', 'headline', 0)); return; }
    // A line drops off once everything it points at is crossed off (done_when), and
    // {calls_left} in the text reads "2 left" or "all done" from the live call list.
    const calls = hx.rows('calls') || [];
    const acts = hx.rows('actions') || [];
    const tasks = hx.rows('tasks') || [];
    const todos = hx.rows('todos') || [];
    const dayOf = (list) => (list[0] && list[0].date) || '';
    const watchDay = (d, key) => { if (d) hxTicks.watch(d, () => dash.draw('bottom_line'), key); };
    watchDay(dayOf(calls), 'bl-calls'); watchDay(dayOf(acts), 'bl-actions'); watchDay(dayOf(tasks), 'bl-tasks'); watchDay(dayOf(todos), 'bl-todos');
    const callTicks = (hxTicks.get(dayOf(calls)).calls) || {};
    const callsLeft = calls.filter((c) => !(callTicks[c.id] && callTicks[c.id].status)).length;
    const isDone = (ref) => {
      const [kind, id] = String(ref).split(':');
      if (kind === 'calls') return calls.length > 0 && callsLeft === 0;
      if (kind === 'action') { const t = (hxTicks.get(dayOf(acts)).actions || {})['a' + id]; return !!(t && t.done); }
      if (kind === 'todo') { const t = (hxTicks.get(dayOf(todos)).todos || {})[id]; return !!(t && t.done); }
      if (kind === 'task') { const t = (hxTicks.get(dayOf(tasks)).tasks || {})[id]; return !!(t && t.done); }
      return false;
    };
    const refsOf = (x) => (Array.isArray(x) ? x : String(x || '').split(/[,\s]+/)).map(String).filter(Boolean);
    const live = rows.map((r, i) => [r, i]).filter(([r]) => { const refs = refsOf(r.done_when); return !(refs.length && refs.every(isDone)); });
    const word = (n) => (n ? n + ' left' : 'all done');
    const items = live.map(([r, i]) => hx.mark(hx.el('li', null, String(r.text).replace(/\{calls_left\}/g, word(callsLeft))), 'bottom_line', 'text', i));
    if (!items.length && rows.length) items.push(hx.el('li', null, "Everything on today's bottom line is crossed off. Nice work."));
    el.replaceChildren(...items);
  });

  dash.draw('feeds', (el) => {
    const rows = hx.rows('feeds');
    if (!rows) { hx.placeholder(el, 'div'); return; }
    const badge = { live: 'Live', manual: 'You tell Claude', waiting: 'Not set up yet' };
    el.replaceChildren(...rows.map((r, i) => {
      const a = hx.el('div', 'hx-area');
      a.append(hx.mark(hx.el('p', 'hx-area-name', r.area), 'feeds', 'area', i));
      a.append(hx.mark(hx.el('span', 'hx-badge ' + r.status, badge[r.status] || r.status), 'feeds', 'status', i));
      if (r.what) a.append(hx.mark(hx.el('p', null, r.what), 'feeds', 'what', i));
      if (r.note) a.append(hx.mark(hx.el('p', null, r.note), 'feeds', 'note', i));
      return a;
    }));
  });


  dash.draw('calls-date', (el) => {
    const r = hx.rows('calls');
    const d = r && r[0] && r[0].date ? hx.parse(r[0].date) : null;
    if (d) {
      el.replaceChildren(document.createTextNode('Calls for '), hx.mark(hx.el('span', null, d3.utcFormat('%A, %B %-d')(d)), 'calls', 'date', 0));
    } else {
      el.textContent = r && !r.length ? hxNoCalls() : '—';
    }
  });

  dash.draw('calls-progress', (el) => {
    const r = hx.rows('calls');
    if (!r || !r.length) { el.textContent = '—'; return; }
    const t = hxTicks.get(r[0].date).calls || {};
    const done = r.filter((c) => t[c.id] && t[c.id].status).length;
    const talked = r.filter((c) => t[c.id] && t[c.id].status === 'talked').length;
    el.textContent = done + ' of ' + r.length + ' done' + (talked ? ' · ' + talked + ' talked' : '');
  });

  const hxOpenScripts = new Set();
  const hxJustMarked = new Set();
  let hxFocusNote = null;
  dash.draw('calls', (el) => {
    const rows = hx.rows('calls');
    if (!rows) { hx.placeholder(el); return; }
    if (!rows.length) { el.replaceChildren(hx.el('li', 'hx-placeholder', hxNoCalls())); return; }
    const date = rows[0].date;
    hxTicks.watch(date, () => { dash.draw('calls'); dash.draw('calls-progress'); }, 'calls');
    if (window.hxNextSoon) hxNextSoon();
    const ticks = hxTicks.get(date).calls || {};
    const can = hxTicks.available !== false;
    const outcomes = [['talked', 'Talked'], ['message', 'Left message'], ['no_answer', 'No answer'], ['text', 'Text'], ['email', 'Email'], ['skip', 'Skip']];
    const active = document.activeElement;
    const keepNote = active && active.classList && active.classList.contains('hx-note') ? active.dataset.id : null;
    const keepVal = keepNote ? active.value : null, keepPos = keepNote ? active.selectionStart : null;
    // the agent's rule (Nov 20): a call disappears from the list as soon as it's marked. It lives in a
    // closed "Marked today" drawer (for a note or an undo) and comes back on its rotation.
    // A call marked just now stays put with a note box under it until the agent taps Done.
    const isMarked = (r) => !!(ticks[r.id] && ticks[r.id].status);
    const openRows = rows.map((r, i) => [r, i]).filter(([r]) => !isMarked(r) || hxJustMarked.has(r.id));
    const marked = rows.map((r, i) => [r, i]).filter(([r]) => isMarked(r) && !hxJustMarked.has(r.id));
    const labelOf = Object.fromEntries(outcomes);
    const now = (id) => (hxTicks.get(date).calls || {})[id] || {};
    const items = openRows.map(([r, i]) => {
      const t = ticks[r.id] || {};
      const li = hx.el('li', 'hx-call' + (t.status ? ' is-done' : ''));
      li.id = 'call-' + r.id;
      const top = hx.el('div', 'hx-call-top');
      top.append(hx.mark(hx.el('p', 'hx-call-name', r.name), 'calls', 'name', i));
      top.append(hx.mark(hx.chip(r.tier, r.tier === 'Close to moving' ? 'red' : ''), 'calls', 'tier', i));
      li.append(top);
      li.append(hx.mark(hx.el('p', 'hx-call-why', r.why), 'calls', 'why', i));
      const op = hx.el('p', 'hx-call-opener');
      op.append(hx.el('b', null, 'Try: '), hx.mark(hx.el('span', null, r.opener), 'calls', 'opener', i));
      li.append(op);
      // the agent's ask (Dec 3, 2026): a lead never spoken with links the full call scripts page.
      if (typeof r.script_url === 'string' && /^https:\/\/claude\.ai\/artifact\//.test(r.script_url)) {
        const sl = hx.el('a', 'hx-script-link', r.script_label || 'Open the full script');
        sl.href = r.script_url; sl.target = '_blank'; sl.rel = 'noopener';
        li.append(sl);
      }
      const s = r.script;
      if (s && typeof s === 'object') {
        const det = hx.el('details', 'hx-script');
        det.open = hxOpenScripts.has(r.id);
        det.ontoggle = () => { det.open ? hxOpenScripts.add(r.id) : hxOpenScripts.delete(r.id); };
        det.append(hx.el('summary', null, 'What to say'));
        [['context', 'Background'], ['open', 'Open with'], ['ask', 'Ask'], ['close', 'Close with']].forEach(([k, label]) => {
          if (!s[k]) return;
          const p = hx.el('p', 'hx-script-line');
          p.append(hx.el('b', null, label + ': '), hx.el('span', null, s[k]));
          det.append(p);
        });
        li.append(det);
      }
      const outs = hx.el('div', 'hx-outcomes');
      outcomes.forEach(([k, label]) => {
        const b = hx.el('button', 'hx-out ' + k + (t.status === k ? ' is-on' : ''), label);
        b.type = 'button';
        b.disabled = !can;
        b.setAttribute('aria-pressed', t.status === k ? 'true' : 'false');
        b.onclick = () => {
          const pending = document.getElementById('note-' + r.id);
          const noteNow = pending ? pending.value : (now(r.id).note || '');
          const next = now(r.id).status === k ? '' : k;
          if (next) { hxJustMarked.add(r.id); hxFocusNote = r.id; } else hxJustMarked.delete(r.id);
          hxTicks.write(date, 'calls', r.id, { status: next, name: r.name, fub_id: r.fub_id, note: noteNow });
        };
        outs.append(b);
      });
      li.append(outs);
      if (t.status) {
        const box = hx.el('div', 'hx-note-box');
        const note = hx.el('textarea', 'hx-note');
        note.rows = 2;
        note.id = 'note-' + r.id;
        note.dataset.id = r.id;
        note.placeholder = 'Note for CRM: what they said, timing, next step';
        note.setAttribute('aria-label', 'Note for ' + r.name);
        note.value = t.note || '';
        note.disabled = !can;
        const save = () => { const c = now(r.id); if (c.status && note.value !== (c.note || '')) hxTicks.write(date, 'calls', r.id, { status: c.status, name: r.name, fub_id: r.fub_id, note: note.value }, { quiet: true }); };
        note.oninput = () => { clearTimeout(note._t); note._t = setTimeout(save, 1500); };
        note.onchange = save;
        const done = hx.el('button', 'hx-out is-on', 'Done');
        done.type = 'button';
        done.disabled = !can;
        done.onclick = () => { save(); hxJustMarked.delete(r.id); dash.draw('calls'); };
        const line = hx.el('div', 'hx-note-actions');
        line.append(done, hx.el('span', 'hx-sub', 'Saves the note and tucks this call away. Claude adds it to CRM at end of day.'));
        box.append(note, line);
        li.append(box);
      }
      return li;
    });
    if (!openRows.length) items.push(hx.el('li', 'hx-placeholder', "All of today's calls are marked. Nice work."));
    if (marked.length) {
      const li = hx.el('li', 'hx-marked');
      const det = hx.el('details', 'hx-script');
      det.open = hxOpenScripts.has('__marked');
      det.ontoggle = () => { det.open ? hxOpenScripts.add('__marked') : hxOpenScripts.delete('__marked'); };
      det.append(hx.el('summary', null, `Marked today (${marked.length}): add a note or undo`));
      marked.forEach(([r]) => {
        const t = ticks[r.id];
        const row = hx.el('div', 'hx-marked-row');
        const top = hx.el('div', 'hx-call-top');
        top.append(hx.el('p', 'hx-call-name', r.name), hx.chip(labelOf[t.status] || t.status, t.status === 'talked' ? 'ok' : ''));
        row.append(top);
        const note = hx.el('input', 'hx-note');
        note.type = 'text';
        note.id = 'note-' + r.id;
        note.dataset.id = r.id;
        note.placeholder = 'Quick note (optional): what they said, next step';
        note.setAttribute('aria-label', 'Note for ' + r.name);
        note.value = t.note || '';
        note.disabled = !can;
        const save = () => { const c = now(r.id); if (c.status && note.value !== (c.note || '')) hxTicks.write(date, 'calls', r.id, { status: c.status, name: r.name, fub_id: r.fub_id, note: note.value }, { quiet: true }); };
        note.onchange = save;
        note.onkeydown = (e) => { if (e.key === 'Enter') note.blur(); };
        const undo = hx.el('button', 'hx-out', 'Undo');
        undo.type = 'button';
        undo.disabled = !can;
        undo.onclick = () => hxTicks.write(date, 'calls', r.id, { status: '', name: r.name, fub_id: r.fub_id, note: note.value || now(r.id).note || '' });
        const line = hx.el('div', 'hx-dump-row');
        line.append(note, undo);
        row.append(line);
        if (t.note) row.append(hx.el('span', 'hx-saved', 'Saved'));
        det.append(row);
      });
      li.append(det);
      items.push(li);
    }
    el.replaceChildren(...items);
    if (hxFocusNote) { const n = el.querySelector('#note-' + hxFocusNote); hxFocusNote = null; if (n) { n.focus(); n.scrollIntoView({ block: 'nearest' }); } }
    else if (keepNote) { const n = el.querySelector('#note-' + keepNote); if (n) { n.value = keepVal; const d = n.closest('details'); if (d) d.open = true; n.focus(); try { n.setSelectionRange(keepPos, keepPos); } catch (e) {} } }
  });

  // Greeting by the time of day locally: morning until noon, afternoon until 5, then evening.
  (() => {
    const el = document.getElementById('hx-greeting');
    if (!el) return;
    const set = () => {
      const h = Number(new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Edmonton', hour: 'numeric', hourCycle: 'h23' }).format(new Date()));
      el.textContent = (h >= 4 && h < 12 ? 'Good morning' : h >= 12 && h < 17 ? 'Good afternoon' : 'Good evening');
    };
    set();
    setInterval(set, 60000);
  })();

