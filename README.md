# The Patchin site

The one-page site for [Patchin](https://github.com/tochukwu19/patchin), a command-line tool that opens a real website with your own JavaScript and CSS in it, reloading when you save.

It's plain HTML, CSS and JavaScript, with no build step and nothing to install. It's at https://patchin.tochukwu.dev.

- `site/` is the whole site, and the only folder that gets uploaded.
- `extras/make.sh` redraws the share image and the icon from the page itself. It needs Python and Google Chrome, and it's written for a Mac.

## See it locally

```sh
python3 -m http.server 4400 --directory site
```

Then open http://localhost:4400.

## How it works

The white page is the site's, set in Old Standard. A black patch is your code, set in Mona Sans. Black is used for nothing else.

- **The HTML is already the finished page.** A small script holds each patch back until you've had time to read what it covers. Without JavaScript, everything is simply in place.
- **The opening is real CSS.** The line you see being saved, `.site { rotate: 9deg }`, is put in the page's own stylesheet.
- **A patch's word fills its patch.** The script squeezes it on Mona Sans's width axis until it fits, and makes it smaller only when that isn't enough.

If you've asked your device for less motion, nothing moves: the patches just appear.

## Why it's all one file

The styles and the script are inside `site/index.html`. When they were files of their own, one visitor got a new page with the stylesheet of the version before it, because a host can keep serving the old file for a while after an upload.

## Licence

MIT, the same as Patchin.
