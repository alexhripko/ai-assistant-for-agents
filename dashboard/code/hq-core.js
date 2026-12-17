
  // Every dataset reads one section of the same daily file.
  dash.loader('summary', { description: 'Takes the summary row from the daily file', fn: ({ answer }) => answer.summary });
  dash.loader('stats', { description: 'Takes the stats list from the daily file', fn: ({ answer }) => answer.stats });
  dash.loader('goals', { description: 'Takes the goals list from the daily file', fn: ({ answer }) => answer.goals });
  dash.loader('actions', { description: 'Takes the top actions from the daily file', fn: ({ answer }) => answer.actions });
  dash.loader('schedule', { description: "Takes today's schedule from the daily file", fn: ({ answer }) => answer.schedule });
  dash.loader('upcoming', { description: 'Takes the coming-up list from the daily file', fn: ({ answer }) => answer.upcoming });
  dash.loader('content', { description: 'Takes the content calendar from the daily file', fn: ({ answer }) => answer.content });
  dash.loader('emails', { description: 'Takes the emails needing the agent from the daily file', fn: ({ answer }) => answer.emails });
  dash.loader('clients', { description: 'Takes the Monday client list from the daily file', fn: ({ answer }) => answer.clients });
  dash.loader('team', { description: "Takes your team's tasks from the daily file", fn: ({ answer }) => answer.team });
  dash.loader('touches', { description: 'Takes birthdays and touch points from the daily file', fn: ({ answer }) => answer.touches });
  dash.loader('funnel', { description: 'Takes the pipeline funnel counts from the daily file', fn: ({ answer }) => answer.funnel || [] });
  dash.loader('musts', { description: 'Takes the must-dos Claude carried over from yesterday or last week', fn: ({ answer }) => answer.musts || [] });
  dash.loader('deals', { description: 'Takes the deal board (listings, buyers and deals by stage) from the daily file', fn: ({ answer }) => answer.deals || [] });
  dash.calc('deal_counts', {
    title: 'Deals in each column',
    description: 'How many deals sit in each column of the deal board',
    inputs: ['deals'],
    fn: (deals) => ['prep', 'listed', 'looking', 'conditional', 'firm', 'closed'].map((stage) => ({ stage, count: deals.filter((d) => d.stage === stage).length })),
  });
  dash.loader('bottom_line', { description: 'Takes the bottom-line sentences from the daily file', fn: ({ answer }) => answer.bottom_line || [] });
  dash.loader('feeds', { description: 'Takes the status of each system from the daily file', fn: ({ answer }) => answer.feeds || [] });
  dash.loader('calls', { description: "Takes the Prospecting Coach's call list from the daily file", fn: ({ answer }) => answer.calls || [] });
  dash.loader('projects', { description: 'Takes the project list from the daily file', fn: ({ answer }) => answer.projects || [] });
  dash.loader('todos', { description: "Takes today's items from the task calendar in the daily file", fn: ({ answer }) => answer.todos || [] });
  dash.loader('tasks', { description: 'Takes the open items from TASKS.md in the daily file', fn: ({ answer }) => answer.tasks || [] });
  dash.loader('hit_counters', { description: 'Takes the MLS hit counters numbers for each listing from the daily file', fn: ({ answer }) => answer.hit_counters || [] });
  dash.loader('news', { description: 'Rates, Local market and economy rows from the news file (refreshed Mondays and after big releases)', fn: ({ answer }) => (answer.rows || []).map((r) => ({ ...r, as_of: answer.as_of, next_refresh: answer.next_refresh || '' })) });
  dash.loader('top10', { description: 'Takes the top 10 client list from the daily file', fn: ({ answer }) => answer.top10 || [] });

  dash.calc('listing_pulse', {
    title: 'Listing pulse',
    description: "Latest week's realtor.ca 7-day views per listing, next to the week before",
    inputs: ['listings'],
    fn: (listings) => {
      const num = (v) => (v === '' || v == null ? null : +v);
      const weeks = [...new Set(listings.map((r) => r.week_of))].sort();
      const cur = weeks[weeks.length - 1];
      const prev = weeks[weeks.length - 2];
      const before = new Map(listings.filter((r) => r.week_of === prev).map((r) => [r.mls_number, r]));
      return listings
        .filter((r) => r.week_of === cur && num(r.rca_views_7d) != null)
        .map((r) => {
          const p = before.get(r.mls_number);
          return {
            mls_number: r.mls_number, address: r.address, week_of: cur, dom: num(r.dom),
            rca_views_7d: num(r.rca_views_7d), rca_views_prev: p ? num(p.rca_views_7d) : null,
            mls_fav: num(r.mls_fav), mls_fav_prev: p ? num(p.mls_fav) : null,
          };
        })
        .sort((a, b) => b.rca_views_7d - a.rca_views_7d);
    },
  });

  // Added Dec 13, 2026 : drafts waiting on the agent, new leads, open houses,
  // the trusted trades list, and the numbers behind the Today and Listings tiles.
  dash.loader('drafts', { description: 'Takes the Gmail drafts waiting for the agent to review and send from the daily file', fn: ({ answer }) => answer.drafts || [] });
  dash.loader('leads', { description: 'Takes the new realtor.ca and referral leads from the daily file', fn: ({ answer }) => answer.leads || [] });
  dash.loader('open_houses', { description: 'Takes the upcoming open houses from the daily file', fn: ({ answer }) => answer.open_houses || [] });
  dash.loader('vendors', { description: 'Takes the vendor rows from the trusted trades file', fn: ({ answer }) => answer.rows || [] });

  window.hxToday = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Edmonton', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
  // Why there's no call list today (no calls on client-update or team meeting days).
  window.hxNoCalls = () => {
    const wd = new Date(hxToday() + 'T12:00:00Z').getUTCDay();
    return wd === 1 ? 'No calls on Mondays. Today is for client updates.' : wd === 3 ? 'No calls on Wednesdays. Team meeting morning.' : wd === 0 || wd === 6 ? 'No calls on weekends.' : 'No calls picked today.';
  };

  dash.calc('waiting', {
    title: 'Waiting on you',
    description: 'Drafts ready for the agent to send, emails that need a reply, and team items that need a decision from the agent',
    inputs: ['drafts', 'emails', 'team', 'clients'],
    fn: (drafts, emails, team, clients) => {
      const slug = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60);
      const gmail = 'https://mail.google.com/mail/u/0/#drafts';
      const out = [];
      drafts.forEach((r) => out.push({ key: 'draft-' + slug(r.id || r.what), who: r.who || 'Claude', title: r.what || '', detail: [r.to ? 'To ' + r.to : '', r.note || ''].filter(Boolean).join(' · '), why: r.why || '', suggest: r.suggest || '', link: r.link || gmail, link_label: 'Open in Gmail', view: '', view_label: '' }));
      clients.filter((r) => r.status === 'draft' && !drafts.some((x) => String(x.what || '').includes(r.name))).forEach((r) => out.push({
        key: 'client-' + slug(r.type + '-' + r.name), who: 'Claude', title: (r.type === 'Seller' ? 'Weekly update for ' : 'Market touch-base for ') + r.name,
        detail: 'Draft ready in Gmail. Add your notes, then send.', link: gmail, link_label: 'Open in Gmail', view: 'clients', view_label: 'Client updates',
      }));
      emails.filter((r) => /reply|respond|waiting|decide|decision|sign|urgent|needs you/i.test(r.why || '') && !/no reply/i.test(r.why || '')).forEach((r) => out.push({
        key: 'email-' + slug(r.from + '-' + r.summary), who: 'Email', title: r.from + ': ' + r.summary, detail: r.why || '', why: r.context || '', suggest: r.suggest || '', link: 'https://mail.google.com/mail/u/0/#inbox', link_label: 'Open Gmail', view: '', view_label: '',
      }));
      team.filter((r) => r.status === 'your_call' || r.status === 'waiting_on_you').forEach((r) => out.push({
        key: 'team-' + slug(r.task), who: r.owner || 'Team', title: r.task, detail: r.ask || (r.status === 'your_call' ? 'Needs your call' : 'Waiting on you'), why: r.why || '', suggest: r.suggest || '', link: '', link_label: '', view: 'team#delegation', view_label: 'Team',
      }));
      return out;
    },
  });

  dash.calc('deadlines', {
    title: 'Deadlines, next 10 days',
    description: 'Condition, possession and other key dates from the deal board, plus deadlines and decisions from Coming up, from today (local time) through the next 10 days',
    inputs: ['deals', 'upcoming'],
    fn: (deals, upcoming) => {
      const today = hxToday();
      const t0 = Date.parse(today + 'T00:00:00Z');
      const days = (d) => Math.round((Date.parse(d + 'T00:00:00Z') - t0) / 864e5);
      const ok = (d) => /^\d{4}-\d{2}-\d{2}$/.test(d || '') && days(d) >= 0 && days(d) <= 10;
      const out = [];
      deals.filter((r) => ok(r.key_date)).forEach((r) => out.push({ date: r.key_date, in_days: days(r.key_date), title: (r.key_label || 'Key date') + ': ' + r.name, detail: [r.address, r.side].filter(Boolean).join(' · '), go: 'deals#deal-' + r.id }));
      upcoming.filter((r) => ok(r.date) && /deadline|decision/.test(r.kind || '')).forEach((r) => out.push({ date: r.date, in_days: days(r.date), title: r.label, detail: r.kind === 'decision' ? 'Decision' : 'Deadline', go: 'deals#coming' }));
      return out.sort((a, b) => a.date.localeCompare(b.date));
    },
  });

  dash.calc('today_kpis', {
    title: 'Today at a glance',
    description: 'Counts for the four tiles on Today: items waiting on the agent, people to reach out to, deadlines in the next 7 days and new leads',
    inputs: ['waiting', 'calls', 'deadlines', 'leads'],
    fn: (waiting, calls, deadlines, leads) => [
      { k: 'waiting', n: (waiting || []).length },
      { k: 'calls', n: (calls || []).length },
      { k: 'deadlines', n: (deadlines || []).filter((r) => r.in_days <= 7).length },
      { k: 'leads', n: (leads || []).length },
    ],
  });

  dash.calc('listing_kpis', {
    title: 'Listings at a glance',
    description: "Totals across the agent's listings: buyer saved searches and favourites from MLS hit counters, and realtor.ca 7-day views from the latest Monday log",
    inputs: ['hit_counters', 'listing_pulse'],
    fn: (hits, pulse) => {
      const sum = (rows, k) => (rows || []).reduce((a, r) => a + (Number(r[k]) || 0), 0);
      return [
        { k: 'searches', n: sum(hits, 'portals') },
        { k: 'favs', n: sum(hits, 'favs') },
        { k: 'views', n: sum(pulse, 'rca_views_7d') },
      ];
    },
  });

  dash.calc('market_types', {
    title: 'Local market by property type',
    description: 'Benchmark price change vs last year and months of supply for each property type, from the market news file (board monthly stats)',
    inputs: ['news'],
    fn: (news) => (news || []).filter((r) => r.section === 'local_type').map((r) => ({ type: r.type, change: r.change, months: r.months, note: r.note || '' })),
  });


  window.hx = {
    el(tag, cls, text) { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; },
    mark(e, src, field, row) { e.setAttribute('data-source', src); e.setAttribute('data-field', field); e.setAttribute('data-row', String(row)); return e; },
    rows(id) { const d = dash.data(id); return d.status === 'ok' && Array.isArray(d.data) ? d.data : null; },
    placeholder(el, tag) { const d = document.createElement(tag || 'li'); d.className = 'hx-placeholder'; d.textContent = '—'; el.replaceChildren(d); },
    parse: d3.utcParse('%Y-%m-%d'),
    fmtDay: d3.utcFormat('%a'),
    fmtDate: d3.utcFormat('%b %-d'),
    chip(text, tone) { const c = document.createElement('span'); c.className = 'hx-chip' + (tone ? ' ' + tone : ''); c.textContent = text; return c; },
  };


  // Check-offs live in the dashboard's own store: one document per day at ticks/<date>.
  window.hxTicks = (() => {
    const state = {};      // date -> { exists, data }
    const subs = {};       // date -> [redraw functions]
    let dbp = null;
    const getDb = () => (dbp = dbp || (window.claude && claude.use ? claude.use('db').catch(() => null) : Promise.resolve(null)));
    const queue = {};
    const pending = {};    // date -> { 'section/id': entry } saved here but not yet seen from the server
    const overlay = (date, data) => {
      const p = pending[date] || {};
      const out = { ...data };
      Object.keys(p).forEach((key) => {
        const [section, id] = key.split('/');
        const server = (out[section] || {})[id];
        if (server && server.at && server.at >= p[key].at) { delete p[key]; return; }
        out[section] = { ...(out[section] || {}), [id]: p[key] };
      });
      return out;
    };
    const notify = (date) => Object.values((subs[date] || {}).fns || {}).forEach((f) => { try { f(); } catch (e) { console.error(e); } });
    return {
      available: null,
      get(date) { return (state[date] && state[date].data) || {}; },
      // One listener per (date, key): draws call this every time they run, so a repeat
      // just replaces the old listener instead of piling up (that froze the page).
      async watch(date, redraw, key) {
        if (!date) return;
        const k = key || 'default';
        if (subs[date]) { subs[date].fns[k] = redraw; return; }
        subs[date] = { fns: { [k]: redraw } };
        const db = await getDb();
        window.hxTicks.available = !!db;
        document.querySelectorAll('#ticks-off').forEach((e) => { e.hidden = !!db; });
        if (!db) { notify(date); return; }
        db.doc('ticks/' + date).onSnapshot((snap) => {
          state[date] = { exists: snap.exists, data: overlay(date, snap.exists ? snap.data() : {}) };
          notify(date);
        }, () => { window.hxTicks.available = false; notify(date); });
      },
      write(date, section, id, patch, opts) {
        // Show the change on screen right away, then save it in the background. A quiet write
        // (a note being typed) doesn't redraw, so a tap that blurs the note box isn't lost.
        const entry = { ...patch, at: new Date().toISOString() };
        (pending[date] = pending[date] || {})[section + '/' + id] = entry;
        const cur0 = state[date] || { exists: false, data: {} };
        const data0 = cur0.data || {};
        state[date] = { exists: cur0.exists, data: { ...data0, [section]: { ...(data0[section] || {}), [id]: entry } } };
        if (!(opts && opts.quiet)) notify(date);
        const run = async () => {
          const db = await getDb();
          if (!db) return;
          const ref = db.doc('ticks/' + date);
          const snap = await ref.get();
          const saved = snap.exists ? (snap.data() || {}) : {};
          // Merge with what's saved, keeping every newer change made on this screen.
          const latest = ((state[date] || {}).data || {})[section] || {};
          const body = { [section]: { ...(saved[section] || {}), ...latest, [id]: ((pending[date] || {})[section + '/' + id]) || latest[id] || entry } };
          if (snap.exists) await ref.update(body); else await ref.set({ date, ...body });
          state[date] = { exists: true, data: overlay(date, { ...saved, ...body }) };
        };
        queue[date] = (queue[date] || Promise.resolve()).then(run, run);
        return queue[date];
      },
    };
  })();

  // End-of-day brain dump: saved to ticks/<today>.eod.dump (today in local time).
  (() => {
    const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Edmonton', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
    const ta = document.getElementById('dump-text'), btn = document.getElementById('dump-save');
    const status = document.getElementById('dump-status');
    dash.draw('dump-date', (el) => { el.textContent = 'For ' + new Date(today + 'T12:00:00').toLocaleDateString('en-CA', { weekday: 'long', month: 'long', day: 'numeric' }); });
    if (!ta || !btn) return;
    let loaded = false;
    const render = () => {
      const d = (hxTicks.get(today).eod || {}).dump;
      const can = hxTicks.available !== false;
      ta.disabled = btn.disabled = !can;
      if (!can) { status.textContent = 'Open HQ signed in to Claude to save.'; return; }
      if (d && !loaded && document.activeElement !== ta) { ta.value = d.text || ''; loaded = true; }
      if (d && d.at) status.textContent = 'Saved ' + new Date(d.at).toLocaleTimeString('en-CA', { hour: 'numeric', minute: '2-digit' });
    };
    btn.onclick = async () => {
      const text = ta.value.trim();
      if (!text) { status.textContent = 'Nothing to save yet.'; return; }
      btn.disabled = true; status.textContent = 'Saving…';
      try { await hxTicks.write(today, 'eod', 'dump', { text }); loaded = true; status.textContent = 'Saved. Claude will pick it up.'; }
      catch (e) { status.textContent = "Didn't save. Try again."; }
      btn.disabled = false;
    };
    hxTicks.watch(today, render, 'eod');
  })();

  // Sections with nothing in today's file stay out of the way.
  dash.onData(() => {
    const f = dash.data('funnel'), t = dash.data('top10');
    const fr = f.status === 'ok' && Array.isArray(f.data) ? f.data : null;
    const tr = t.status === 'ok' && Array.isArray(t.data) ? t.data : null;
    document.querySelectorAll('#funnel-empty').forEach((e) => { e.hidden = !fr || fr.some((r) => r.q4); });
    document.querySelectorAll('#top10-table').forEach((e) => { e.hidden = !!tr && tr.length === 0; });
    document.querySelectorAll('#top10-empty').forEach((e) => { e.hidden = !tr || tr.length > 0; });
    [['emails', 'emails'], ['delegation', 'team']].forEach(([sec, id]) => {
      const d = dash.data(id);
      document.querySelectorAll('#' + sec).forEach((s) => { s.hidden = d.status === 'ok' && Array.isArray(d.data) && d.data.length === 0; });
    });
    const c = dash.data('clients');
    document.querySelectorAll('#clients-off').forEach((e) => { e.hidden = !(c.status === 'ok' && Array.isArray(c.data) && c.data.length === 0); });
  });
