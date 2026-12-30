"""Minimal Gemini image generation helper (REST, no SDK).
Usage: python gen_image.py --prompt-file p.txt --out out.png [--model gemini-3-pro-image] [--ref a.png --ref b.png] [--aspect 9:16|16:9|1:1|3:4|4:3]
"""
import os, sys, json, base64, argparse, urllib.request, urllib.error, time

def call_gemini(parts, model, api_key, timeout=300):
    url = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent?key={api_key}"
    body = {"contents": [{"role": "user", "parts": parts}],
            "generationConfig": {"responseModalities": ["TEXT", "IMAGE"]}}
    req = urllib.request.Request(url, data=json.dumps(body).encode("utf-8"),
                                 headers={"Content-Type": "application/json"})
    with urllib.request.urlopen(req, timeout=timeout) as r:
        return json.loads(r.read().decode("utf-8"))

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--prompt-file", required=True)
    ap.add_argument("--out", required=True)
    ap.add_argument("--model", default="gemini-3-pro-image")
    ap.add_argument("--aspect", default="")
    ap.add_argument("--ref", action="append", default=[])
    ap.add_argument("--ref-mime", default="image/png")
    a = ap.parse_args()
    api_key = os.environ.get("GEMINI_API_KEY")
    if not api_key:
        print("NO_KEY"); sys.exit(2)
    prompt = open(a.prompt_file, encoding="utf-8").read()
    parts = []
    for r in a.ref:
        with open(r, "rb") as f:
            b = f.read()
        mime = "image/png" if r.lower().endswith(".png") else "image/jpeg"
        parts.append({"inlineData": {"mimeType": mime, "data": base64.b64encode(b).decode()}})
    parts.append({"text": prompt})
    t0 = time.time()
    try:
        d = call_gemini(parts, a.model, api_key)
    except urllib.error.HTTPError as e:
        print("HTTP_ERROR", e.code, e.read().decode("utf-8", "ignore")[:800]); sys.exit(1)
    except Exception as e:
        print("ERR", repr(e)[:400]); sys.exit(1)
    cands = d.get("candidates", [])
    saved = False
    texts = []
    for c in cands:
        for p in c.get("content", {}).get("parts", []):
            if "inlineData" in p:
                data = base64.b64decode(p["inlineData"]["data"])
                os.makedirs(os.path.dirname(a.out) or ".", exist_ok=True)
                with open(a.out, "wb") as f:
                    f.write(data)
                print("SAVED", a.out, len(data), "bytes", "mime", p["inlineData"].get("mimeType"), "in", round(time.time() - t0, 1), "s")
                saved = True
            elif "text" in p:
                texts.append(p["text"])
    if texts:
        print("TEXT:", (" | ".join(texts))[:600].encode("ascii", "replace").decode())
    if not saved:
        print("NO_IMAGE", json.dumps(d)[:600].encode("ascii", "replace").decode()); sys.exit(1)

if __name__ == "__main__":
    main()
