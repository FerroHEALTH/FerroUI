<!-- SPDX-FileCopyrightText: Cadasto B.V. -->
<!-- SPDX-License-Identifier: BUSL-1.1 -->

# @ferrohealth/site

The public sites of the FerroHEALTH family are built with this package: the
colours of each brand, one style sheet, the typeface, the parts of a page and
of a drawing, the build command, a check, and the theme of the books. The
words, the drawings and the addresses of a site stay in its own repository.
A built page runs no script and loads nothing from another host.

It has no dependency. It is packed with every FerroUI release, under the same
version.

## Take it in

1. **Pin it.** In `website/package.json`:

   ```json
   {
     "private": true,
     "type": "module",
     "devDependencies": {
       "@ferrohealth/site": "https://github.com/FerroHEALTH/FerroUI/releases/download/vX.Y.Z/ferrohealth-site-X.Y.Z.tgz"
     }
   }
   ```

   Run `npm install --package-lock-only --ignore-scripts` there and commit the
   lock file, which holds the package's checksum. CI installs it with
   `npm ci --ignore-scripts`.

2. **Describe the site** in `website/site/`:

   | File | What it holds |
   |---|---|
   | `site.config.js` | the brand, the name, the address, the mark, the links of the bar and the footer (`Site` in `src/page.ts`) |
   | `pages/<name>.js` | one page: a function that returns its title, description and content from the parts (`src/parts.ts`). `index` stands at `/`, `404` at `/404.html`, any other at `/<name>/`; a page that has to stand elsewhere exports its `address` |
   | `public/` | files served as they are: `CNAME`, `robots.txt`, images, pages of another make |
   | `figures.json` | the badges and releases the pages show |
   | `addresses.txt` | every address that has to answer, one to a line, an anchor allowed |
   | `site.css` | only what one drawing of this site needs; never a copy of the package's rules |

   `example/` is a site with every part in it.

3. **Build it** where the landing page was copied:

   ```sh
   npm ci --prefix website --ignore-scripts
   site=website/node_modules/.bin/ferrohealth-site
   "$site" figures website/site          # reads every badge and release again
   "$site" build website/site _site
   "$site" book website/site <stage>/theme ../../assets/brand/<mark>.svg
   # build the book into _site/docs, then
   "$site" check website/site _site
   ```

   The book names the theme in `book.toml`:
   `additional-css = ["theme/site.css"]`.

4. **Before the switch,** list what the live site serves (the artifact of the
   last Pages deployment holds it) and write it into `addresses.txt`: the
   pages, the anchors other sites link to, the schemas and indexes. `check`
   fails when one is gone.

5. **Delete** the old landing page, its styles, the book's copied theme and
   what only fed them, in the same change.

## Figures

A figure is never typed. A page reads it through its context:

- `figures.badge(address)`: what a product's CI wrote into its badge;
- `figures.release(name)`: the latest release of a repository, its day, and
  the day its code last moved;
- `record(path)`: a JSON record of the repository itself, read at build.

`figures.json` is committed, so a build without a network makes a true page
that is as old as the checkout. A badge or a release that is not in the file
fails the build.

## The check

`ferrohealth-site check` refuses a page with a script, an event handler or an
inline style, one that loads from another host or lacks the content security
policy, a link inside the site that nothing answers, an anchor that is gone,
and an address of `addresses.txt` that no longer answers.
