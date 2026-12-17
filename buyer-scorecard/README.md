# Buyer Home Scorecard

*Shared by Alex Hripko.*

A private, branded scorecard each buyer household uses to rate homes after showings. Every person gets their own link (no sign-in), scores each home 1 to 10 on location, value and the home itself, and the scorecard ranks the homes out of 100.

It runs free on your own Google account (Google Apps Script), and each household's scores save to a Google Sheet in your Drive, so your Claude assistant can read them and spot patterns ("you keep marking down split-levels").

## What it does
- **Score out of 100:** each item is rated 1 to 10, averaged by section (Location / Value and costs / The home itself), then weighted (default 35/30/35 for detached).
- **Couples score separately.** A partner's scores stay hidden until you've finished that home. The combined score is the average, and big gaps get flagged, which makes for a great conversation.
- **Checklists change by property type:** detached, semi-detached, townhouse, condo and acreage.
- **Like and dislike tags.** Anything tagged in 3 or more homes shows up under "What we're noticing".
- **Dealbreakers** drop a home from the rankings.
- **First impression** (could see us here / maybe / not for us) and notes.
- **Agent view:** you see all scores, can score for either person, add homes and change the setup.

## Try it first
Open `gas/dist/demo.html` in your browser (download the file, then double-click it). It has sample buyers and made-up homes, and you can switch between the two buyers and the agent view. Nothing is saved.

## Files
- `INSTALL.md`: the one-time setup (about 15 minutes).
- `consult-guide.md`: how to set weights and dealbreakers with your buyers at the consult.
- `gas/Code.gs`: the server code you paste into Google Apps Script.
- `gas/Index.template.html`: the page. Your name, team, brokerage, phone and email are near the top: search for "Your Name".
- `gas/build_gas.py`: builds the paste-ready files in `gas/dist/` with your logo and photo added.
- `gas/scorecard.py`: a helper your Claude assistant uses to set up households and add homes.
- `sample-data/`: a sample household (Jordan and Casey) with five made-up homes.

## The easy way
Download this folder into your assistant folder, then tell Claude Code:

> "Help me set up the buyer scorecard in projects/buyer-scorecard. Put in my name, team, brokerage and contact details, add my logo and headshot, build it, and walk me through INSTALL.md one step at a time."
