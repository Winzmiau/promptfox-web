# The website of PromptLux

This repository holds the public website of PromptLux, the prompt keyboard app for iPhone: <https://promptlux.app/>.
GitHub Pages serves the files as they lie here.

## Do not edit the pages by hand

This is a static site. Its pages, its style sheet and its site map are generated from templates and content files that are kept elsewhere. A change made here by hand is lost with the next publish. Change the source, build the site again, check it, then lay the new files over the old ones. Old files that no page uses any more stay, because their addresses are public.

## The pages

| File | What it is |
|---|---|
| `index.html` | the main page |
| `christmas/`, `christmas/de/` | the Christmas deck, in English and in German |
| `support.html` | support, questions and answers, legal notice (`#impressum`); the App Store links to it |
| `privacy.html` | the privacy policy, in English and in German; the App Store links to it |
| `troubleshooting.html` | frequent problems and their fixes |
| `get/`, `xmas/` | two short addresses that pass a visitor on: to the App Store, and to the Christmas page |
| `go/us/` | an advertising page; no other page links to it, and it is not in the site map |
| `404.html` | the page for an address that does not exist |
| `assets/` | the style sheet, pictures, pixel art and films |

## Rules

1. Every statement about the app is true of the version on sale in the App Store.
2. The names `index.html`, `support.html` and `privacy.html` never change. The app and the App Store point to them.
3. Everything in this repository is public. No drafts, no secrets, no internal notes.
4. The advertising page `go/us/` and its script `assets/pl-consent.js` stay as they are. A change to what the script asks, sends or stores also needs a change of the privacy policy in the same publish.
5. No other page runs a script, and no page but `go/us/` loads anything from another host. Tapping, switches and motion are made with CSS. Films start only when a visitor starts them.
6. The words of the support, troubleshooting and privacy pages change only on purpose, never as a side effect of a new design.
7. The files `CNAME` and `.nojekyll` stay.

## The season

The site is built in one of two states. With the season on, `<html>` carries `data-season="christmas"`, and the main page shows the Christmas deck, snow and lights. With the season off, all of that is left out and the pages are complete without it. The Christmas pages stay in both states.

The season is turned off after 6 January 2027: publish the build with the season off.
