# Daily Dashboard: Build Plan

*Shared by Alex Hripko.*

This is the plan behind the daily dashboard I open every morning instead of reading a briefing. Give this file to your Claude assistant and ask it to build your version one section at a time.

**Want to see my actual code?** It's in the [`code/`](code/) folder, cleaned of my personal and client details. It was built as a Claude artifact (a private page in a Claude account), so it's a starting point for your Claude to learn from, not a plug-and-play app. There's a sample day of data in [`sample-day.json`](sample-day.json).

---

## The big idea

- **One page, refreshed every morning.** Claude updates it as the last step of the morning briefing, from my calendar, inbox, CRM and to-do list.
- **The page never changes day to day; only the data does.** Everything is drawn from one data file per day (`data/YYYY-MM-DD.json`). Claude writes that file each morning and the page reads it. Keep the same sections every day and use an empty list `[]` for a section with nothing in it.
- **Buttons save back to Claude.** When I tick something done, mark a call or type in the brain dump box, the page saves it. Claude reads those check-offs the next morning (or at the end-of-day recap) and updates my CRM and to-do list.
- **Private.** It's a private Claude artifact in my account. Names, addresses and short context only. No phone numbers, emails, financing, ID or banking details on the page.

## Layout

A sidebar with my logo and one tab per area (it turns into a scrolling tab row on a phone). Each tab has a one-line note of what's in it.

### Today
- **Do this next:** one item at the top with Done, Open (when there's a link) and Not now (sends it to the back of the line). Order: deadlines due today, my must-dos, things waiting on me, deadlines due tomorrow, Claude's suggestions, the call list, then today's to-dos. A progress bar shows how many are done.
- **Greeting** with my ONE Thing, a search box and a button to open my CRM.
- **Four tiles:** Waiting on you, Reach out today, Deadlines this week, New leads. Each jumps to its section.
- **Bottom line:** 2 or 3 short lines on what matters today.
- **Waiting on you:** drafts to review, replies and decisions. Each has an Open in Gmail button and a Mark done tick. Every item can carry "Claude suggests" and a "What's this?" backstory, so I never lose track of why it's there.
- **Deadlines:** the next 10 days, from deal key dates.
- **Today's schedule.**
- **Who to call:** 5 people from my CRM with buttons (talked, left message, no answer, text, email, skip) and a note box.
- **Today's to-dos and must-dos** (for the day and the week; unfinished ones carry forward).
- **Brain dump box** for the end-of-day recap.
- **Family time:** in the evening the Do this next card says "Family time" and only shows the next item if I tap through.

### Pipeline
Stats (with last week's value and a target), a funnel (conversations, appointments, signed, firm, closed), my top 10 and goals with progress bars.

### Deals & deadlines
Stage tiles, key dates (conditions, possession), what's coming next and a deal board by stage: prep, listed, looking, conditional, firm, closed.

### Listings
Tiles for active listings, buyer searches, favourites and realtor.ca views; each listing's weekly MLS hit counter numbers with the change since last week; upcoming open houses with a checklist; local market stats by property type.

### Clients
The Monday update checklist (tick each seller and buyer once their update goes out), plus client care: birthdays and home anniversaries, after-close care, and a trusted trades list with a button to copy it into an email.

### Marketing
Content calendar and marketing projects.

### Market news
Interest rates, local board stats, the economy and talking points for client calls. Refreshed on Mondays and after big releases.

### Team & inbox
New leads (scored, with a suggested next step), my team's tasks (with anything needing my decision flagged), and emails that need me.

### Projects, Tasks and Quick links
Every active project with status and next step; my whole to-do list (ticks get checked off in my list the next morning); links to my CRM, MLS, Gmail drafts, calendar, Drive, Canva and so on.

## The daily data file

One file per day. Every section is a list of rows. The main ones:

| Section | What each row holds |
|---|---|
| `summary` | date, day label, where I am, a one-sentence headline, the full briefing text |
| `bottom_line` | 2 or 3 short lines of text |
| `actions` | top 3: rank, action, why, owner, date |
| `schedule` | time, title, note, a warning flag if it overlaps or falls in family time |
| `upcoming` | date, label, kind (event, meeting, client, deadline, decision, travel) |
| `emails` | from, summary, why it needs me (max 7) |
| `drafts` | Gmail drafts waiting on me: what, to whom, a note, Claude's suggestion |
| `calls` | the call list: name, why, an opener and a short script |
| `todos` | today's items from my task calendar and CRM |
| `musts` | must-dos Claude carried forward, for the day or the week |
| `stats` | label, value, last week's value, target, which direction is good |
| `funnel` | conversations, appointments, signed, firm, closed: this week, quarter, target |
| `goals` | goal, status, current, target |
| `deals` | stage, name, side, address, key date, next step |
| `hit_counters` | each listing's MLS numbers and the change since last week |
| `open_houses` | date, time, address, host, checklist progress |
| `clients` | Mondays only: name, seller or buyer, status (to do, draft, sent) |
| `touches` | birthdays, anniversaries and check-ins |
| `leads` | first name and last initial, source, score 1 to 10, suggested reply |
| `team` | task, owner, status; decisions carry the ask, the backstory and Claude's suggestion |
| `content` | date, channel, piece, status |
| `projects` | name, area, status, where it's at, next step |
| `tasks` | every open item on my to-do list |

## How to build yours

Paste this into Claude Code:

> "Read dashboard/PLAN.md. I want my own version of this daily dashboard as a private Claude artifact. Interview me about which sections I want, then build it with just Today (Do this next, schedule, top 3, emails, deadlines, to-dos) and one data file per day. Use my brand, light mode only, and make sure it works on my phone. Refresh it as the last step of my morning briefing. We'll add the other tabs one at a time."

Tips:
- **Start with Today only.** Add a tab when you notice you keep looking for something.
- **Lead with one thing.** The Do this next card is the part I use most.
- **Let it carry things forward** so nothing falls off.
