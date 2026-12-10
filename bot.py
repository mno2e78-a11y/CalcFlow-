import os
import json
import urllib.request

github_api = "https://" + "https://github.com:>5000+topic:desktop-app&sort=updated&per_page=3"
groq_api = "https://" + "https://groq.com"

req = urllib.request.Request(github_api, headers={"User-Agent": "CalcFlow-Bot"})
repos = json.loads(urllib.request.urlopen(req).read().decode())["items"]

with open("apps.json", "r", encoding="utf-8") as f:
    apps = json.load(f)

existing_urls = {a["url"] for a in apps}

for r in repos:
    url = r["html_url"]
    if url in existing_urls:
        continue
    name = r["name"]
    desc = r.get("description") or "Free open-source desktop application"
    prompt = (
        "Summarize this free open-source software in 4 languages as pure JSON "
        "with keys: name, category, platform, desc_en, desc_ar, desc_fr, desc_es. "
        f"Software: {name} - {desc}"
    )
    payload = json.dumps({
        "model": "llama-3.3-70b-versatile",
        "messages": [{"role": "user", "content": prompt}],
        "response_format": {"type": "json_object"}
    }).encode("utf-8")

    g_req = urllib.request.Request(
        groq_api,
        data=payload,
        headers={
            "Authorization": f"Bearer {os.environ['GROQ_API_KEY']}",
            "Content-Type": "application/json",
            "User-Agent": "CalcFlow-Bot"
        }
    )
    res = json.loads(urllib.request.urlopen(g_req).read().decode())
    item = json.loads(res["choices"][0]["message"]["content"])
    item["url"] = url
    apps.insert(0, item)

with open("apps.json", "w", encoding="utf-8") as f:
    json.dump(apps[:50], f, ensure_ascii=False, indent=2)
