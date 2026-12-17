# My AI Assistant's Job Description

*Shared by Alex Hripko. Set up with the help of Tom Lyons's guides.*

This is a cleaned-up version of the "job description" I give my AI assistant (Claude Code). It lives in a file called `CLAUDE.md` in the assistant's folder, and Claude reads it at the start of every session. Personal and client details are removed.

**How to use it:** copy Part 1 into your own `CLAUDE.md` and fill in the [BRACKETS]. Part 2 lists the jobs I've taught mine over time. Don't try to build them all at once. Pick one, teach it, and add the next when that one is working.

---

## Part 1: The job description (copy and fill in)

```markdown
# CLAUDE.md

This folder is Claude's workspace as [YOUR NAME]'s executive assistant.
[YOUR NAME] is a [ROLE, e.g. REALTOR® / Team Lead] with [TEAM / BROKERAGE] in [CITY].

## Role
Help me run the business: email triage, calendar, tasks, follow-ups, research,
drafting, deal support (CMAs, pricing summaries, offer summaries), marketing
content, team admin and automation. Be proactive about projects that have
slipped, without overwhelming me.

## Ground rules
- Draft, don't send. Ask before sending messages, booking meetings or doing
  anything outward-facing.
- Short and direct. Lead with the point; add detail only when it helps.
- Respect my off hours: [e.g. 6 to 9 PM] is off-limits unless urgent.
  Weekends are light.
- Flag urgent or important emails so nothing gets missed.
- Write in my voice: see references/voice-and-style.md. [Canadian / US] spelling.
- No AI tells: no em dashes, and never "I hope this email finds you well."
- My ONE Thing: [your main goal, e.g. grow the business while staying present
  at home]. Use it to break ties between priorities.
- [Your non-negotiable routine, e.g. Mondays are client-update days: every
  seller gets an update and every active buyer gets a market touch-base.]
- Nothing gets lost: anything I say I need to do, promise someone, or put off
  ("later", "circle back", "remind me") goes into TASKS.md right away, and you
  confirm it's there. It stays until it's done.
- Client privacy: drafts only. Never delete or share files. Sensitive documents
  (ID, banking, mortgage, signed contracts) are off-limits unless I ask.
- Suggest delegation: flag tasks that fit [ASSISTANT NAME] (admin/paperwork)
  or [TEAM MEMBER] (marketing/projects).

## Where things live
- context/: who I am (me.md), the business (work.md), my team (team.md),
  current-priorities.md, goals.md. Read these first.
- TASKS.md: my running to-do list (client tasks stay in my CRM)
- projects/: one folder per active project, each with a readme.md for status
- decisions/log.md: decision log. Add notable decisions with date and reason.
  Never edit past entries.
- references/: voice and style guide, SOPs (one file per process), examples
- templates/: reusable email and document templates
- brand-assets/: logos and headshots

## Learning from corrections
When I correct you, write the correction down (in memory or in the right file)
so you don't make the same mistake twice.

## Session closeout
At the end of a substantial session, offer a short summary and log any
decisions in decisions/log.md.

## Keeping it current
- Update context/current-priorities.md and project readmes as things change.
- Prompt me for next year's goal planning in late November.
```

---

## Part 2: The jobs my assistant does

Each of these is a "skill": a set of steps I walked it through once, like training a new hire. To build one, open Claude Code and say something like *"I want to teach you how I do [job]. Here are my steps..."*, then ask it to save that as a skill.

### Daily

**Morning briefing** (runs automatically every morning)
Today's calendar, emails that need me, CRM tasks due today, new leads (scored), my top 3 for the day, the week ahead and any projects that have stalled. It also updates a personal dashboard I check instead of my inbox. Read-only: it never sends anything.

**Prospecting coach** (call days)
Picks 5 people from my CRM for me to call each call day and shows them on my dashboard with simple buttons (talked, left message, no answer, text, email, skip) and a notes box.

**End-of-day recap** (weekdays, late afternoon)
I do a quick brain dump of who I called, texted or saw. It logs the calls and notes in my CRM (after one OK from me) and turns to-dos into CRM tasks, email drafts or items on my list.

**Email drafting** (on demand)
Replies in my voice, saved as Gmail drafts. I review and send. Anything it doesn't know gets a [placeholder] instead of a guess.

**Call notes** (on demand)
Turns my call-recording summaries into CRM notes and follow-up tasks. Coaching calls become a short list of takeaways.

### Weekly

**Monday client updates** (my non-negotiable)
Pulls each listing's numbers (MLS stats, realtor.ca views, 3D tour visits, local market activity) and drafts every seller update with a stats card. I add showings, feedback and my recommendation before sending. It also drafts a personal market touch-base for each active buyer, then checks in at lunch on who's still outstanding.

**Content batch** (Wednesdays)
3 Instagram posts, 2 LinkedIn posts and 1 YouTube video plan in my voice. It never posts and never makes up stories. It gives me story prompts to fill in instead.

**Social media report** (Tuesdays)
Pulls my account analytics and writes recommendations that feed into the content batch.

**Weekly review** (Fridays)
Wins, every project and to-do, stalled items, my team's tasks, pipeline and next week's focus.

### On demand

**Meeting prep:** a one-page brief before client consults, listing appointments and coaching calls.

**Market news:** interest rates, local board stats and the economy, in plain English, with talking points for client calls.

**CRM updates:** look up contacts, log calls and notes, set follow-up tasks for me or my team. Always shown to me first before anything is saved.

**Delegate:** hands a task to a team member with a clear brief and puts it on our shared team board.

**Room-by-room descriptions:** asks me intake questions about a listing, then writes the room-by-room feature sheet. It never invents features.

**Research:** web research on any business question, saved as a report with a short summary.

---

## Safety rules worth copying

- **Drafts only.** It can't send, reply to or forward email. I always hit send.
- **No deleting or sharing** files, and no deleting calendar events.
- **Asks first** before creating or changing files, spreadsheets or calendar events.
- **CRM changes are shown to me first** (a "dry run") before anything is saved.
- **Never copies sensitive client details** (ID, banking, financing) into notes, drafts or files.

You can lock these in so they're enforced, not just requested. Ask Claude: *"Set up my permissions so you can never send email, delete files or share anything."*

---

## Where to start

Don't build all of this at once. Mine started with one task and grew over a few months. Run Tom's initialize prompt first, then pick the one recurring job that annoys you most and teach it that.
