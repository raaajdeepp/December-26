# December '26

[Open the photo editor](https://december-delta.vercel.app/)

A local photo editor with 19 presets. Holiday CCD is selected on first use. Open index.html directly in a modern browser. No installation, account, server, or external assets are required.

Black Grain gives you grainy monochrome with soft highlights. Shadow 1 adds muted amber tones and deep shadows. Shadow 2 brightens the midtones and brings out reds and golds.

I love taking photos and editing them, and my favourite part of cinematography is how light and colour can change the mood of a scene.

December started with me writing prompts for a single filter. Somewhere along the way, I ended up building a photo editor where you can start with a preset and tweak it until the photo feels like yours.

## Editing

- Open or drop one or more photos. The dropdown switches the active photo. All photos share one recipe.
- Choose a preview or Original. The intensity control blends the look with the source. Manual sliders are offsets and stay in place when you change presets. Type a value and press Enter, or scroll over a value or slider to adjust it. Double-click a slider to reset it. Reset all returns to Original.
- Compare using the draggable split. The date stamp is optional.
- Export PNG saves the active image. Export all builds a ZIP of full-size PNGs. The demo landscape is generated locally. No personal photos are included.

## Development

Use Node.js 22 or later. Run `node test.js` for the regression suite and `node build.js` to create dist/December.html as a single offline file. The source also works directly on static hosting. No package install required.

- engine.js contains the colour recipes, deterministic grain and highlight diffusion.
- studio.js manages previews, history, comparison and the file queue.
- export.js processes overlapping strips and writes PNGs and uncompressed ZIP archives.

## Deployment

The hosted build (`node build.js --hosted`) uses Vercel Web Analytics to count visitors and page views. Photos and edits stay on the device. The offline build (`node build.js`) and local source page contain no analytics script.

Vercel builds each push to `main` for [the live editor](https://december-delta.vercel.app/). The build runs `node test.js` before packaging the standalone editor as `dist/index.html`.

## Limits

The canvas pipeline uses browser-decoded sRGB pixels. PNG export preserves displayed pixel dimensions, not EXIF metadata, HDR or every colour profile. HEIC support depends on the browser. The preview uses up to 960 pixels on the long edge on touch screens up to 900 CSS pixels wide and up to 1200 elsewhere. Exports use the full image dimensions. Grain and fine detail can differ at export scale. Large photos still require a full-size canvas, and batch archives must fit available memory and ZIP32 limits.

These are independent visual interpretations of film and camera styles. No official film profiles are bundled.
