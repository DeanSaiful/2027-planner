# My 2027 planner

A click-and-type planner for 2027, in plain HTML, CSS and JavaScript. No build step.

**Pages**

- **Dashboard:** the day's to-dos and habits, month and week focus you can type into, and what is coming up.
- **Year:** word of the year, yearly goals by area, each with an optional target to fill up (RM3,500 of RM10,000), today's to-dos, and all 12 months at a glance.
- **Month:** a calendar for each month with a monthly focus. Tap a day to add to-dos and a note. Malaysian national holidays and their replacement days are marked. Choose your state in Settings to add its own.
- **Week:** every week that touches 2027, Monday to Sunday, with ISO week numbers (Week 1 starts 4 January; 1 to 3 January are in Week 53 of 2026), with to-dos per day, habit ticks per day, a weekly focus and notes.
- **Habits:** add habits for every day or a number of times a week, tick each day, see this month's count, your current streak and your best streak.
- **Projects:** side projects with status (Idea, Planning, Building, Paused, Done), a task list that works out the progress, next step and notes.
- **Journal:** dated entries. To show the Read the journal button, put the live address in `JOURNAL_URL` near the top of `app.js`.
- **Stats:** charts of to-dos, habit ticks, goals and projects. Repeating to-dos count up to today.
- **Settings:** the welcome banner (your name, a meadow, beach, city or village background, and whether it moves), colour choice (lavender, peach, mint, sky, rose), Firebase sign-in, backup download, copy and restore.

To-dos can repeat daily, on weekdays or weekly, and unfinished ones can be moved to the next day.

**Files**

| File | What it does |
| --- | --- |
| `index.html` | The page shell and navigation |
| `style.css` | All styling. Colours are the variables at the top |
| `app.js` | Everything else: pages, saving, Firebase sync |
| `scenes.js` | Draws the pictures in the welcome banner. Their light and movement are in `style.css` |
| `config.js` | Your Firebase web app keys go here |
| `firestore.rules` | The privacy rules to paste into Firestore |
| `manifest.webmanifest`, `icons/` | Name and icons for the installed app |
| `sw.js` | Lets the planner open offline |
| `firebase.json`, `.firebaserc` | Firebase Hosting settings |
| `old-colours.md` | The old colour palette, for reference |

## How saving works

- Every change saves straight away to this browser's local storage, so it works with no setup.
- When `config.js` has your Firebase keys and you're signed in, changes also go to Firestore about a second later. On another device, sign in and your planner loads from Firestore.
- If two devices both changed while apart, their entries are joined, and notes that clash keep both texts. Something deleted on one of them may come back in that case.
- **Clear everything** (Settings > Danger zone) downloads a backup, asks you to type CLEAR, then empties this device and the Firestore copy.
- Backups: Settings > Backup downloads everything as one JSON file. Do this once a month or so.

Size: a full year of planning is usually well under 1 MB, so local storage (about 5 MB per site) has room, and Firestore's free Spark plan (1 GB) holds many years. Local storage can be cleared by the browser, so Firestore and backups are what keep your data safe long term.

## Set up Firebase (about 10 minutes, free Spark plan)

1. Go to console.firebase.google.com, press **Create a project**, give it a name (for example `my-planner-2027`). Google Analytics is not needed.
2. Add a web app: on the project page press the **</>** (Web) icon, give it a nickname, leave Hosting unticked, press **Register app**. Copy the `firebaseConfig` values it shows into `config.js` (apiKey, authDomain, projectId, storageBucket, messagingSenderId, appId).
3. Turn on sign-in: **Build > Authentication > Get started > Sign-in method > Email/Password**, switch on the first toggle, **Save**.
4. Add yourself as the only user: **Authentication > Users > Add user**, with your email and a password. You sign in to the planner with these.
5. Create the database: **Build > Firestore Database > Create database**, pick the location **asia-southeast1 (Singapore)**, start in **production mode**.
6. Set the privacy rules: in Firestore open the **Rules** tab, replace everything with the contents of `firestore.rules`, press **Publish**.
7. Tell Firebase where the planner lives: **Authentication > Settings > Authorized domains**. `localhost` is already there. Add your deployed address (for example `my-planner.vercel.app`) once you deploy.
8. Open the planner, go to **Settings > Cloud saving**, type your email and password and press **Sign in**. The top bar should then say **Synced**.

The web keys in `config.js` are meant to be public. The rules in `firestore.rules` mean only your signed-in account can read or change your planner. Nobody else can sign up, because the planner has no sign-up form and you add users yourself.

## Run it on your computer

```
python -m http.server
```

Then open http://localhost:8000. Opening `index.html` straight from the file system works for local storage, but not for sign-in, installing or offline use.

## Deploy to Firebase Hosting

Run these in this folder. Needs Node.js; nothing is installed globally.

```
npx firebase-tools@latest login
npx firebase-tools@latest deploy --only hosting --project planner-saifuldean
```

The planner is then at https://planner-saifuldean.web.app. `--only hosting` leaves the database, its rules and sign-in settings alone.

Each address has its own local storage, so before the first visit make sure the old address shows **Synced**, then sign in at the new one to bring your planner across.

**Install it:** on Android, open the address in Chrome, then menu > Add to Home screen > Install. On iPhone, open it in Safari, then Share > Add to Home Screen, and sign in once inside the installed app.

## Ideas for later

- A 2028 planner: in a copy of this folder, change `YEAR` and the three `LS_` names at the top of `app.js`, the `HOLIDAY_LIST` list and the texts that say 2027. Firestore already keeps each year in its own document.
- Change the habit and status colours in the `PASTELS`, `AREAS` and `STATUS` lists near the top of `app.js`.
