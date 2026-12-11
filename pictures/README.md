# Pictures for the project pages

One folder per project page, named after the page's file:

    pictures/robot/     → projects/robot.html
    pictures/mctr260/   → projects/mctr260.html
    pictures/thermal/   → projects/thermal.html

(A new project page gets a new folder of the same name.)

## Putting a picture in the text

Drop the file in the project's folder, then add a link with `class="pic"` where it belongs in a
paragraph. The `title` is the caption shown under the picture.

Just the icon, at that point in the sentence:

    I developed a software <a class="pic" href="../pictures/robot/slicer.png" title="the .TP slicer"></a> to build .TP code

Or attach it to some words (they get a dotted underline, the icon follows them):

    and made <a class="pic" href="../pictures/robot/first-walls.jpg" title="first test walls">my first walls</a>.

Clicking opens the picture over the page; click anywhere or press Esc to close, and the arrow keys
step through every picture on that page in order. If a page has no `title`, the linked words are
used as the caption.

## Things that will bite

- **Case matters online.** GitHub Pages treats `IMG_01.JPG` and `IMG_01.jpg` as different files,
  even though Windows doesn't. Match the link to the file name exactly. Lowercase everything to be safe.
- **No spaces in file names.** Use `first-walls.jpg`, not `first walls.jpg`.
- **No .HEIC.** iPhone photos must be converted to .jpg first; most browsers can't show HEIC.
- **Shrink big photos.** Phone photos are 4-12 MB. Resize to about 2000 px on the long side
  (JPG quality ~80) so they open quickly.
- Note: GitHub Pages also publishes this README as a page at /pictures/README.html. Harmless.
