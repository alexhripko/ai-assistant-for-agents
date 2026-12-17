# How I Built My Daily Dashboard and Monday Seller Updates with Claude

*Shared by Alex Hripko. My setup started with Tom Lyons's guides.*

These are two of the most useful things my AI assistant does for me. Below is what each one does, what you need, and a prompt you can paste straight into Claude Code to build your own version. Personal and client details are removed.

**Before you start:** have your assistant folder and CLAUDE.md set up first (Tom's initialize prompt does this). Build the Monday updates first, then the dashboard. The dashboard is more useful once it has things to show.

---

## Part 1: Monday seller updates

*Want the real thing? My actual Monday skill and stats card script are in [monday-updates/](monday-updates/).*

### What it does
Every Monday morning, Claude pulls each listing's numbers for the week and drafts a seller update email for every active listing, with a branded stats card in the email. The drafts are sitting in Gmail when I sit down. I add showings, feedback and my recommendation, then hit send.

It also drafts a short, personal market touch-base for each active buyer, and at lunch it tells me who's still outstanding.

### Where the numbers come from
- **MLS back end:** the listing's hit counter stats (client portals, client views, favourites, possibilities, agent views and how many agents sent it to buyers). On Pillar 9 this is **My Hit Counters**.
- **Comparable listings:** a saved MLS search for each listing, named with the property address, showing actives, pendings and sales in the last 7 days. I set these up once and Claude just runs them.
- **realtor.ca back end:** 7-day views, favourites, photo views, tours and requests for directions.
- **3D tour analytics:** the weekly stats email from the tour company (iGuide in my case).
- **Local market stats:** the board's numbers for the seller's community and property type.
- **Me:** showings, open house traffic and feedback. Claude never guesses these and leaves a placeholder if I haven't sent them.

Claude logs every listing's numbers to a spreadsheet each week, so every email can say what changed since last week ("12 new favourites this week, 31 total").

### What you need
- Claude Code (the Claude desktop app, Code tab)
- The Gmail connector turned on (for drafts and the tour stats emails)
- Claude in Chrome (so Claude can read your MLS and realtor.ca back ends using your own logins)
- Your CRM, if you want it to pull the list of active sellers and buyers (optional to start; you can just tell it who your listings are)

### Paste this into Claude Code

```text
I want to build a Monday seller update routine. Interview me first, then build
it as a skill called "monday-client-updates" and test it with one listing.

What it should do every Monday:
1. List my active listings and active buyers (ask me where that list lives:
   my CRM or a list I give you).
2. For each listing, collect this week's numbers, read-only, using Claude in
   Chrome with my own logins:
   - my MLS hit counters (portals, client views, favourites, possibilities,
     14-day unique views, agent views, agent published)
   - the comparable listings from a saved search named after the listing's
     address (never edit or delete my saved searches)
   - realtor.ca listing insights for the last 7 days (views, favourites,
     photo views, tours, directions)
   - the weekly 3D tour analytics email in Gmail
   - local board stats for the seller's community and property type
3. Log each listing's numbers in a CSV (one row per listing per week, listing
   stats and addresses only, no seller contact info) so you can compare to
   last week.
4. Build a stats card image for each listing that shows every number with
   its change from last week, using my brand (ask me for my logo and colours).
5. Draft each seller update as a new Gmail draft in my voice, with the card
   inline after the first paragraph. Keep it short: showings and feedback,
   the biggest changes, the market, and "My take & next steps".
   Subject: "<full address> - Update <Month D, YYYY>".
6. Draft a short, personal market touch-base for each active buyer, based on
   their area, price range and property type.
7. At 1 PM, check my sent mail and tell me who still needs an update.

Rules:
- Drafts only. Never send anything.
- Read-only on the MLS and realtor.ca: never click save, edit, submit or delete.
- Never type my passwords. If a login page shows, stop and ask me to sign in.
- Never invent numbers. Leave a placeholder like [CHECK: showings?] instead.
- If a price change or other judgement call comes up, flag it for me
  instead of deciding.

Once it works, schedule it to run every Monday at 9 AM, and the check-in at
1 PM.
```

### Tips from doing this for a while
- **Start with one listing** and get the email exactly how you like it before adding the rest.
- **Send Claude one of your real past updates** so it learns your format and tone. Remove the client's name and details first.
- **The weekly log is the secret.** Once a few weeks are in it, the "up from last week" comparisons write themselves.
- **Showings and feedback still come from you.** That's the part sellers care about most, and it keeps the email personal.

---

## Part 2: The daily dashboard

*Want more detail? The full build plan and my cleaned code are in [dashboard/](dashboard/PLAN.md).*

### What it does
Instead of reading a long morning briefing, I open one page. Claude refreshes it every morning from my calendar, inbox, CRM and to-do list. It's built as a Claude artifact (a private web page in my Claude account), so it works on my phone too.

### What's on mine
- **Today:** one "Do this next" card at the top, then what's waiting on me (drafts to review, replies, decisions), deadlines for the next 10 days, today's schedule, who to call and a brain dump box.
- **Pipeline:** stats, a funnel (conversations, appointments, signed, firm, closed), my top 10 and goals.
- **Deals & deadlines:** a board of every deal by stage with its key dates.
- **Listings:** each listing's weekly MLS and realtor.ca numbers, upcoming open houses and local market stats.
- **Clients:** Monday update checklist, birthdays and home anniversaries, past-client care and a trusted trades list.
- **Marketing:** content calendar and marketing projects.
- **Market news:** rates, local stats and talking points for client calls.
- **Team & inbox:** new leads, my team's tasks and emails that need me.
- **Tasks, Projects and Quick links.**

Buttons on the page save back to Claude. When I tick something done or mark a call (talked, left message, no answer), Claude reads it the next morning and updates my CRM and to-do list.

### What you need
- Claude Code with a morning briefing already working (build that first: calendar, emails that need you, tasks due today)
- The Gmail and Google Calendar connectors
- Your CRM connected, if you want pipeline and call lists on it (optional to start)

### Paste this into Claude Code

```text
I want a daily dashboard I can open instead of reading my morning briefing.
Interview me first about what I want to see, then build it as a private
Claude artifact.

How it should work:
- The page reads everything from one data file per day, so you only update
  the data each morning, not the page.
- Refresh it as the last step of my morning briefing, every day.
- Start simple with these sections: today's schedule, my top 3 actions,
  emails that need me, deadlines this week, and my to-do list.
- At the top, show one "Do this next" item with a Done button, so I know
  exactly where to start.
- Add tick boxes that save my check-offs, and read them back the next
  morning to update my to-do list.
- Use my brand (ask me for my logo, fonts and colours). Light mode only.
- Make it work well on my phone.

Privacy: names, addresses and short context only. No phone numbers, emails,
financing amounts or ID details on the page.

Once that works, we'll add sections one at a time: pipeline, deals,
listings, clients, marketing and team.
```

### Tips from doing this for a while
- **Start with 4 or 5 sections.** Mine grew over a couple of months. Add a section only when you notice you keep looking for something.
- **Lead with one thing.** The "Do this next" card is the part I use most. A long list is easy to ignore.
- **Let it carry things forward.** Anything I don't finish rolls to tomorrow, so nothing falls off.
- **Keep it private.** The page lives in your Claude account. Only share it if you mean to.

---

## Where to start

Pick one. If Mondays are your crunch, start with seller updates. If your mornings feel scattered, start with the briefing and dashboard. Teach it one piece, use it for a week, then add the next.
