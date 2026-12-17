---
name: monday-client-updates
description: Monday client update routine. Weekly updates to every seller (listing owner) and a market touch-base with every active buyer. Lists who needs an update, drafts seller update emails from numbers Claude collects on the MLS, realtor.ca and Gmail, drafts buyer market touch-bases as Gmail drafts, and checks who's still outstanding. Use when I say "Monday updates", "seller updates", "buyer touch-bases" or "who still needs an update".
---

# Monday Client Updates

*A starting point shared by Alex Hripko. Put this file in your assistant folder at `.claude/skills/monday-client-updates/SKILL.md`, then ask Claude to walk through it with you and fill in the [BRACKETS] for your own setup.*

Every Monday, I update **every seller** with their weekly listing update and touch base with **every active buyer** about the market. Treat it as top priority.

**Draft, never send.** Read my CRM only for my own clients.

## Modes
Pick the mode from my request. If it's unclear, start with **1. Who needs an update**.

### 1. Who needs an update
Get my active sellers and active buyers from [MY CRM, e.g. Follow Up Boss stages "Seller Active" and "Active Buyer"], or from the list I keep in [FILE]. Show two short lists, **Sellers** and **Buyers**, by name. If a count looks wrong, say so and ask me. Don't guess.

### 2. Seller update emails
Collect each active listing's numbers yourself from the places below, then turn them into the email and the stats card. Use Claude in Chrome with my own logins.

**Read-only on every website.** Look and copy numbers only. Never click save, submit, edit or delete. Never type my passwords: if a login page shows, stop and ask me to sign in, then carry on.

**A. MLS back end** ([MY BOARD'S MLS, e.g. Matrix], the hit counter view for my listings)
- **Key numbers (always collect, compare week to week):** client portals, client views, client favourites, client possibilities.
- **Supporting numbers (use when they tell a story):** 14-day unique views (recent momentum), agent published (agents who sent it to buyers), agent views.
- Skip numbers that mean little to a seller or read badly (for example agent rejected).
- These are totals since listing, so the weekly change is this week minus last week. Say it that way: "12 new favourites this week, 31 total".

**B. Comparable listings (saved searches)**
I keep a saved MLS search for each listing, named exactly the property address. Open it, run it and read the results: actives, pendings and sales in the past 7 days. For each comp, note the address, price, status, days on market and a 2 to 4 word note if the result shows enough. **Never edit, re-save or delete a saved search.** If a listing has no saved search, say so and leave comps out rather than searching on your own.

**C. realtor.ca back end** (listing insights, 7 days)
Views, favourites (a key number), photo views, property tours and requests for directions. Compare with last week. If a number is only readable in a graph and unclear, flag it `[CHECK]`.

**D. Gmail**
- **3D tour analytics:** the weekly stats email from [MY TOUR COMPANY, e.g. iGuide]. Take last 7 days and all time visits. If none came this week, say so instead of reusing old numbers.
- **Last week's update:** if the weekly log (below) has no row for last week, use my last sent update to this seller for last week's numbers.

**E. From me: showings, open houses and feedback**
At the start, ask me for each listing's showings, open house traffic and feedback. If I haven't sent them, draft anyway with a bold `[ME: showings and feedback]` placeholder. Never guess these.

**Weekly numbers log:** `projects/seller-updates/weekly-numbers.csv`, one row per listing per Monday. Read last week's row first; that's where "vs last week" comes from. After collecting, append this week's row. Listing stats and addresses only: no seller names or contact details. Never edit past rows.

**Stats card:** every seller update includes the stats card as an inline image, built with `scripts/render_card.py` (JSON in, PNG out; see the field list at the top of the script and `scripts/sample.json`). Pass last week's value as `<field>_prev` so each tile shows its weekly change. Only use numbers you collected or I gave you: leave a field out rather than guess, and the card drops that tile. Put the card in the draft right after the first paragraph, at 600 px wide.

**For each listing:**
1. Write in my voice (see `references/voice-and-style.md`). Start with "Hi NAME,".
2. Keep it short: showings and feedback, the biggest MLS and online changes vs last week, one or two sentences on the seller's own community and property type from my board's latest stats, then **"My take & next steps"** (1 to 3 sentences on momentum, feedback themes and any recommendation). If a recommendation is a judgement call, especially a price change, write `[ME: confirm recommendation]` instead of deciding.
3. Save a **Gmail draft** as a new email (not a reply in last week's thread). Subject: `<full property address> - Update <Month D, YYYY>`.
4. **Never invent numbers.** Leave a missing one as `[ME: n/a?]` or drop the line.

If a source can't be reached (logged out, no tour email), draft with what's there, mark the gaps and list them in your report.

### 3. Buyer market touch-bases
For each active buyer:
1. Get their criteria (area, price, property type, timeline) from my CRM notes and recent emails.
2. Get market data for their segment from my board's latest stats (this month vs last year, plus the last 7 days if available).
3. Draft a short, personal touch-base (4 to 7 sentences): what's happening in *their* segment, what it means for them (leverage, competition, timing), any listing note I add, and a clear next step ("Want to see anything this week?").
4. Save as a **Gmail draft**. Two buyers in different segments shouldn't get the same email.

### 4. Who's still outstanding
1. Get the lists (mode 1).
2. Search my sent mail from today and match recipients to clients.
3. Report **done vs still to go**, by name. Someone may have been reached by phone or text instead, so say that.
4. When run as the Monday afternoon check-in, send one short, warm notification. For example: "Monday updates: 6 of 8 sellers done, 3 buyers to go. You've got this!"

## Rules
- Read-only in my CRM and on every website. Never send email. Drafts only.
- Names only in files and notifications: no phone numbers, emails or financial details.
- Report back briefly: which drafts were made (with Gmail links) and any placeholders to fill in.

## Scheduling (optional)
Once it works, ask Claude to schedule mode 2 and 3 for Monday mornings and mode 4 for Monday afternoons.
