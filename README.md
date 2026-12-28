# The Patchin site

The one-page site for [Patchin](https://github.com/tochukwu19/patchin), a command-line tool that opens a real website with your own JavaScript and CSS in it, reloading when you save.

It's plain HTML, CSS and JavaScript, with no build step and nothing to install.

- `site/` is the whole site, and the only folder that gets uploaded.
- `extras/make.sh` redraws the share image and the icon from the page's own code. It needs Python and Google Chrome, and it's written for a Mac.

## See it locally

```sh
python3 -m http.server 4400 --directory site
```

Then open http://localhost:4400.

## How the drawing works

The site's threads are grey and yours are blue, everywhere on the page.

- **The meshes** are drawn on a canvas. Two copies of the same mesh sit on top of each other, and turning one slightly makes the pattern you see. When they line up, your threads weave into the site's.
- **The word** is drawn once in the real font, then read back as a grid that says where to weave.
- **The steps** are SVG lines, sewn as you scroll to them.

If you've asked your device for less motion, everything is already in its finished place.

## Licence

MIT, the same as Patchin.
