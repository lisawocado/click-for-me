# SPDX-License-Identifier: Apache-2.0
"""Makes two small questions with a drawn page, to try ask.py. Needs Pillow.   usage: example.py ASKED_DIR"""
import base64, io, json, pathlib, sys
from PIL import Image, ImageDraw

page = Image.new("RGB", (640, 400), "white"); d = ImageDraw.Draw(page)
for x, name, colour in ((60, "Open", "#2a6fdb"), (260, "Rename", "#2e8b57"), (460, "Delete", "#c0392b")):
    d.rectangle((x, 280, x + 130, 330), fill=colour); d.text((x + 40, 298), name, fill="white", font_size=16)
d.text((60, 60), "cat.jpg", fill="black", font_size=28)
f = io.BytesIO(); page.save(f, "PNG"); picture = {"type": "image_url", "image_url": {"url": "data:image/png;base64," + base64.b64encode(f.getvalue()).decode()}}

system = "You help a person with a page on a screen. Answer with the name of one button on the page, or with the word nothing."
out = pathlib.Path(sys.argv[1]); out.mkdir(parents=True, exist_ok=True)
for key, said in (("open", "Show me the picture of the cat, please."), ("nothing", "My cat deleted a whole letter yesterday, just by walking over the keyboard.")):
    q = {"messages": [{"role": "system", "content": system}, {"role": "user", "content": [picture, {"type": "text", "text": f"The person says: {said}"}]}], "max_tokens": 20}
    (out / f"{key}.json").write_text(json.dumps(q, ensure_ascii=False))
print("two questions in", out)
