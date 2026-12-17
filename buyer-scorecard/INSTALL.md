# One-time install: Home Scorecard (personal links)

About 15 minutes, once. After this, Claude sets up each new buyer for you.

You'll paste two files into Google Apps Script, run one setup step and publish it as a web app. Everything runs under your Google account and saves to your Drive.

## 0. Make it yours
1. Open `gas/Index.template.html` and replace "Your Name", "Your Team", "Your Brokerage", the phone number and the email with your own.
2. Put your images in `assets/`: `logo.png` (team logo), `rlp.jpg` (brokerage logo) and `head.jpg` (your headshot). Any you leave out stay blank.
3. Run `python3 gas/build_gas.py sample-data`. This writes the paste-ready files to `gas/dist/`.

(Or just ask Claude to do this part for you.)

## 1. Create the project
1. Signed in to your work Google account, go to **script.google.com** and click **New project**.
2. Click "Untitled project" at the top and rename it **Home Scorecard**.

## 2. Paste the code
1. In the file list on the left you'll see `Code.gs`. Select everything in it and delete it.
2. Open `gas/dist/Code.gs`, copy all of it, and paste it into `Code.gs`.
3. Click the **+** next to "Files", choose **HTML**, and name it **Index** (no ".html").
4. Delete what's in it, then copy all of `gas/dist/Index.html` and paste it in. It's a long file because your logos and photo are built in.
5. Click the save icon.

## 3. Run setup once
1. At the top, pick **setup** in the function menu and click **Run**.
2. Google asks for permission. Click **Review permissions**, pick your account, then **Advanced** > **Go to Home Scorecard (unsafe)** > **Allow**. ("Unsafe" only means Google hasn't reviewed your own script.)
3. When it finishes, the log at the bottom shows two lines:
   - **Registry sheet:** a link to a new sheet "Home Scorecard Registry (private, do not share)". It lists every household and link. Don't share it.
   - **Admin key:** a long code. Copy it into the `.env` file in your assistant folder as a new line: `SCORECARD_ADMIN_KEY=<the code>`. Don't paste it in chat.

## 4. Publish it as a web app
1. Click **Deploy** > **New deployment**. Click the gear next to "Select type" and choose **Web app**.
2. Description: `v1`. **Execute as: Me**. **Who has access: Anyone**.
3. Click **Deploy** and copy the **Web app URL** (ends in `/exec`).
4. Add it to `.env` as `SCORECARD_URL=<the URL>`, then tell Claude "Scorecard is installed."

**If "Anyone" isn't in the list:** your Google Workspace admin settings are blocking public web apps. In admin.google.com go to Apps > Google Workspace > Drive and Docs > Sharing settings and allow sharing outside the organization, or ask whoever manages your Google Workspace account. Without "Anyone", clients would have to sign in to Google.

## 5. Claude takes it from there
Claude can:
- Create a test household with the sample buyers and give you the three links (two buyers and your agent link) to try on your phone.
- From then on, set up each buyer: create their sheet in their Drive client folder, load their setup and give you their personal links.

## Updating later
When you change the scorecard, rebuild `gas/dist/`, paste the new file(s) over the old ones, then **Deploy** > **Manage deployments** > pencil icon > Version: **New version** > **Deploy**. The links stay the same.

## Good to know
- Clients may see a small grey Google line at the top: "This application was created by a Google Apps Script user." That's normal.
- Each person's link is private but not password-protected. Anyone they forward it to could score as them. If that happens, Claude can turn off the old link and make a new one.
- Keep client info out of anything you share publicly. The scores live only in your own Drive.
