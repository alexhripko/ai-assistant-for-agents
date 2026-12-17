  // Focus mode (Dec 13, 2026). Today leads with ONE next thing, long lists show 3
  // with "show more", and a running count of what's done today shows progress.

  // Lists on Today show the first 3 items; the rest sit behind "Show N more".
  window.hxCapOpen = window.hxCapOpen || {};
  let hxNextT = null;
  window.hxNextSoon = () => { clearTimeout(hxNextT); hxNextT = setTimeout(() => dash.draw('next'), 0); };
  window.hxCap = (el, key, n) => {
    n = n || 3;
    hxNextSoon();
    if (!el.closest('#home')) return;
    const items = Array.from(el.children).filter((li) => !li.classList.contains('hx-placeholder') && !li.classList.contains('hx-more'));
    if (items.length <= n) return;
    const open = !!hxCapOpen[key];
    items.forEach((li, i) => { if (i >= n) li.hidden = !open; });
    const more = hx.el('li', 'hx-more');
    const b = hx.el('button', 'hx-textlink', open ? 'Show less' : 'Show ' + (items.length - n) + ' more');
    b.type = 'button';
    b.onclick = () => { hxCapOpen[key] = !open; dash.draw(el.getAttribute('data-draw')); };
    more.append(b);
    el.append(more);
  };

  // Context for anything waiting on the agent: Claude's suggestion always shows, the backstory
  // sits behind "What's this?" so the list stays short.
  window.hxWhy = (why, suggest) => {
    const out = [];
    if (suggest) { const p = hx.el('p', 'hx-suggest'); p.append(hx.el('b', null, 'Claude suggests: '), document.createTextNode(suggest)); out.push(p); }
    if (why) {
      const det = hx.el('details', 'hx-why');
      det.append(hx.el('summary', null, "What's this?"), hx.el('p', null, why));
      out.push(det);
    }
    return out;
  };

  (() => {
    const slug = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60);
    let showEvening = false;
    const hour = () => Number(new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Edmonton', hour: 'numeric', hourCycle: 'h23' }).format(new Date()));
    const redraw = () => dash.draw('next');

    // Everything the agent could do next, in order: dates that can't slip, the agent's own must-dos, what's
    // waiting on the agent (first on Mondays, client update day), Claude's suggestions, calls, then to-dos.
    const queue = () => {
      const today = hxToday();
      const out = [];
      let done = 0;
      const watch = (date) => { if (date) hxTicks.watch(date, redraw, 'next'); };
      watch(today);
      const nx = hxTicks.get(today).next || {};
      const add = (it, isDone) => { if (isDone) done += 1; else out.push({ ...it, skipped: !!(nx[it.key] && nx[it.key].skipped) }); };

      const dls = hx.rows('deadlines') || [];
      const dl = (r) => ({ key: 'dl-' + slug(r.date + '-' + r.title), tag: r.in_days === 0 ? 'Due today' : 'Due tomorrow', title: r.title, detail: r.detail || '', go: r.go || 'deals', goLabel: 'Open the deal',
        finish: () => hxTicks.write(today, 'next', 'dl-' + slug(r.date + '-' + r.title), { done: true, title: r.title }) });
      const dlDone = (r) => !!(nx[dl(r).key] && nx[dl(r).key].done);
      dls.filter((r) => r.in_days === 0).forEach((r) => add(dl(r), dlDone(r)));

      const musts = () => {
        watch(hxMust.today);
        hxMust.items('today').forEach((m) => add({ key: 'must-' + m.id, tag: 'Your must-do', title: m.text, detail: m.from ? 'Carried over' : '',
          finish: () => hxTicks.write(hxMust.today, 'must', m.id, { text: m.text, done: true, added: m.added, from: m.from }) }, m.done));
      };
      const waiting = () => {
        const t = hxTicks.get(today).waiting || {};
        (hx.rows('waiting') || []).forEach((r) => add({ key: 'wait-' + r.key, tag: r.who === 'Email' ? 'Reply' : r.who === 'Claude' ? 'Ready to send' : 'Waiting on you · ' + r.who, title: r.title, detail: r.detail || '', why: r.why || '', suggest: r.suggest || '',
          link: /^https:\/\//.test(r.link || '') ? r.link : '', linkLabel: r.link_label || 'Open', go: r.view || '', goLabel: r.view_label || 'Open',
          finish: () => hxTicks.write(today, 'waiting', r.key, { done: true, title: r.title }) }, !!(t[r.key] && t[r.key].done)));
      };
      if (hxMust.isMonday) { waiting(); musts(); } else { musts(); waiting(); }

      dls.filter((r) => r.in_days === 1).forEach((r) => add(dl(r), dlDone(r)));

      (hx.rows('actions') || []).forEach((r) => {
        watch(r.date);
        const d = !!r.date && !!(((hxTicks.get(r.date).actions || {})['a' + r.rank] || {}).done);
        if (!r.date) return;
        add({ key: 'act-' + r.rank, tag: 'Claude suggests', title: r.action, detail: r.why || '',
          finish: () => hxTicks.write(r.date, 'actions', 'a' + r.rank, { done: true, action: r.action }) }, d);
      });

      const calls = hx.rows('calls') || [];
      if (calls.length) {
        watch(calls[0].date);
        const t = hxTicks.get(calls[0].date).calls || {};
        const marked = calls.filter((c) => t[c.id] && t[c.id].status).length;
        done += marked;
        const left = calls.length - marked;
        if (left) out.push({ key: 'calls', tag: 'Prospecting', title: 'Make your calls: ' + left + ' ' + (left === 1 ? 'person' : 'people') + ' left', detail: 'Start with ' + (calls.find((c) => !(t[c.id] && t[c.id].status)) || {}).name + '.', go: 'home#calls', goLabel: 'Go to the call list', skipped: !!(nx.calls && nx.calls.skipped) });
      }

      const todos = hx.rows('todos') || [];
      if (todos.length) {
        const date = todos[0].date;
        watch(date);
        const t = (date && hxTicks.get(date).todos) || {};
        todos.filter((r) => !(r.kind === 'gtask' && r.due && r.due < date)).forEach((r) => {
          if (!date) return;
          add({ key: 'todo-' + r.id, tag: r.kind === 'birthday' ? 'Birthday' : r.time ? 'To-do · ' + r.time : 'To-do', title: r.title, detail: r.kind === 'birthday' ? 'Call, text or card' : (r.note || ''),
            finish: () => hxTicks.write(date, 'todos', r.id, { done: true, title: r.title }) }, !!(t[r.id] && t[r.id].done));
        });
      }
      // Anything the agent said "not now" to goes to the back of the line.
      return { items: out.filter((i) => !i.skipped).concat(out.filter((i) => i.skipped)), done, today };
    };

    dash.draw('next', (el) => {
      const { items, done, today } = queue();
      const can = hxTicks.available !== false;
      const h = hour();
      const card = el.closest('.hx-next');
      el.replaceChildren();

      // Progress: what's done today and what's left.
      const total = done + items.length;
      const prog = hx.el('div', 'hx-next-prog');
      const bar = hx.el('span', 'hx-next-bar');
      const fill = hx.el('span');
      fill.style.width = (total ? Math.round((done / total) * 100) : 0) + '%';
      bar.append(fill);
      prog.append(hx.el('span', 'hx-next-count', done ? done + ' done today' : 'Nothing ticked off yet today'), bar, hx.el('span', 'hx-next-left', items.length ? items.length + ' to go' : ''));

      if (h >= 18 && h < 21 && !showEvening) {
        if (card) card.classList.add('is-quiet');
        el.append(hx.el('p', 'hx-eyebrow', 'Family time'), hx.el('p', 'hx-next-title', 'It can all wait until tomorrow.'));
        const b = hx.el('button', 'hx-textlink', 'Show my next thing anyway');
        b.type = 'button';
        b.onclick = () => { showEvening = true; redraw(); };
        el.append(b, prog);
        return;
      }
      if (card) card.classList.remove('is-quiet');

      const it = items[0];
      if (!it) {
        el.append(hx.el('p', 'hx-eyebrow', 'Do this next'), hx.el('p', 'hx-next-title', total ? 'All clear. Nice work today.' : 'Nothing lined up yet. The morning briefing fills this in.'), prog);
        return;
      }
      el.append(hx.el('p', 'hx-eyebrow', 'Do this next · ' + it.tag));
      el.append(hx.el('p', 'hx-next-title', it.title));
      if (it.detail) el.append(hx.el('p', 'hx-next-detail', it.detail));
      el.append(...hxWhy(it.why, it.suggest));
      const acts = hx.el('div', 'hx-next-acts');
      if (it.finish) {
        const d = hx.el('button', 'hx-btn hx-next-done', 'Done');
        d.type = 'button';
        d.disabled = !can;
        d.onclick = () => { d.disabled = true; it.finish(); };
        acts.append(d);
      }
      if (it.link) { const a = hx.el('a', 'hx-btn' + (it.finish ? ' ghost' : ''), it.linkLabel); a.href = it.link; a.target = '_blank'; a.rel = 'noopener'; acts.append(a); }
      if (it.go) { const g = hx.el('button', 'hx-btn' + (it.finish || it.link ? ' ghost' : ''), it.goLabel); g.type = 'button'; g.onclick = () => hxGo(it.go); acts.append(g); }
      if (items.length > 1) {
        const s = hx.el('button', 'hx-textlink', 'Not now');
        s.type = 'button';
        s.disabled = !can;
        s.onclick = () => hxTicks.write(today, 'next', it.key, { skipped: true, title: it.title });
        acts.append(s);
      }
      el.append(acts, prog);
      if (items[1]) el.append(hx.el('p', 'hx-next-then', 'Then: ' + items[1].title));
    });
  })();
