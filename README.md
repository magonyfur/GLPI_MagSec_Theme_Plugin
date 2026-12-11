# MagSec Galaxy Theme for GLPI

A GLPI plugin that gives the whole site a galaxy and furry themed look:

- **Deep-space background** with nebula glows and an animated, twinkling starfield.
- **Starlight glass panels**: content stays on bright, readable panels, so forms and lists are as easy to use as before.
- **Galaxy side menu and top bar**, with violet-to-magenta highlights and a glowing active item.
- **Furry touches**: paw-print breadcrumb separators, fox ears on your avatar, paw prints that drift through space and pop out where you click, and an optional paw cursor.
- **Nova the space fox**, a mascot who peeks in from the right edge and shares GLPI tips (like `Ctrl+Alt+G` to jump to any menu entry). Each user can hide her.
- **Themed login page** with the MagSec logo, a glass login card, shooting stars and a greeting from Nova.
- **Works with dark palettes**: if a user picks a dark GLPI palette, panels switch to deep-space glass automatically.
- The logo, favicon, mascot and paw art are original SVGs included in the plugin.

| Login | Dashboard |
|---|---|
| ![Login page](docs/login.jpg) | ![Dashboard](docs/dashboard.jpg) |
| **Tickets, with Nova** | **With a dark GLPI palette** |
| ![Ticket list with Nova's tip](docs/tickets.jpg) | ![Computer form, dark palette](docs/dark-palette.jpg) |

## Requirements

- GLPI 10.0.x or 11.0.x
- No extra PHP extensions, no database tables. Settings are stored in GLPI's own configuration table.

## Installation

1. Copy this repository into GLPI's `plugins` folder **as a folder named `magsec`** (GLPI requires the folder name to match the plugin's key):

   ```bash
   cd /path/to/glpi/plugins
   git clone https://github.com/magonyfur/GLPI_MagSec_Theme_Plugin.git magsec
   ```

2. In GLPI, open **Setup > Plugins**, then **install** and **enable** "MagSec Galaxy Theme".

   Or from the command line:

   ```bash
   php bin/console plugin:install magsec --username=<an admin login>
   ```

   ```bash
   php bin/console plugin:activate magsec
   ```

3. Reload the page.

From a release instead: the `.tar.bz2` unpacks to a `magsec` folder, so unpack it inside `plugins`. The `.zip` has the files at its root, so first create `plugins/magsec` and unpack it in there.

## Settings

Open **Setup > Plugins** and click the plugin's name (or its settings icon). You need the right to update the general configuration.

| Setting | Default | What it does |
|---|---|---|
| Galaxy theme | on | Turns the whole theme on or off. |
| Theme the login page | on | Galaxy look and Nova on the pages shown before login. |
| Twinkling starfield | on | Animated stars behind every page. |
| Shooting stars | on | A comet now and then. |
| Floating paw prints | on | Faint paws drifting through space. |
| Paw burst on click | on | Little paws pop out where you click. |
| Nova the space fox | on | The mascot. |
| Paw cursor | off | Replaces the mouse pointer with a paw. Text fields keep the text cursor. |
| Star density | 100 | Stars on a 1920×1080 screen (20 to 250). |
| Panel opacity | 92 % | How solid content panels are (60 to 100). Higher is easier to read. |

The settings apply to everyone. On top of them:

- Each user can switch the effects off, or hide or bring back Nova, for their own browser with the **✦ button** in the top bar, next to their name.
- Anyone whose system asks for reduced motion gets no animation.
- Printed pages have a plain white background and no effects.

## Releasing a version (Windows)

`tools/release.ps1` builds the archives, tags the version and creates the GitHub release. It needs [Git for Windows](https://git-scm.com/download/win), and for publishing the [GitHub CLI](https://cli.github.com) logged in with `gh auth login`.

1. Set the version in `setup.php` (`PLUGIN_MAGSEC_VERSION`).
2. Add a `<version>` entry to `plugin.xml` for each GLPI line it supports, with the download URL `https://github.com/magonyfur/GLPI_MagSec_Theme_Plugin/releases/download/<version>/glpi-magsec-<version>.tar.bz2`.
3. Commit and push to `main`.
4. From the repository folder, run:

   ```bat
   tools\release.cmd -Version 1.0.0
   ```

The script checks that `setup.php` and `plugin.xml` agree on the version, that everything is committed and pushed, and that the tag doesn't exist yet. It then:

- builds `dist\glpi-magsec-<version>.tar.bz2`, holding one `magsec` folder as GLPI's marketplace requires, and `dist\glpi-magsec-<version>.zip`, with the files at its root;
- creates and pushes the tag `<version>`;
- creates the GitHub release with both archives attached.

Options: `-BuildOnly` only builds the archives, `-Draft` makes a draft release, and `-Notes "..."` sets the release notes (otherwise GitHub writes them from the commits). `tools\release.cmd` runs the script without changing PowerShell's execution policy; you can also run `.\tools\release.ps1` directly.

The `docs`, `tools` and `plugin.xml` files are left out of the archives (see `.gitattributes`).

## GLPI marketplace

`plugin.xml` describes the plugin for the [GLPI plugin directory](https://plugins.glpi-project.org), which feeds the marketplace inside GLPI. To publish:

1. Release a version as above, so the `.tar.bz2` named in `plugin.xml` exists.
2. Submit the XML's raw URL on the plugin directory:
   `https://raw.githubusercontent.com/magonyfur/GLPI_MagSec_Theme_Plugin/main/plugin.xml`

The directory reads that file again from time to time, so later versions only need a new `<version>` entry and a release.

## How it works

- `setup.php` registers the stylesheet and script with GLPI's `add_css` and `add_javascript` hooks, plus their anonymous-page versions for the login page. The settings reach the script through a `<meta name="magsec-config">` tag.
- `public/css/magsec.css` holds the whole look. It only overrides styles and changes no GLPI file, so disabling the plugin brings back GLPI's own look.
- `public/js/magsec.js` adds the starfield, comets, paws, Nova and the ✦ switch. It is decoration only: if it fails, the stylesheet still gives the galaxy look.
- Static files live in `public/`, as GLPI 11 requires. On GLPI 10 the plugin adds `public/` to the paths itself.
- Uninstalling the plugin removes its settings.

## Files

```
setup.php                 hooks, version, requirements
hook.php                  install / uninstall
src/Settings.php          settings: defaults, validation, storage
front/config.form.php     settings page
public/css/magsec.css     the theme
public/css/magsec-cursor.css   optional paw cursor
public/js/magsec.js       effects, Nova, per-user switch
public/pics/              logo, favicon, paw and cursor art (SVG)
docs/                     screenshots and marketplace logo
plugin.xml                marketplace description
tools/release.ps1         Windows release script (tools/release.cmd runs it)
```
