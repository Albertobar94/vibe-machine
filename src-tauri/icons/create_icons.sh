#!/bin/bash
# Quick script to create placeholder icons for development

# Create a simple purple square icon using ImageMagick (if available)
# Or use Python PIL, or just download manually

echo "Creating placeholder icons..."

# Check if ImageMagick is available
if command -v convert &> /dev/null; then
    echo "Using ImageMagick..."
    convert -size 32x32 xc:'#A855F7' 32x32.png
    convert -size 128x128 xc:'#A855F7' 128x128.png
    convert -size 256x256 xc:'#A855F7' 128x128@2x.png
    convert -size 512x512 xc:'#A855F7' icon.png
    echo "✓ Icons created!"
elif command -v python3 &> /dev/null; then
    echo "Using Python..."
    python3 << 'EOF'
from PIL import Image

# Create simple purple placeholder icons
color = (168, 85, 247)  # Purple

for size, name in [(32, '32x32.png'), (128, '128x128.png'), (256, '128x128@2x.png'), (512, 'icon.png')]:
    img = Image.new('RGB', (size, size), color)
    img.save(name)
    print(f"Created {name}")
EOF
    echo "✓ Icons created!"
else
    echo "⚠️  Neither ImageMagick nor Python PIL found."
    echo "Creating minimal placeholder files..."
    # Create minimal PNG files (1x1 pixel)
    echo -e '\x89PNG\r\n\x1a\n\x00\x00\x00\rIHDR\x00\x00\x00\x01\x00\x00\x00\x01\x08\x02\x00\x00\x00\x90wS\xde\x00\x00\x00\x0cIDATx\x9cc\xa8\x55\xf7\x00\x00\x03\x00\x01\x00\x9f\x1e\x1f\x1e\x00\x00\x00\x00IEND\xaeB`\x82' > 32x32.png
    cp 32x32.png 128x128.png
    cp 32x32.png 128x128@2x.png
    cp 32x32.png icon.png
    echo "✓ Minimal placeholders created (1x1 pixel)"
fi

echo ""
echo "Note: These are temporary placeholders."
echo "Replace with proper icons later for production!"


