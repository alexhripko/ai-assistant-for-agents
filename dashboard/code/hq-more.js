
  // Must-dos (Dec 7, 2026): the agent's own list for the week and for today, saved in the dashboard
  // store like every other tick. The week's list lives at ticks/<Monday>.week.<id>, today's at
  // ticks/<today>.must.<id>, each {text, done, added, from?, removed?}. Each morning Claude
  // carries what's unfinished into the daily file's musts rows: {id, scope, text, from, for}.
  window.hxMust = (() => {
    const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Edmonton', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
    const d = new Date(today + 'T12:00:00Z');
    const back = (d.getUTCDay() + 6) % 7;
    const monday = new Date(d.getTime() - back * 864e5).toISOString().slice(0, 10);
    const day = (iso, opts) => new Date(iso + 'T12:00:00Z').toLocaleDateString('en-CA', { timeZone: 'UTC', ...opts });
    const where = (scope) => (scope === 'week' ? { date: monday, section: 'week' } : { date: today, section: 'must' });
    const items = (scope) => {
      const { date, section } = where(scope);
      const saved = hxTicks.get(date)[section] || {};
      const out = [];
      (hx.rows('musts') || []).forEach((r, i) => {
        if ((r.scope || 'day') !== scope || r.for !== date) return;
        const s = saved[r.id] || {};
        if (!s.removed) out.push({ id: r.id, text: r.text, from: r.from || '', done: !!s.done, added: '', row: i });
      });
      Object.keys(saved).forEach((id) => {
        const s = saved[id];
        if (s && s.text && !s.removed && !out.some((o) => o.id === id)) out.push({ id, text: s.text, from: s.from || '', done: !!s.done, added: s.added || s.at || '' });
      });
      return out.sort((a, b) => (a.done - b.done) || String(a.added).localeCompare(String(b.added)));
    };
    return { today, monday, isMonday: back === 0, day, where, items };
  })();

  const mustList = (scope) => (el) => {
    const { date, section } = hxMust.where(scope);
    hxTicks.watch(date, () => { dash.draw('must-' + scope); dash.draw('must-' + scope + '-count'); }, 'must-' + scope);
    const list = hxMust.items(scope);
    const can = hxTicks.available !== false;
    if (!list.length) {
      el.replaceChildren(hx.el('li', 'hx-must-empty', scope === 'week' ? "Nothing on this week's list yet. Add the big things above." : "Nothing on today's list yet. Add what has to happen today."));
      return;
    }
    el.replaceChildren(...list.map((it) => {
      const li = hx.el('li', 'hx-todo hx-must' + (it.done ? ' is-done' : ''));
      const box = hx.el('input', 'hx-tick');
      box.type = 'checkbox';
      box.id = 'must-' + scope + '-' + it.id;
      box.checked = it.done;
      box.disabled = !can;
      box.onchange = () => hxTicks.write(date, section, it.id, { text: it.text, done: box.checked, added: it.added, from: it.from });
      const lab = hx.el('label');
      lab.htmlFor = box.id;
      const t = hx.el('span', 'hx-must-text', it.text);
      if (it.row != null) hx.mark(t, 'musts', 'text', it.row);
      lab.append(t);
      if (it.from) lab.append(hx.el('span', null, 'Carried over from ' + hxMust.day(it.from, { weekday: 'long', month: 'short', day: 'numeric' })));
      const x = hx.el('button', 'hx-must-x', '×');
      x.type = 'button';
      x.disabled = !can;
      x.setAttribute('aria-label', 'Remove: ' + it.text);
      x.onclick = () => hxTicks.write(date, section, it.id, { text: it.text, removed: true, added: it.added, from: it.from });
      li.append(box, lab, x);
      return li;
    }));
    if (window.hxCap) hxCap(el, 'must-' + scope);
  };
  const mustCount = (scope) => (el) => {
    const { date } = hxMust.where(scope);
    hxTicks.watch(date, () => dash.draw('must-' + scope + '-count'), 'must-' + scope + '-count');
    const list = hxMust.items(scope);
    const done = list.filter((it) => it.done).length;
    el.textContent = !list.length ? '' : done === list.length ? 'All ' + list.length + ' done.' : done + ' of ' + list.length + ' done';
  };
  dash.draw('must-week', mustList('week'));
  dash.draw('must-today', mustList('today'));
  dash.draw('must-week-count', mustCount('week'));
  dash.draw('must-today-count', mustCount('today'));
  dash.draw('week-of', (el) => { el.textContent = 'This week · from ' + hxMust.day(hxMust.monday, { month: 'long', day: 'numeric' }); });
  dash.draw('today-of', (el) => { el.textContent = 'Today · ' + hxMust.day(hxMust.today, { weekday: 'long', month: 'long', day: 'numeric' }); });

  // Adding an item: the form only listens, then saves the new line to the store.
  document.querySelectorAll('form.hx-must-add').forEach((f) => {
    f.addEventListener('submit', (e) => {
      e.preventDefault();
      const scope = f.getAttribute('data-scope') === 'week' ? 'week' : 'today';
      const input = f.querySelector('input');
      const text = ((input && input.value) || '').trim();
      if (!text || hxTicks.available === false) return;
      const { date, section } = hxMust.where(scope);
      const id = (scope === 'week' ? 'w' : 'd') + Date.now().toString(36);
      hxTicks.write(date, section, id, { text, done: false, added: new Date().toISOString() });
      input.value = '';
    });
  });
  dash.onData(() => { document.querySelectorAll('#must-monday').forEach((e) => { e.hidden = !hxMust.isMonday; }); });

  // Pipeline strip: the funnel's five stages side by side.
  dash.draw('pipe-strip', (el) => {
    const rows = hx.rows('funnel');
    if (!rows) { hx.placeholder(el, 'div'); return; }
    el.replaceChildren(...rows.map((r, i) => {
      const s = hx.el('div', 'hx-pipe-stage');
      s.append(hx.mark(hx.el('span', 'hx-pipe-label', r.stage), 'funnel', 'stage', i));
      s.append(hx.mark(hx.el('span', 'hx-pipe-n', r.q4 == null ? '—' : d3.format(',')(r.q4)), 'funnel', 'q4', i));
      const m = hx.el('span', 'hx-pipe-meta');
      m.append(hx.mark(hx.el('span', null, r.this_week == null ? '—' : String(r.this_week)), 'funnel', 'this_week', i), document.createTextNode(' this week'));
      if (r.target) m.append(document.createTextNode(' · goal '), hx.mark(hx.el('span', null, String(r.target)), 'funnel', 'target', i));
      s.append(m);
      if (r.target && r.q4 != null) {
        const bar = hx.el('div', 'hx-bar');
        const fill = hx.el('span');
        fill.style.width = Math.min(100, (r.q4 / r.target) * 100) + '%';
        bar.append(fill);
        s.append(bar);
      }
      return s;
    }));
  });

  // Deal board: one column per stage, a card per client.
  dash.draw('lane-n', (el) => {
    const d = dash.data('deal_counts');
    const r = d.status === 'ok' && Array.isArray(d.data) ? d.data.find((x) => x.stage === el.getAttribute('data-stage')) : null;
    el.textContent = r ? String(r.count) : '—';
  });
  dash.draw('lane', (el) => {
    const rows = hx.rows('deals');
    if (!rows) { hx.placeholder(el); return; }
    const stage = el.getAttribute('data-stage');
    const mine = rows.map((r, i) => [r, i]).filter(([r]) => r.stage === stage);
    if (!mine.length) { el.replaceChildren(hx.el('li', 'hx-lane-empty', 'Nothing here right now')); return; }
    const today = hx.parse(hxMust.today);
    el.replaceChildren(...mine.map(([r, i]) => {
      const li = hx.el('li', 'hx-deal');
      li.id = 'deal-' + r.id;
      const top = hx.el('div', 'hx-deal-top');
      top.append(hx.mark(hx.el('b', null, r.name), 'deals', 'name', i));
      if (r.side) top.append(hx.mark(hx.chip(r.side), 'deals', 'side', i));
      li.append(top);
      if (r.address) li.append(hx.mark(hx.el('p', 'hx-deal-addr', r.address), 'deals', 'address', i));
      const d = r.key_date ? hx.parse(r.key_date) : null;
      if (d) {
        const days = Math.round((d - today) / 864e5);
        const when = days > 1 ? ' · in ' + days + ' days' : days === 1 ? ' · tomorrow' : days === 0 ? ' · today' : '';
        li.append(hx.mark(hx.el('p', 'hx-deal-date' + (days >= 0 && days <= 7 ? ' is-soon' : ''), (r.key_label || 'Date') + ' ' + hx.fmtDate(d) + (d.getUTCFullYear() !== today.getUTCFullYear() ? ', ' + d.getUTCFullYear() : '') + when), 'deals', 'key_date', i));
      }
      if (r.next) li.append(hx.mark(hx.el('p', 'hx-deal-next', r.next), 'deals', 'next', i));
      if (r.flag) { const c = hx.el('div', 'hx-chips'); c.append(hx.mark(hx.chip(r.flag, 'red'), 'deals', 'flag', i)); li.append(c); }
      return li;
    }));
  });

  // ---- Dec 13, 2026 refresh: tiles, Waiting on you, deadlines, search, listings, client care. ----

  // Moving around: a view name, or "view#element" to open a view and scroll to a card.
  window.hxGo = (spec) => {
    const [v, id] = String(spec || '').split('#');
    if (v) window.hxShow(v, true);
    if (!id) { window.scrollTo({ top: 0 }); return; }
    setTimeout(() => {
      const t = document.getElementById(id);
      if (!t) return;
      if (t.classList.contains('hx-panel')) window.hxTab(id);
      t.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 80);
  };

  // Sub-tabs (Client care): one panel open at a time.
  window.hxTab = (panelId) => {
    const btn = document.querySelector('.hx-tab[data-panel="' + panelId + '"]');
    const list = btn && btn.closest('.hx-tabs');
    if (!list) return;
    list.querySelectorAll('.hx-tab').forEach((b) => {
      const on = b.dataset.panel === panelId;
      b.setAttribute('aria-selected', on ? 'true' : 'false');
      document.querySelectorAll('#' + b.dataset.panel).forEach((p) => { p.hidden = !on; });
    });
  };
  document.querySelectorAll('.hx-tab').forEach((b) => b.addEventListener('click', () => window.hxTab(b.dataset.panel)));
  document.querySelectorAll('[data-go]').forEach((b) => b.addEventListener('click', () => window.hxGo(b.dataset.go)));

  // Sidebar navigation. Old links (#week) land on the tab that now holds their cards.
  (() => {
    const views = ['home', 'pipeline', 'deals', 'listings', 'clients', 'marketing', 'news', 'team', 'projects', 'tasks', 'links'];
    const alias = { week: 'deals', today: 'home' };
    window.hxShow = (v, link) => {
      v = alias[v] || v;
      if (!views.includes(v)) v = 'home';
      document.querySelectorAll('.hx-view').forEach((s) => { s.hidden = s.id !== v; });
      document.querySelectorAll('.hx-nav').forEach((b) => { if (b.dataset.view === v) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); });
      if (link) dash.setLink(v);
    };
    document.querySelectorAll('.hx-nav').forEach((b) => b.addEventListener('click', () => { window.hxShow(b.dataset.view, true); window.scrollTo({ top: 0 }); }));
    const h = (location.hash || '').slice(1);
    if (views.includes(alias[h] || h)) window.hxShow(h);
    else if (h && document.getElementById(h)) { const sec = document.getElementById(h).closest('.hx-view'); window.hxShow(sec ? sec.id : 'home'); }
    else window.hxShow('home');
  })();

  // Today tiles.
  dash.draw('kpi', (el) => {
    const d = dash.data('today_kpis');
    const k = el.getAttribute('data-k');
    const r = d.status === 'ok' && Array.isArray(d.data) ? d.data.find((x) => x.k === k) : null;
    el.textContent = r ? String(r.n) : '—';
    const tile = el.closest('.hx-kpi');
    if (tile) tile.classList.toggle('is-hot', !!r && r.n > 0 && (k === 'deadlines' || k === 'leads'));
  });
  dash.draw('kpi-m', (el) => {
    const k = el.getAttribute('data-k');
    const today = hxToday();
    if (k === 'waiting') {
      const rows = hx.rows('waiting') || [];
      hxTicks.watch(today, () => dash.draw('kpi-m'), 'kpi-waiting');
      const t = hxTicks.get(today).waiting || {};
      const done = rows.filter((r) => t[r.key] && t[r.key].done).length;
      el.textContent = !rows.length ? 'All clear' : done ? done + ' done today' : 'Drafts, replies, decisions';
    } else if (k === 'calls') {
      const rows = hx.rows('calls') || [];
      if (!rows.length) { el.textContent = [1, 3].includes(new Date(hxToday() + 'T12:00:00Z').getUTCDay()) ? hxNoCalls().split('. ')[0].replace(/\.$/, '') : 'No call list today'; return; }
      hxTicks.watch(rows[0].date, () => dash.draw('kpi-m'), 'kpi-calls');
      const t = hxTicks.get(rows[0].date).calls || {};
      const left = rows.filter((c) => !(t[c.id] && t[c.id].status)).length;
      el.textContent = left ? left + ' left on the call list' : 'Call list done';
    } else if (k === 'deadlines') {
      const rows = hx.rows('deadlines') || [];
      const r = rows[0];
      el.textContent = r ? 'Next: ' + hx.fmtDate(hx.parse(r.date)) + ' · ' + r.title : 'Nothing in the next 10 days';
    } else if (k === 'leads') {
      el.textContent = (hx.rows('leads') || []).length ? 'Since yesterday' : 'None new since yesterday';
    }
  });

  // Waiting on you: drafts and decisions, each ticked off once handled (ticks/<today>.waiting.<key>).
  dash.draw('waiting', (el) => {
    const d = dash.data('waiting');
    if (d.status === 'error') { el.replaceChildren(hx.el('li', 'hx-placeholder', "Couldn't load this list.")); return; }
    if (d.status !== 'ok' || !Array.isArray(d.data)) { hx.placeholder(el); return; }
    const rows = d.data;
    const date = hxToday();
    hxTicks.watch(date, () => dash.draw('waiting'), 'waiting');
    const ticks = hxTicks.get(date).waiting || {};
    const can = hxTicks.available !== false;
    if (!rows.length) { el.replaceChildren(hx.el('li', 'hx-placeholder', 'Nothing is waiting on you. Drafts, replies and decisions show up here.')); return; }
    const list = rows.map((r, i) => [r, i, !!(ticks[r.key] && ticks[r.key].done)]).sort((a, b) => a[2] - b[2]);
    el.replaceChildren(...list.map(([r, i, done]) => {
      const li = hx.el('li', 'hx-wait-item' + (done ? ' is-done' : ''));
      li.append(hx.mark(hx.el('span', 'hx-who' + (r.who === 'Email' || r.who === 'Project' ? ' light' : ''), r.who), 'waiting', 'who', i));
      const body = hx.el('div', 'hx-wait-body');
      body.append(hx.mark(hx.el('p', 'hx-wait-title', r.title), 'waiting', 'title', i));
      if (r.detail) body.append(hx.mark(hx.el('p', 'hx-wait-detail', r.detail), 'waiting', 'detail', i));
      if (!done && window.hxWhy) body.append(...hxWhy(r.why, r.suggest));
      const acts = hx.el('div', 'hx-wait-acts');
      if (!done && typeof r.link === 'string' && /^https:\/\//.test(r.link)) {
        const a = hx.el('a', 'hx-btn', r.link_label || 'Open');
        a.href = r.link; a.target = '_blank'; a.rel = 'noopener';
        acts.append(a);
      }
      if (!done && r.view) { const b = hx.el('button', 'hx-btn ghost', r.view_label || 'Open'); b.type = 'button'; b.onclick = () => hxGo(r.view); acts.append(b); }
      const t = hx.el('button', 'hx-btn ghost', done ? 'Undo' : 'Mark done');
      t.type = 'button';
      t.disabled = !can;
      t.onclick = () => hxTicks.write(date, 'waiting', r.key, { done: !done, title: r.title });
      acts.append(t);
      body.append(acts);
      li.append(body);
      return li;
    }));
    if (window.hxCap) hxCap(el, 'waiting');
  });
  dash.draw('waiting-projects', (el) => {
    const rows = hx.rows('projects') || [];
    const n = rows.filter((r) => r.status === 'waiting_on_you').length;
    el.replaceChildren();
    if (!n) return;
    const b = hx.el('button', 'hx-textlink', 'Plus ' + n + ' project' + (n === 1 ? '' : 's') + ' waiting on your next step');
    b.type = 'button';
    b.onclick = () => hxGo('projects');
    el.append(b);
  });

  // Deadlines with a date block, Today and Deals & deadlines.
  dash.draw('deadlines', (el) => {
    const d = dash.data('deadlines');
    if (d.status === 'error') { el.replaceChildren(hx.el('li', 'hx-placeholder', "Couldn't load the dates.")); return; }
    if (d.status !== 'ok' || !Array.isArray(d.data)) { hx.placeholder(el); return; }
    if (!d.data.length) { el.replaceChildren(hx.el('li', 'hx-placeholder', 'No conditions, possessions or deadlines in the next 10 days.')); return; }
    const mon = d3.utcFormat('%b'), dom = d3.utcFormat('%-d');
    el.replaceChildren(...d.data.map((r, i) => {
      const li = hx.el('li', r.in_days <= 2 ? 'is-soon' : '');
      const dt = hx.parse(r.date);
      const blk = hx.mark(hx.el('span', 'hx-dl-date'), 'deadlines', 'date', i);
      blk.append(hx.el('small', null, dt ? mon(dt) : ''), hx.el('b', null, dt ? dom(dt) : r.date));
      const body = hx.el('div');
      body.append(hx.mark(hx.el('p', 'hx-dl-t', r.title), 'deadlines', 'title', i));
      const when = r.in_days === 0 ? 'Today' : r.in_days === 1 ? 'Tomorrow' : 'In ' + r.in_days + ' days';
      body.append(hx.el('p', 'hx-dl-s', [when, r.detail].filter(Boolean).join(' · ')));
      li.append(blk, body);
      if (r.go) { li.classList.add('is-link'); li.tabIndex = 0; li.onclick = () => hxGo(r.go); li.onkeydown = (e) => { if (e.key === 'Enter') hxGo(r.go); }; }
      return li;
    }));    if (window.hxCap) hxCap(el, 'deadlines');
  });

  // Search across what HQ holds. Client records stay in CRM.
  (() => {
    const inp = document.getElementById('hq-q');
    if (!inp) return;
    inp.addEventListener('input', () => dash.draw('search'));
    inp.addEventListener('keydown', (e) => { if (e.key === 'Escape') { inp.value = ''; dash.draw('search'); } });
  })();
  dash.draw('search', (el) => {
    const inp = document.getElementById('hq-q');
    const q = ((inp && inp.value) || '').trim().toLowerCase();
    if (q.length < 2) { el.replaceChildren(); return; }
    const stage = { prep: 'Getting ready', listed: 'Listed', looking: 'Buyer looking', conditional: 'Conditional', firm: 'Firm', closed: 'Closed' };
    const found = [];
    const look = (id, f) => (hx.rows(id) || []).forEach((r) => { const it = f(r); if (it && (it.title + ' ' + it.sub).toLowerCase().includes(q)) found.push(it); });
    look('deals', (r) => ({ title: r.name, sub: 'Deal board · ' + [stage[r.stage] || r.stage, r.address].filter(Boolean).join(' · '), go: 'deals#deal-' + r.id }));
    look('top10', (r) => ({ title: r.name, sub: 'Top 10 · ' + (r.status || ''), go: 'pipeline#top10' }));
    look('upcoming', (r) => ({ title: r.label, sub: 'Coming up · ' + r.date, go: 'deals#coming' }));
    look('projects', (r) => ({ title: r.name, sub: 'Project · ' + (r.next_step || r.where || ''), go: 'projects' }));
    look('tasks', (r) => ({ title: r.title || r.detail, sub: 'Task · ' + r.section + (r.title && r.detail ? ' · ' + r.detail.replace(/^[,:]\s*/, '') : ''), go: 'tasks#task-' + r.id }));
    look('team', (r) => ({ title: r.task, sub: 'Team · ' + r.owner, go: 'team#delegation' }));
    look('vendors', (r) => ({ title: r.name, sub: 'Trusted trades · ' + [r.category, r.company].filter(Boolean).join(' · '), go: 'clients#care-trades' }));
    if (!found.length) { el.replaceChildren(hx.el('p', 'hx-sr-empty', 'Nothing on HQ matches. Client records live in CRM.')); return; }
    el.replaceChildren(...found.slice(0, 12).map((it) => {
      const b = hx.el('button', 'hx-sr');
      b.type = 'button';
      b.setAttribute('role', 'option');
      b.append(hx.el('b', null, it.title), hx.el('span', null, it.sub));
      b.onclick = () => { if (inp) inp.value = ''; dash.draw('search'); hxGo(it.go); };
      return b;
    }));
  });

  // Listings tiles.
  dash.draw('lkpi', (el) => {
    const d = dash.data('listing_kpis');
    const r = d.status === 'ok' && Array.isArray(d.data) ? d.data.find((x) => x.k === el.getAttribute('data-k')) : null;
    el.textContent = r ? d3.format(',')(r.n) : '—';
  });

  dash.draw('open_houses', (el) => {
    const rows = hx.rows('open_houses');
    if (!rows) { hx.placeholder(el, 'div'); return; }
    if (!rows.length) { el.replaceChildren(hx.el('p', 'hx-placeholder', 'No open houses booked.')); return; }
    el.replaceChildren(...rows.map((r, i) => {
      const c = hx.el('div', 'hx-mini' + (r.status === 'proposed' ? ' is-warn' : ''));
      const dt = hx.parse(r.date);
      c.append(hx.mark(hx.el('b', 'hx-mini-big', (dt ? d3.utcFormat('%a %b %-d')(dt) : r.date) + (r.time ? ' · ' + r.time : '') + (r.status === 'proposed' ? ' · proposed' : '')), 'open_houses', 'date', i));
      c.append(hx.mark(hx.el('p', null, [r.address, r.host ? 'host ' + r.host : ''].filter(Boolean).join(' · ')), 'open_houses', 'address', i));
      if (r.status === 'proposed') c.append(hx.el('p', 'hx-mini-flag', r.note || "Waiting on the seller's okay"));
      else if (r.checklist_total) c.append(hx.mark(hx.el('p', 'hx-mini-ok', 'Checklist ' + (r.checklist_done || 0) + ' of ' + r.checklist_total + ' done'), 'open_houses', 'checklist_done', i));
      else if (r.note) c.append(hx.mark(hx.el('p', null, r.note), 'open_houses', 'note', i));
      return c;
    }));
  });

  dash.draw('market-types', (el) => {
    const d = dash.data('market_types');
    if (d.status !== 'ok' || !Array.isArray(d.data)) { el.replaceChildren(); return; }
    el.replaceChildren(...d.data.map((r) => {
      const tr = hx.el('tr');
      const ch = r.change == null ? '—' : (r.change > 0 ? '+' : '') + Number(r.change).toFixed(1) + '%';
      tr.append(hx.el('td', null, r.type), hx.el('td', 'num' + (r.change < 0 ? ' down' : r.change > 0 ? ' up' : ''), ch),
        hx.el('td', 'num', r.months == null ? '—' : Number(r.months).toFixed(2)), hx.el('td', null, r.note));
      return tr;
    }));
  });

  // Client care: after-close and trusted trades.
  dash.draw('aftercare', (el) => {
    const rows = hx.rows('deals');
    if (!rows) { hx.placeholder(el, 'div'); return; }
    const done = rows.map((r, i) => [r, i]).filter(([r]) => r.stage === 'closed');
    if (!done.length) { el.replaceChildren(hx.el('p', 'hx-placeholder', 'No possessions this quarter yet.')); return; }
    el.replaceChildren(...done.map(([r, i]) => {
      const c = hx.el('div', 'hx-mini');
      c.append(hx.el('small', null, r.side || 'Client'), hx.mark(hx.el('b', null, r.name), 'deals', 'name', i));
      if (r.address) c.append(hx.mark(hx.el('p', null, r.address), 'deals', 'address', i));
      const dt = r.key_date ? hx.parse(r.key_date) : null;
      if (dt) c.append(hx.mark(hx.el('p', null, (r.key_label || 'Possession') + ' ' + d3.utcFormat('%b %-d, %Y')(dt)), 'deals', 'key_date', i));
      if (r.next) c.append(hx.mark(hx.el('p', 'hx-mini-ok', 'Next: ' + r.next), 'deals', 'next', i));
      return c;
    }));
  });

  dash.draw('vendors', (el) => {
    const rows = hx.rows('vendors');
    if (!rows) { hx.placeholder(el, 'div'); return; }
    const cats = [...new Set(rows.map((r) => r.category))];
    el.replaceChildren(...cats.map((cat) => {
      const g = hx.el('div', 'hx-vgroup');
      g.append(hx.el('h3', null, cat));
      const grid = hx.el('div', 'hx-cards');
      rows.map((r, i) => [r, i]).filter(([r]) => r.category === cat).forEach(([r, i]) => {
        const c = hx.el('div', 'hx-mini');
        c.append(hx.mark(hx.el('b', null, r.name), 'vendors', 'name', i));
        if (r.company) c.append(hx.mark(hx.el('p', null, r.company), 'vendors', 'company', i));
        const contact = [r.phone, r.email, r.web].filter(Boolean).join(' · ');
        if (contact) c.append(hx.el('p', 'hx-mini-contact', contact));
        if (r.confirm) c.append(hx.el('p', 'hx-mini-flag', 'To confirm'));
        grid.append(c);
      });
      g.append(grid);
      return g;
    }));
  });
  document.querySelectorAll('#trades-copy').forEach((b) => b.addEventListener('click', async () => {
    const rows = hx.rows('vendors') || [];
    const cats = [...new Set(rows.map((r) => r.category))];
    const text = 'Trusted trades from our team\n\n' + cats.map((cat) => cat + '\n' + rows.filter((r) => r.category === cat && !r.confirm)
      .map((r) => '- ' + [r.name + (r.company ? ', ' + r.company : ''), r.phone, r.email, r.web].filter(Boolean).join(' | ')).join('\n')).join('\n\n');
    try { await navigator.clipboard.writeText(text); b.classList.add('is-copied'); setTimeout(() => b.classList.remove('is-copied'), 2500); } catch (e) { b.classList.add('is-failed'); setTimeout(() => b.classList.remove('is-failed'), 2500); }
  }));

  dash.draw('mkt-projects', (el) => {
    const rows = hx.rows('projects');
    if (!rows) { hx.placeholder(el, 'div'); return; }
    const st = { waiting_on_you: 'Waiting on you', moving: 'Moving', waiting_on_others: 'Waiting on others', stalled: 'Slipping', not_started: 'Not started', done: 'Done' };
    const mine = rows.map((r, i) => [r, i]).filter(([r]) => r.area === 'Marketing' && r.status !== 'done');
    if (!mine.length) { el.replaceChildren(hx.el('p', 'hx-placeholder', 'No marketing projects open.')); return; }
    el.replaceChildren(...mine.map(([r, i]) => {
      const c = hx.el('div', 'hx-mini' + (r.status === 'waiting_on_you' || r.status === 'stalled' ? ' is-warn' : ''));
      c.append(hx.mark(hx.el('small', null, st[r.status] || r.status), 'projects', 'status', i), hx.mark(hx.el('b', null, r.name), 'projects', 'name', i));
      if (r.next_step) c.append(hx.mark(hx.el('p', null, 'Next: ' + r.next_step), 'projects', 'next_step', i));
      return c;
    }));
  });

  dash.draw('leads', (el) => {
    const rows = hx.rows('leads');
    if (!rows) { hx.placeholder(el, 'div'); return; }
    if (!rows.length) { el.replaceChildren(hx.el('p', 'hx-placeholder', 'No new leads since yesterday.')); return; }
    el.replaceChildren(...rows.map((r, i) => {
      const c = hx.el('div', 'hx-mini' + (Number(r.score) >= 7 ? ' is-warn' : ''));
      c.append(hx.mark(hx.el('small', null, [r.source, r.score != null && r.score !== '' ? 'score ' + r.score : ''].filter(Boolean).join(' · ')), 'leads', 'source', i));
      c.append(hx.mark(hx.el('b', null, r.name), 'leads', 'name', i));
      if (r.address) c.append(hx.mark(hx.el('p', null, r.address), 'leads', 'address', i));
      if (r.line) c.append(hx.mark(hx.el('p', null, r.line), 'leads', 'line', i));
      return c;
    }));
  });
