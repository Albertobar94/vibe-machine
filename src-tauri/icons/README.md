# Application Icons

This folder should contain the application icons for different platforms.

## Required Icons

- `32x32.png` - Small icon
- `128x128.png` - Medium icon
- `128x128@2x.png` - Retina medium icon
- `icon.icns` - macOS icon
- `icon.ico` - Windows icon

## Generating Icons

You can generate these icons from a single source image using tools like:

- **iconutil** (macOS built-in)
- **ImageMagick**
- **Online generators** like https://www.favicon-generator.org/

### Example Commands

From a 1024x1024 source PNG:

```bash
# Generate PNG icons
convert source.png -resize 32x32 32x32.png
convert source.png -resize 128x128 128x128.png
convert source.png -resize 256x256 128x128@2x.png

# Generate .ico (Windows)
convert source.png -define icon:auto-resize=256,128,96,64,48,32,16 icon.ico

# Generate .icns (macOS)
# First create iconset folder
mkdir icon.iconset
sips -z 16 16     source.png --out icon.iconset/icon_16x16.png
sips -z 32 32     source.png --out icon.iconset/icon_16x16@2x.png
sips -z 32 32     source.png --out icon.iconset/icon_32x32.png
sips -z 64 64     source.png --out icon.iconset/icon_32x32@2x.png
sips -z 128 128   source.png --out icon.iconset/icon_128x128.png
sips -z 256 256   source.png --out icon.iconset/icon_128x128@2x.png
sips -z 256 256   source.png --out icon.iconset/icon_256x256.png
sips -z 512 512   source.png --out icon.iconset/icon_256x256@2x.png
sips -z 512 512   source.png --out icon.iconset/icon_512x512.png
sips -z 1024 1024 source.png --out icon.iconset/icon_512x512@2x.png
iconutil -c icns icon.iconset
rm -rf icon.iconset
```

## Icon Design Tips

For best results, your source icon should:

- Be at least 1024x1024 pixels
- Use a transparent background (PNG)
- Have a simple, recognizable design
- Work at small sizes (16x16)
- Follow platform design guidelines

## Suggested Icon

For Vibe Machine, consider an icon featuring:

- Music waveform
- Vinyl record
- Headphones
- Musical note
- Abstract audio visualization

With colors matching the app theme:

- Purple (#A855F7)
- Pink (#EC4899)
- Dark background

## Temporary Icons

Until you create custom icons, Tauri will use default icons. The app will still work fine, but custom icons make it look more professional.
