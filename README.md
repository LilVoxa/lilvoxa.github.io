# lilvoxa.github.io

My portfolio and CV: **https://lilvoxa.github.io**

Static site, no build step: HTML, [HTMX](https://htmx.org) and [Tailwind CSS](https://tailwindcss.com), hosted on GitHub Pages. Brand colour `#880808`.

- `index.html`: the landing, one screen: my name, one line and the pages, over a starfield (`assets/galaxy.js`, a plain-JavaScript port of the Galaxy component from React Bits; WebGL2, this page only, static under reduced motion)
- `work.html`: things I shipped (project details are loaded on demand with HTMX from `projects/`)
- `about.html`: about me, live numbers, tools and language bars
- `contact.html`: where to reach me
- `cv.html`: CV, with a print stylesheet so "Download PDF" gives a clean A4 page
- `404.html`: page not found
- `assets/`: styles and interactions
- Addresses have no `.html` (`/work`, `/about`, `/cv`, `/contact`): GitHub Pages serves `work.html` at `/work`, so links use the bare names, and an old `.html` or `/#section` address is tidied or sent to its page
- Between the pages the top bar swaps the content with HTMX; the landing and the pages are full page loads
- GitHub stats (public repositories and last push): read live in the browser; `data-known` on those two elements in `about.html` is the fallback shown when GitHub refuses the lookup, so refresh them (current UTC time and public repo count) whenever the site is committed
- Language percentages: read in the browser from `languages.txt` in my profile repository (`LilVoxa/LilVoxa`, updated daily there); the values in `about.html` are the fallback

Tips: press <kbd>Ctrl</kbd>/<kbd>⌘</kbd> + <kbd>K</kbd> for the command palette. Type `rust` anywhere.
