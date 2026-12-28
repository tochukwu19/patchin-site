# The Patchin site

The one-page site for [Patchin](https://github.com/tochukwu19/patchin), a command-line tool that opens a real website with your own JavaScript and CSS in it, reloading when you save.

It's plain HTML, CSS and JavaScript, with no build step and nothing to install. It's at https://patchin.tochukwu.dev.

- `site/` is the whole site, and the only folder that gets uploaded.
- `site/tweak.mp4` is the clip that plays when the link is shared in an app that plays video, such as Messages or Discord. Everywhere else shows `site/orbits.png`.
- `extras/make.sh` redraws the share image and the icon from the page itself. It needs Python and Google Chrome, and it's written for a Mac.

## See it locally

```sh
python3 -m http.server 4400 --directory site
```

Then open http://localhost:4400.

## How it works

The page is one drawing. The grey orbits are the live site; the blue ones are your local code.

- **The line of CSS on the page is real.** The blue orbits follow whatever `.orbits { rotate }` computes to in your browser. Change the number on the page, or save that line in a file and open the page with Patchin: it's the same rule either way, and the saved file wins.
- **Scrolling moves the drawing directly.** Where you are on the page decides how it looks, so it runs both ways at any speed. First the grey orbits come round to the blue ones, then both flatten into the line that carries the three steps.
- **Only two things run on time:** the planets, which the Pause button stops, and the swing after you change the number.

If you've asked your device for less motion, the planets stand still and nothing swings by itself. Without JavaScript the words are all there, without the drawing.

## Why it's all one file

The styles and the script are inside `site/index.html`. When they were files of their own, one visitor got a new page with the stylesheet of the version before it, because a host can keep serving the old file for a while after an upload.

## Licence

MIT, the same as Patchin.
