# Michael Forsyth's website

My portfolio: https://michaelforsyth2000.github.io

It is plain HTML and CSS, so there is nothing to install or build. To see it on my Mac, I open `index.html` in a browser.

## What each file does

| File | What it does |
|---|---|
| `index.html` | The home page: who I am, my projects, the list of reports and what's next. |
| `style.css` | The look of every page. The colours, text sizes and spacing are at the top, so changing one there changes it everywhere. |
| `site.js` | Runs on every page. Closes the menu after a choice and makes the Copy buttons work. |
| `home.js` | The interactive parts of the home page: the ship listening game, the aircraft replay, the stress picture, the tool wear comparison and the contact form. |
| `sounds/` | Eight real ship recordings for the listening game, two of each kind, drawn at random. |
| `data/replay.js` | 20 minutes of aircraft tracks from my air picture tracker. |
| `data/stress.js` | The highest stress for each hole position, from my own solver. The matching pictures are in `images/stress-frames.webp`. |
| `team.js` | The team timetable on the agents page, with three made-up people. |
| `Michael-Forsyth-CV.pdf` | The public version of my CV, linked from About me and the menu. To update it, replace the file and keep the name. |
| `reports/` | One page for each project: why it matters, the decisions, what I learnt, the result, what each step does and what it can't do. |
| `agents.html`, `agents/` | The list of agent guides, and one step-by-step page for each. |
| `images/` | My photos and the pictures from my projects. `ship-1` to `ship-8` are pictures of the eight recordings. `link-card.jpg` is the picture people see when I share the link, and `icon.png` is the small one in the browser tab. |
| `fonts/` | Hanken Grotesk, the typeface, and its licence (SIL Open Font Licence). |

The contact form doesn't store or send anything. It opens the visitor's own email app with their message filled in.

## Adding a new project

1. Copy a page in `reports/`, rename it and replace the text.
2. Put its picture in `images/`.
3. In `index.html`, copy one `<article class="scene">` block and one line in the reports list, then change the text and links.
4. Add it to the menu at the top of each page.

## Credits

Ship recordings: UniqueShip, Ocean Networks Canada, CC BY 4.0. Aircraft tracks: TrajAir, CMU AirLab, CC BY 4.0. Milling data: HMoTP, Shandong University. Map tiles © OpenStreetMap contributors.
