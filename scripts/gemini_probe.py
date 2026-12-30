import os, json, urllib.request, urllib.error, base64, sys
key=os.environ.get("GEMINI_API_KEY")
def probe(model, parts, cfg=None):
    url=f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent?key={key}"
    body={"contents":[{"role":"user","parts":parts}]}
    if cfg: body["generationConfig"]=cfg
    req=urllib.request.Request(url,data=json.dumps(body).encode(),headers={"Content-Type":"application/json"})
    try:
        with urllib.request.urlopen(req,timeout=120) as r:
            d=json.loads(r.read().decode())
        kinds=[]
        for c in d.get("candidates",[]):
            for p in c.get("content",{}).get("parts",[]):
                kinds.append("inline:"+p["inlineData"]["mimeType"]+":"+str(len(p["inlineData"]["data"])) if "inlineData" in p else "text:"+str(len(p.get("text",""))))
        print(model,"OK",kinds[:4])
    except urllib.error.HTTPError as e:
        t=e.read().decode("utf-8","ignore")
        try:
            m=json.loads(t)["error"]["message"]
        except Exception:
            m=t[:200]
        print(model,"ERR",e.code,m[:220].encode("ascii","replace").decode())
    except Exception as e:
        print(model,"ERR",repr(e)[:200])
for m in sys.argv[1:]:
    if m.startswith("lyria"):
        probe(m,[{"text":"short epic Persian instrumental music with kamancheh and daf, 15 seconds"}])
    elif "tts" in m:
        probe(m,[{"text":"سلام"}],{"responseModalities":["AUDIO"],"speechConfig":{"voiceConfig":{"prebuiltVoiceConfig":{"voiceName":"Kore"}}}})
    else:
        probe(m,[{"text":"a red apple on white background"}],{"responseModalities":["TEXT","IMAGE"]})
