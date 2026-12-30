from pathlib import Path
import cairosvg
from PIL import Image

root = Path(__file__).resolve().parents[1]
svg = root.parent / "public" / "tk777-icon.svg"
if not svg.exists():
    raise SystemExit(f"Website logo not found: {svg}")

res = root / "app" / "src" / "main" / "res"
sizes = {"mipmap-mdpi":48,"mipmap-hdpi":72,"mipmap-xhdpi":96,"mipmap-xxhdpi":144,"mipmap-xxxhdpi":192}
for folder, size in sizes.items():
    out = res / folder / "ic_launcher.png"
    out.parent.mkdir(parents=True, exist_ok=True)
    cairosvg.svg2png(url=str(svg), write_to=str(out), output_width=size, output_height=size)

# Preserve the exact site artwork but keep it within the Android adaptive-icon safe zone.
art = cairosvg.svg2png(url=str(svg), output_width=360, output_height=360)
import io
logo = Image.open(io.BytesIO(art)).convert("RGBA")
canvas = Image.new("RGBA", (432,432), (0,0,0,0))
canvas.alpha_composite(logo, ((432-360)//2, (432-360)//2))
out = res / "drawable-nodpi" / "tk777_launcher_foreground.png"
out.parent.mkdir(parents=True, exist_ok=True)
canvas.save(out)
