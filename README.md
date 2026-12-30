# December '26

[Open the photo editor](https://december-delta.vercel.app/)

A local photo editor with 19 presets. Holiday CCD is selected on first use. Open index.html directly in a modern browser. No installation, account, server, or external assets are required.


I love taking photos and editing them, and my favourite part of cinematography is how light and colour can change the mood of a scene.

December started with me writing prompts for a single filter. Somewhere along the way, I ended up building a photo editor where you can start with a preset and tweak it until the photo feels like yours.

## Editing

- Open or drop one or more photos. The dropdown switches the active photo. All photos share one recipe.
- Choose a preview or Original. The intensity control blends the look with the source. Manual sliders are offsets and stay in place when you change presets. Type a value and press Enter, or scroll over a value or slider to adjust it. Double-click a slider to reset it. Reset all returns to Original.
- Compare using the draggable split. The date stamp is optional.
- The demo landscape is generated locally. No personal photos are included.

## Exporting photos

Single and batch exports both support **JPG at 95% quality** and **lossless PNG**. Both formats keep the original pixel dimensions.

- **Single photo** — Click **EXPORT** and choose **Save as JPG** or **Save as PNG** to download the active photo.
- **Batch** — Open multiple photos, click **Export all** and choose a format. December downloads one ZIP containing every edited photo in that format.

JPG usually produces smaller files and fills transparent areas with white. PNG preserves transparency and fine detail without compression loss.

## Development

Use Node.js 22 or later. Run `node test.js` for the regression suite and `node build.js` to create dist/December.html as a single offline file. The source also works directly on static hosting. No package install required.

- engine.js contains the colour recipes, deterministic grain and highlight diffusion.
- studio.js manages previews, history, comparison and the file queue.
- export.js processes overlapping strips and writes JPGs, PNGs and uncompressed ZIP archives.

## Deployment

The hosted build (`node build.js --hosted`) uses Vercel Web Analytics to count visitors and page views. Photos and edits stay on the device. The offline build (`node build.js`) and local source page contain no analytics script.

Vercel builds each push to `main` for [the live editor](https://december-delta.vercel.app/). The build runs `node test.js` before packaging the standalone editor as `dist/index.html`.

## Limits

The canvas pipeline uses browser-decoded sRGB pixels. JPG and PNG exports omit EXIF metadata and may lose HDR and colour profile information. HEIC support depends on the browser. The preview uses up to 960 pixels on the long edge on touch screens up to 900 CSS pixels wide and up to 1200 elsewhere. Exports use the full image dimensions. Grain and fine detail can differ at export scale. Large photos still require a full-size canvas, and batch archives must fit available memory and ZIP32 limits.

These are independent visual interpretations of film and camera styles. No official film profiles are bundled.
