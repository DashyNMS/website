# Developer guide

Technical notes for the DashyNMS website. For what the site is, see the [README](../README.md).

Plain HTML and CSS with no build step, published by GitHub Pages. All pages share `assets/css/style.css`. The home page adds `assets/css/home.css` and `assets/js/home.js`. Support pages add `assets/js/site.js` for copy buttons, client set-up tabs and FAQ deep links.

## Structure

```
/                    home: Desktop, Mobile and MCP, with downloads
/desktop/            redirects to /#desktop
/desktop/privacy/    Desktop privacy policy
/desktop/releases/   Desktop release notes
/desktop/support/    Desktop support
/mobile/             redirects to /#mobile
/mobile/privacy/     Mobile privacy policy
/mobile/releases/    Mobile release notes
/mobile/support/     Mobile support
/mcp/                redirects to /#mcp
/mcp/privacy/        MCP privacy policy
/mcp/releases/       MCP release notes
/mcp/support/        MCP support and set-up guide
/404.html            not-found page
```

The apps link to some of these pages, so don't move them. `/desktop/`, `/mobile/` and `/mcp/` are redirects, and must stay:

- `/mobile/`, `/mobile/privacy/` and `/mobile/support/` are built into the mobile app (Settings → About).
- `/desktop/` and `/desktop/privacy/` are linked from the desktop app's README and PRIVACY.md.
- `/mcp/` and `/mcp/support/` are linked from the MCP server’s README.
- `#vulnerability-checks` on each privacy page is linked from the home page and the support pages.
- `/` is the publisher link in the desktop installer.
- `/assets/img/favicon.svg` is the logo in both apps' READMEs.

## Home page

`assets/js/home.js` sends section links from earlier versions of the site (`#features`, `#get` and others) to the matching section. The home page must never send visitors to `/desktop/`, `/mobile/` or `/mcp/`, as those redirect back to it.

The alert story draws its chart as you scroll. An inline script in the page's `<head>` adds two classes to `<html>` before the first paint: `js`, and `live` when the visitor hasn't asked for reduced motion. Without `live`, the section is a normal height and the finished chart is shown. Without `js`, the steps are listed with no chart, and every Desktop topic is open.

On narrow screens, the Desktop screenshot stays under the header while the list scrolls.

It also picks the download for the visitor's computer from the latest Desktop release, matching each file by the `data-file` ending on its link. If a release renames its files, update those. Without JavaScript or GitHub, the links lead to the latest release on GitHub.

`assets/img/social.png` (1200 × 630) is the preview image for links to every page. Social sites need a PNG or JPEG, not SVG or WebP.

## Release notes

`assets/js/releases.js` fetches release notes live from GitHub Releases: the latest release, plus the latest nightly when it's newer. Publish a release on GitHub and the site picks it up, with no change here. Drafts and edge builds (one per commit) are never shown. A prerelease from before November 2026 (`-preview.N`) is still called a preview.

## Screenshots

- **Desktop:** `assets/img/desktop/`, from the desktop repo's `docs/screenshots/`, in two widths. `device-graphs.webp` is its `device-graphs-events.png`.
- **Mobile:** `assets/img/mobile/`, 780 pixels wide, from the mobile repo's `docs/assets/screenshots/iphone-18-pro/`. `intelligence.webp` and `vulnerabilities.webp` are 603 pixels wide, from its `docs/guide/images/`. Leave out any with the Demo badge on the Dashboard, or remove the badge.

Screenshots are WebP. To add one:

```
cwebp -q 84 -sharp_yuv -m 6 screen.png -o screen.webp
cwebp -q 84 -sharp_yuv -m 6 -resize 1120 0 screen.png -o screen-1120.webp   # Desktop only
```

## Local preview

Serve the folder, since pages use root-relative paths:

```
python3 -m http.server 8000
```

## Publishing

GitHub Pages publishes the root of `main` at `https://dashynms.net` after a
PR merges. Keep `CNAME` and `.nojekyll` in the root. The `github-pages` environment
allows deployments from `main`. Site files are served directly from the branch,
so keep credentials and local artefacts out of the repository.

## Commits, pull requests and issues

Open an issue before a PR. Use `type(scope): lower-case result` for PR, issue and
commit titles. Scopes include `site`, `releases`, `docs`, `licences`, `ci` and
`deps`. Use `Closes #NN` for completed work or `Refs #NN` for partial work.
Squash-merge into `main` after the required checks pass.

Run the checks in [Repository standards](REPOSITORY-STANDARDS.md). If browser
JavaScript changes, run `node --check` on each file in `assets/js/` and check the affected
pages in a browser. The site uses no package installation or build step.
