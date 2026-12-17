# lilvoxa.github.io

My portfolio and CV: **https://lilvoxa.github.io**

Static site, no build step: HTML, [HTMX](https://htmx.org) and [Tailwind CSS](https://tailwindcss.com), hosted on GitHub Pages. Brand colour `#880808`.

- `index.html`: portfolio (project details are loaded on demand with HTMX from `projects/`)
- `cv.html`: CV, with a print stylesheet so "Download PDF" gives a clean A4 page
- `assets/`: styles and interactions
- GitHub stats (public repositories and last push): read live in the browser; `data-known` on those two elements in `index.html` is the fallback shown when GitHub refuses the lookup, so refresh them (current UTC time, public repo count, and this repository's name) whenever the site is committed
- Language percentages: read in the browser from `languages.txt` in my profile repository (`LilVoxa/LilVoxa`, updated daily there); the values in `index.html` are the fallback

Tips: press <kbd>Ctrl</kbd>/<kbd>⌘</kbd> + <kbd>K</kbd> for the command palette. Type `rust` anywhere.
