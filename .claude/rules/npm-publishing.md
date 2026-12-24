<!-- SPDX-FileCopyrightText: Cadasto B.V. -->
<!-- SPDX-License-Identifier: BUSL-1.1 -->

# Published package discipline (npm)

`@ferrohealth/ui` is published on npm under the `@ferrohealth` scope so
every FerroHEALTH console can depend on it. The gallery is never published.
The package is BUSL-1.1. A published version is immutable, so version
hygiene is a hard rule. No specification governs this: our own design,
grounded in npm's documentation on trusted publishing and provenance.

## One version line

`version` in the root `package.json` is the package's version and the
release tag `vX.Y.Z`, so the tag, the package and the changelog section
agree. The release pull request bumps `package.json`, `package-lock.json`
(`npm install --package-lock-only`) and the changelog section together.

`@ferrohealth/site`, the package of the public sites, is not on npm. The
release packs `site/` under its own version and attaches the tarball, attested
with the rest; a site's repository pins that file by its address, and its lock
file holds the checksum (`site/README.md`). `site/package.json` says `0.0.0`,
because the version is set when it is packed.

## Pins

- **Every dependency is pinned exactly** in `package.json` (`"react":
  "19.x.y"`, never `^` or `~`), and `package-lock.json` is committed and
  decides what is installed. A version is checked against the npm registry
  (`npm view <name> version`) on the day it is added, never written from
  memory.
- **Installs never run scripts:** `npm ci --ignore-scripts`, in CI and on a
  developer machine. A package that needs an install script is named in
  `ci-cd.md` with its reason.
- **A console pins `@ferrohealth/ui` exactly** (`"@ferrohealth/ui":
  "0.8.0"`) and moves its pin after looking at its own screens. While the
  line is `0.x`, a release that breaks an export moves the minor version,
  and its changelog fragment names what a console changes.
- **React and React DOM are peer dependencies** of the package, so a
  console holds one copy of each; the console compiles the package's
  classes with its own Tailwind.

## Licences

Every package `package-lock.json` resolves, development tools included,
carries a licence this list admits: MIT, ISC, 0BSD, BSD-2-Clause,
BSD-3-Clause, Apache-2.0, BlueOak-1.0.0, MPL-2.0, CC-BY-4.0 (data only) and
the combinations of these the lockfile names. Two exceptions are recorded by
package. `@fontsource-variable/bricolage-grotesque`, the typeface of the public
sites, is `OFL-1.1`: `@ferrohealth/site` ships the font file unmodified with its
licence text (FerroHEALTH/FerroUI#1096). `elkjs`, the layout engine of the flow layer, is
`EPL-2.0 OR GPL-3.0-or-later`, and FerroUI takes it under EPL-2.0, unmodified,
as a separate module the package imports and does not bundle
(FerroHEALTH/FerroUI#778). `scripts/checks/licences.sh` holds the lockfile
to this list in the `guards` job, and a new licence or exception is added
here and in the script in one change.

## The gates

- `npm audit --audit-level=high` fails a pull request with a high or
  critical advisory in the tree the lockfile resolves.
- `npm pack --dry-run` runs on every pull request and lists the files the
  package would carry: `dist/`, the stylesheets, `README.md`, `LICENSE`,
  `NOTICE`, and nothing else (`files` in `package.json`).
- The release's SBOM is an SPDX document `syft` writes over
  `package-lock.json` before `npm ci`, so it lists the locked tree and not
  what `node_modules` happens to hold. It is attested and attached to the
  release with the tarball and the registry items (`registry.json` and one
  JSON file per block).

## The publish lane

The `npm` leg of `release.yml`, on a `v*` tag and behind the `npm`
environment's required reviewer, publishes the tarball the package lane
packed and attested (`release-package.yml`), after checking its sha256,
with `npm publish <tarball> --access public` and npm Trusted Publishing: the job holds `id-token: write`, npm exchanges the
GitHub OIDC token, and the provenance statement is made and published with
the package. Before it publishes, the leg asks the registry
(`scripts/release/npm-served.sh`): a version already served with the
tarball's integrity is not published again, so a re-run of the failed jobs
is safe, and one served with another integrity fails the leg. After it
publishes, it polls the registry every 20 seconds for at most 15 minutes,
because npm takes a few minutes to serve a new version. No npm token exists in the repository. The lane needs npm
11.5.1 or newer and Node 22.14.0 or newer, and restores no cache.

## Owner steps (done once)

1. Create the `ferrohealth` organisation on npmjs.com, which owns the
   `@ferrohealth` scope.
2. Publish a placeholder `@ferrohealth/ui` `0.0.0` once by hand
   (`npm publish --access public`), since a trusted publisher is set only
   on a package that exists (`npm trust`). Never publish a release version
   by hand: the lane publishes it, and npm refuses a version twice.
3. In the package's settings, add the trusted publisher: GitHub Actions,
   organisation `FerroHEALTH`, repository `FerroUI`, workflow filename
   `release.yml`, environment `npm`, allowed to publish. npm drops a
   configuration that sees no publish within 2 days, so add it shortly
   before the first tag, or delete and add it again.
4. Under Publishing access, choose "Require two-factor authentication and
   disallow bypass 2fa tokens".
5. Create the `npm` GitHub environment with the owner as required reviewer,
   admitting `v*` tags.

## Official documentation (durable citations)

- npm trusted publishing: <https://docs.npmjs.com/trusted-publishers>
- npm provenance: <https://docs.npmjs.com/generating-provenance-statements>
- `npm ci`: <https://docs.npmjs.com/cli/commands/npm-ci>
- `npm audit`: <https://docs.npmjs.com/cli/commands/npm-audit>
