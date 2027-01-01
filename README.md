# Santiago Avila · Portfolio

[Open the portfolio](https://santiago-avila-portfolio.pages.dev/) · [Download the CV](https://santiago-avila-portfolio.pages.dev/Santiago_Avila_CV.pdf)

Interaction design and development work from Bogotá, Colombia.

## [Reality](public/reality/)

A narrative game about waking up in a familiar place without knowing the people who live there.

[Play Reality](https://santiago-avila-portfolio.pages.dev/reality/) · [Windows ZIP](https://santiago-avila-portfolio.pages.dev/reality/Reality_Windows_1.1_EN.zip) · [Player guide](public/reality/Player_Guide.pdf) · [Screenshots and credits](public/reality/)

[![A bandaged character wakes in a cabin bedroom.](public/reality/screenshots/reality-bedroom.webp)](https://santiago-avila-portfolio.pages.dev/reality/)

## [Lumen](https://santiago-avila-portfolio.pages.dev/#lumen)

A study tutor that adapts its prompts to the learner’s last attempt. The gallery follows one session from the first question to the review.

## [Forma](https://santiago-avila-portfolio.pages.dev/forma/)

A browser-based design tool for generating, editing and testing components. The Spanish A6 demo runs locally. It includes 45 button, 30 input and 16 card variants, with JSON and CSV exports. The original naming matrix was prepared with DeepSeek and is checked locally. The demo has no API connection.

## Run the portfolio

Use Node 22.12 or later. Tested with Node 24.

```sh
npm ci
npm run build
npm run preview
```

Use `npx astro dev --background` for development and `npx astro dev stop` when finished. Cloudflare Pages builds the main branch with `npm run build` and serves `dist`. Keep dist and node_modules out of version control.

## Maintain the site

- Update profile links, bookingUrl, project copy and slide lists in `src/pages/index.astro`. Leave bookingUrl empty to show email only.
- The reusable `src/Gallery.astro` component keeps slide lists independent. The homepage script links each thumbnail to a native dialog with keyboard navigation and zoom. Keep the four slide IDs unique within each project and across the page.
- Use `src/style.css` for responsive styles. Images and local fonts live in `public/media/` and `public/fonts/`. The résumé lives at `public/Santiago_Avila_CV.pdf`.
- The self-contained [Reality release](public/reality/) is served at `/reality/`. Update the HTML, Windows package, guide, captures, notices and checksum together. Keep editable development archives out of the public repository.
- The Forma build lives in `public/forma/index.html`. Keep the demo local. Check generation, editor, saves, variant counts and both export formats before publishing a revision.
- Before release, build and preview on desktop and phone sizes. Check keyboard focus, thumbnails, image zoom, the CV and public links. Test saving and continuing a game in the same browser. Verify a fresh download against the listed checksum.
- After deployment, open the live homepage in a private window and repeat the critical checks. If the domain changes, update the website constant, the CV and both README files.
