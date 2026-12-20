# Santiago Avila · Portfolio

A one-page Astro portfolio about interaction design and junior development. The live address for the existing Cloudflare Pages project is https://santiago-avila-portfolio.pages.dev/. A local change isn't live until the production deployment succeeds.

## Run and review

Use a version of Node compatible with package.json (tested with Node 24). Install with `npm ci` and build with `npm run build`. Run `npm run preview` and follow the local address it prints. For a dev server use `npx astro dev --background`; stop it with `npx astro dev stop`. Do not upload node_modules or commit dist.

## Where things live

- `src/pages/index.astro` becomes the homepage at /. Its top block stores the links. The HTML contains the projects, bio and contact sections. Links like #work jump to a matching id. The two short lists at the top describe the images. The script connects each thumbnail to a large image and uses a native dialog to show it in detail. Previous/next buttons or the arrow keys change the picture. Use the magnifier or click the picture to zoom; Escape closes the viewer. The two gallery selections are independent.
- `src/Gallery.astro` turns one list of images and captions into HTML. The same template is used for Reality and Lumen. If JavaScript is off, each image still appears with a normal link to its full-size file.
- `src/style.css` defines colors, type, layout, focus states and responsive rules. Astro builds a versioned CSS file into dist/_astro and links it from the HTML. The exact filename can change with each edit.
- `public/media/` contains the logo feather, Santiago’s portrait, the opening and bridge scenes from Reality (AI-assisted pixel art) and four screenshots from Lumen. The bridge illustration doubles as the homepage image. The gallery also uses chest and door artwork directly from the game in `public/reality/`. `public/favicon.svg` is the tab icon. The original .ico is a legacy fallback.
- `public/fonts/` contains the local Fredoka and Manrope web fonts and their licenses. No remote font request is needed.
- `public/Santiago_Avila_CV.pdf` is the public résumé. Replace it with a public copy using the same filename to keep links working.
- `package.json` lists Astro and the commands. `package-lock.json` pins installed packages. `astro.config.mjs` keeps Astro's static defaults. `tsconfig.json` configures editor/type checking. Those source files are not a visitor's web page. The host serves the generated dist directory.
- `.gitignore` excludes local and generated files. Editor settings, development instructions and this README do not go into dist.

## Reality · playable introduction

The **Play the intro** link in the Reality project opens `/reality/`. The files in `public/reality/` are copied into the static build. Keep the trailing slash for relative assets. `index.html` holds the scenes and controls, `game.css` scales a 1280 × 720 stage, and `game.js` handles movement, thoughts, inventory, interactions and hints. The scene art and sprites come from the Reality project. The bundled fonts are Silkscreen, Pixelify Sans and Kreon; each includes its license.

To check the interaction, move with WASD or click a destination. Inspect with E or tap an object again when close. Collect the book and screwdriver in the chest by dragging or clicking. Tab closes the chest or toggles the inventory. At the door, try the book first: it must return to the bag. The screwdriver should release the lock. Open the door, listen to the friend, and choose Play again. P opens Pause. Keyboard alternatives: 1/2 pick items in the chest or select inventory slots, E tries a selection and Esc backs out.

The browser holds the current inventory and failed attempts in memory. When allowed, sessionStorage holds one kitchen checkpoint until the dialogue ends, so a reload in that tab can resume the scene. No server receives moves or inventory data.

## Publishing and maintenance

Cloudflare Pages builds from the main branch with `npm run build` and serves `dist`. Open the public address in a private window after a deployment. Check the image galleries, the CV and its return link, and the professional profiles. “Book a call” links to the public Google Calendar appointment page; verify it up to the time selection without making a booking.

To change the booking page, update `bookingUrl` in `src/pages/index.astro`. Leave it empty to display only the email link. To add a future project, place a new article in #work and pass its slides to the Gallery component. If the site moves, update the website constant and the URL inside the CV.
