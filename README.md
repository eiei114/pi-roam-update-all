# Update All

A [Pi Roam](https://pi.dev/roam) plugin that updates your Pi extensions, Pi Roam plugins and agent CLIs (Claude Code,
Codex, fx, DSH, Antigravity) with one button. It sits in the icon row at the bottom of the sidebar, only while something
has an update. Pi and Pi Roam themselves are not included: they have their own updates.

<img src="https://raw.githubusercontent.com/eiei114/pi-roam-update-all/main/docs/button.png" width="500" alt="The button with an orange dot in Pi Roam's sidebar; its tooltip names four updates, such as Claude Code 2.1.352 → 2.1.358">

## Install

```sh
pi-roam plugin install npm:pi-roam-update-all
```

If that says `npm isn't available to this Pi`, as the Mac app's Pi Roam does (its Node comes without npm), install from
GitHub instead:

```sh
pi-roam plugin install git:github.com/eiei114/pi-roam-update-all
```

It needs Pi Roam 1.12.0 or a newer 1.x. It is used and tested on macOS.

This was `pi-roam-extension-updates` until 0.2.0. If you have that one, remove it first (`pi-roam plugin remove <source>`,
with the source you installed it from): only one of the two can draw the row.

## What it updates

- **The Pi CLI's extensions** in `~/.pi/agent`, from npm or git, with `pi update --extensions`. Pinned, local and
  per-project ones are left alone, and so is Pi itself.
- **Pi Roam's own plugins** from npm or git, as the Plugins page's Update all does.
- **Agent CLIs** on the PATH of Pi Roam's server:

| CLI | Newest version from | Updated with |
| --- | --- | --- |
| Claude Code | its release server, by `autoUpdatesChannel` in `~/.claude/settings.json` | `claude update` |
| Codex (Homebrew's cask only) | formulae.brew.sh | `brew upgrade --cask codex` |
| fx | releases.fx.sh | `fx upgrade` |
| DSH (in a `dsh-<version>` folder only) | npm's `latest` | npm, into a new folder ([below](#dsh)) |
| Antigravity | its installer's manifest | `agy update` |

Pi and Pi Roam tell you about their own new versions, so they are not here.

## The button

- Over it, a tooltip names what is outdated.
- **A press installs every update at once, without asking.** That runs newly downloaded code on the Pi's machine. Only
  the Pi's owner sees the button or can start an update.
- What fails is told on the button and stops nothing else; press again to retry.
- What is running now takes its update at its next start.
- Extensions and CLIs are checked every 30 minutes while a page is open. Pi Roam checks its plugins on its own schedule.

The checks only ask the servers in the table and the extensions' own registries and git remotes for versions.

## DSH

DSH has no updater of its own. This plugin updates it only where each version has a folder, such as
`~/.local/share/dsh-0.4.0`, that the `dsh` on PATH links into. The new version is installed beside the old one and tried;
then `dsh` on PATH, and a `dsh` link beside the folders, are pointed at it. Old folders (about 740 MB each) stay, to go
back to; delete them by hand.

## It replaces the sidebar's foot

Pi Roam has no place for one more icon there, so this plugin draws the whole row again: the built-in one, plus the button.

- Another plugin that replaces the row (`RailFootView`) can't be used together with this one.
- A change to the row in a newer Pi Roam doesn't show until this plugin takes it over.
- `pi-roam plugin off eiei114.updateall` brings the built-in row back.

## Develop

```sh
npm install --ignore-scripts
npm run format
npm run check
npm test
npm run test:page
```

`npm run test:page` runs the row in a page of a real browser, over a stand-in `pi`: it updates nothing of yours. It needs
Chrome or Chromium (`CHROMIUM_BIN` names one it doesn't find by itself).

After a Pi Roam release, compare `foot.tsx` with its `plugins/coding/rail-foot-view.tsx`.

To release, raise the version in `package.json` (and its lockfile) and `plugin.json`, and add its section to
`CHANGELOG.md`. Once that is on `main`, run the workflow **Manual Release**: it makes the GitHub release and publishes to
npm by Trusted Publishing.

## License

[MIT](LICENSE). The row is adapted from Pi Roam, © Earendil Inc., MIT.
