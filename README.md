# An AI Executive Assistant for Real Estate Agents

*Shared by Alex Hripko*

A lot of agents have asked how I set up Claude as my executive assistant, so I've put everything in one place.

## Credit where it's due

I didn't figure this out on my own. **Tom Lyons** walked me through the whole thing, and his step-by-step resources are where I'd start. Honestly, I wouldn't be where I am with it without his help. If you get stuck, Tom is great to reach out to. He also runs the Smart Agent Collective if you want ongoing support down the road, but I'd give it a proper run yourself first.

## The big shift

The regular Claude chat window is the same experience as ChatGPT or Gemini. It can't hold your business context or do work for you. **Claude Code** is what turns it into an actual assistant, and the Claude desktop app (Code tab) is the easiest way in. You don't need to be a developer. I'm not!

## Start here: Tom's resources

1. **[Claude Code companion guide](https://tom.here.now/march-call/claude-code-ea-companion-guide.md)**: the full walkthrough, start to finish. You can skip the VS Code steps and go straight to Phase One, using your Mac Finder and the Claude desktop app instead.
2. **[Executive assistant initialize prompt](https://tom.here.now/march-call/Executive-Assistant-Initialize-Prompt.md)**: paste this into Claude Code and it interviews you, then writes your assistant's "job description" for you. The fastest way to get going.
3. **[Time and energy audit](https://tom.here.now/march-call/time_energy_audit.pdf)**: a three page worksheet that shows what each recurring task is really costing you, so you know what to hand over first. It's based on *Buy Back Your Time* by Dan Martell.

## The order I'd do it in

1. Create a folder on your Mac and name it after your assistant.
2. Open the Claude desktop app, go to the Code tab and point it at that folder.
3. Run the initialize prompt. It asks about you, your business and how you like to work, then writes a `CLAUDE.md` file (its job description and house rules).
4. Fill in the time and energy audit and pick ONE recurring task that genuinely annoys you.
5. Teach it that one task the way you would a new hire. That becomes a skill you can run any time.

## My guides

- **[My assistant's job description](job-description.md)**: a fill-in-the-blanks version of my `CLAUDE.md`, plus every job I've taught my assistant and the safety rules I use.
- **[My daily dashboard and Monday seller updates](dashboard-and-monday-updates.md)**: how they work, with prompts you can paste into Claude Code to build your own.

## Ready-made pieces (plan first, code if you want it)

Each folder starts with a plain-English guide. The code is there if you or your Claude want it.

- **[Monday seller updates](monday-updates/)**: the actual skill my assistant runs every Monday ([SKILL.md](monday-updates/SKILL.md)), plus the stats card script and a sample.
- **[Buyer home scorecard](buyer-scorecard/)**: a scorecard buyers use to rate homes after showings. Runs free on your Google account. Start with the [README](buyer-scorecard/README.md).
- **[Daily dashboard](dashboard/PLAN.md)**: the build plan, a sample day of data, and my cleaned code in [dashboard/code](dashboard/code/) if you want to see how it's done.

| Seller stats card | Buyer scorecard |
|---|---|
| ![Seller stats card with sample data](screenshots/seller-stats-card.png) | ![Buyer scorecard with sample buyers](screenshots/buyer-scorecard.png) |

*All screenshots use made-up sample data.*

## Two things that made the biggest difference

- **Treat it like onboarding an employee, not using software.** It won't be useful on day one without context. Everything you tell it about your business gets saved, so you're not repeating yourself.
- **Have it write down your corrections.** When it gets something wrong and you correct it, it saves that and stops making the same mistake. That's why it's so much better for me now than it was in the first few weeks.

Hold off on connecting tools like your CRM until it's useful on its own. Once you know what you want it doing, connecting them is the easy part.

## A note on privacy

Everything here is cleaned of personal and client information. Keep your own assistant's folder private too: it will hold client names and notes. Share templates like these, never the folder itself.
