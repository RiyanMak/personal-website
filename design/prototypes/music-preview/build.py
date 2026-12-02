# Builds the music preview: the server-rendered home page + its CSS from a running copy of the site, with the
# now-playing badge put in the top bar and the "On repeat" section put after the Off duty stop, before Contact.
#   python3 build.py http://localhost:4400 <out>/index.html
# Sample songs and drawn covers stand in for Last.fm data, which the preview cannot fetch.
import html, re, sys, urllib.parse, urllib.request

base, out = sys.argv[1], sys.argv[2]
get = lambda path: urllib.request.urlopen(base + path).read().decode()
page = get("/")
css = "".join(
    get(h) for h in dict.fromkeys(re.findall(r'href="(/_next/[^"]+\.css)"', page))
)
css = re.sub(
    r"@font-face\{[^}]*\}", "", css
)  # the site's font files are not in the preview; Google Fonts stands in
body = page[page.index("<body") : page.rindex("</body>")]
body = body[body.index(">") + 1 :]
body = re.sub(r"<script\b.*?</script>", "", body, flags=re.S)
body = re.sub(r"<!--.*?-->", "", body, flags=re.S)
body = body.replace("riyanmak123@gmail.com", "email hidden in this preview")
body = re.sub(r'<button[^>]*id="copy"[^>]*>.*?</button>', "", body)
# next/image URLs become the plain photo files, which are shipped beside the preview
body = re.sub(r'\s(?:srcSet|srcset|sizes)="[^"]*"', "", body)
body = re.sub(
    r'src="/_next/image\?url=%2F(photos%2F[^&"]+)[^"]*"',
    lambda m: f'src="{urllib.parse.unquote(m[1])}"',
    body,
)
body = re.sub(
    r'<img[^>]*src="/_next/image[^"]*"[^>]*>', "", body
)  # anything else from it is dropped
body = body.replace('src="/webring.svg"', 'src="webring.svg"')
body = re.sub(r'<img([^>]*?)src="/photos/', r'<img\1src="photos/', body)
for path in ("/resume.pdf", "/projects"):
    body = body.replace(
        f'href="{path}"',
        f'href="https://riyanmaknojia.com{path}" target="_blank" rel="noopener"',
    )

TRACKS = [
    ("Nights", "Frank Ocean", "Blonde", 278, "now"),
    ("Tum Hi Ho", "Arijit Singh", "Aashiqui 2", 18, "4 min ago"),
    ("Kill Bill", "SZA", "SOS", 330, "9 min ago"),
    ("Redbone", "Childish Gambino", "Awaken, My Love!", 26, "17 min ago"),
    ("Starboy", "The Weeknd", "Starboy", 354, "26 min ago"),
    ("Sativa", "Jhené Aiko", "Trip", 300, "41 min ago"),
    ("SICKO MODE", "Travis Scott", "ASTROWORLD", 200, "1 h ago"),
    ("Kesariya", "Arijit Singh", "Brahmastra", 12, "2 h ago"),
]
ARTISTS = [
    ("Frank Ocean", 142),
    ("Arijit Singh", 118),
    ("The Weeknd", 87),
    ("SZA", 64),
    ("Travis Scott", 41),
]
e = html.escape
eq = '<span class="eq" aria-hidden="true"><i></i><i></i><i></i></span>'


COVERS = iter(range(10_000))  # each cover needs its own gradient id; a hidden copy would break shared ones


def art(hue, cls):  # a drawn stand-in for the album cover
    uid = next(COVERS)
    rings = "".join(
        f'<circle cx="50" cy="50" r="{r}" fill="none" stroke="rgba(255,255,255,.35)"/>'
        for r in (38, 28, 18)
    )
    return (
        f'<svg class="{cls}" viewBox="0 0 100 100" aria-hidden="true"><defs><linearGradient id="c{uid}" x1="0" y1="0" x2="1" y2="1">'
        f'<stop offset="0" stop-color="hsl({hue} 70% 55%)"/><stop offset="1" stop-color="hsl({(hue + 50) % 360} 60% 22%)"/></linearGradient></defs>'
        f'<rect width="100" height="100" rx="6" fill="url(#c{uid})"/>{rings}<circle cx="50" cy="50" r="4" fill="rgba(255,255,255,.7)"/></svg>'
    )


def row(t, cls="m-row"):
    name, artist, _, hue, ago = t
    when = eq if ago == "now" else e(ago)
    return f'<li class="{cls}">{art(hue, "m-art")}<span class="m-what"><b>{e(name)}</b><span>{e(artist)}</span></span><span class="m-when">{when}</span></li>'


now = TRACKS[0]
badge = (
    f'<div class="m-badge"><button type="button" aria-expanded="false" aria-controls="m-pop">{eq}'
    f'<span class="m-badge-text">{e(now[0])} · {e(now[1])}</span></button>'
    f'<div class="m-pop" id="m-pop" hidden><p class="label">Recently played</p><ol>{"".join(row(t) for t in TRACKS[:5])}</ol>'
    f'<a class="go" href="#music">See more</a></div></div>'
)
top = ARTISTS[0][1]
section = (
    '<section class="music" id="music" aria-labelledby="music-h">'
    '<div class="m-head"><h2 id="music-h" tabindex="-1">On repeat</h2>'
    '<p class="lede">What I have been playing on Apple Music, live.</p></div>'
    '<div class="m-grid">'
    f'<figure class="m-now">{art(now[3], "m-cover")}<figcaption><p class="label m-live">{eq} Playing now</p>'
    f'<p class="m-title">{e(now[0])}</p><p class="m-by">{e(now[1])} · {e(now[2])}</p></figcaption></figure>'
    f'<div><p class="label">Recently played</p><ol class="m-list">{"".join(row(t) for t in TRACKS[1:])}</ol></div>'
    '<div class="m-top"><p class="label">Most played this month</p>'
    + "".join(
        f'<div class="m-artist"><span>{e(n)}</span><span class="m-bar"><i style="width:{c / top * 100:.0f}%"></i></span><em>{c} plays</em></div>'
        for n, c in ARTISTS
    )
    + '</div></div><p class="m-src">Via Last.fm · updates every minute</p></section>'
)

# the badge goes between the name and the links; the section goes right before Contact
assert '<nav aria-label="Sections">' in body and '<section class="contact"' in body
body = body.replace(
    '<nav aria-label="Sections">', badge + '<nav aria-label="Sections">', 1
)
body = body.replace('<section class="contact"', section + '<section class="contact"', 1)

MUSIC_CSS = """
.m-badge{position:relative}
.m-badge>button{display:flex;align-items:center;gap:9px;max-width:min(300px,34vw);padding:7px 13px 7px 10px;font:500 12px/1 var(--sans);color:inherit;background:color-mix(in srgb,var(--accent) 14%,transparent);border:1px solid color-mix(in srgb,var(--accent) 55%,transparent);border-radius:999px;cursor:pointer}
.m-badge-text{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.m-pop{position:absolute;right:0;top:calc(100% + 10px);width:min(340px,88vw);padding:14px;background:var(--deep);color:var(--line);border:1px solid rgba(236,234,226,.16);border-radius:14px;box-shadow:0 18px 40px rgba(0,0,0,.4)}
.m-pop ol,.m-list{margin:8px 0 0;padding:0;list-style:none}
.m-pop .go{margin-top:8px}
.eq{display:inline-flex;gap:2px;align-items:flex-end;height:12px;flex:none}
.eq i{width:3px;background:var(--accent);border-radius:1px;animation:m-eq .9s ease-in-out infinite alternate}
.eq i:nth-child(2){animation-delay:-.3s}.eq i:nth-child(3){animation-delay:-.6s}
@keyframes m-eq{from{height:3px}to{height:12px}}
.m-row{display:grid;grid-template-columns:44px minmax(0,1fr) auto;gap:14px;align-items:center;padding:9px 0;border-bottom:1px solid rgba(236,234,226,.1)}
.m-art{width:44px;height:44px;display:block}
.m-what{min-width:0}.m-what b,.m-what span{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.m-what b{font:500 16px/1.25 var(--sans)}.m-what span{color:var(--dim);font-size:14px}
.m-when{color:var(--dim);font-size:13px;white-space:nowrap}
.music{position:relative;z-index:2;background:var(--bg);padding:clamp(84px,14vh,160px) var(--gr) clamp(60px,10vh,120px) var(--gl)}
.music h2{margin:0;font:500 clamp(42px,min(7.4vw,15vh),132px)/.9 var(--sans);font-stretch:118%;letter-spacing:-.035em;text-transform:uppercase}
.m-head{margin-bottom:clamp(28px,5vh,56px)}
.m-grid{display:grid;gap:clamp(24px,3vw,48px);grid-template-columns:minmax(0,1fr)}
@media(min-width:900px){.m-grid{grid-template-columns:minmax(0,4fr) minmax(0,5fr) minmax(0,4fr)}}
.m-now{margin:0}.m-cover{width:100%;max-width:340px;aspect-ratio:1;display:block;border-radius:14px}
.m-live{display:flex;gap:10px;align-items:center;margin:16px 0 0;color:var(--accent)}
.m-title{margin:8px 0 0;font:600 clamp(24px,2.4vw,34px)/1.1 var(--sans);font-stretch:105%;letter-spacing:-.02em}
.m-by{margin:4px 0 0;color:var(--dim);font-size:17px}
.m-artist{display:grid;grid-template-columns:minmax(0,9em) minmax(0,1fr) auto;gap:12px;align-items:center;margin:12px 0;font-size:15px}
.m-bar{height:8px;border-radius:4px;background:rgba(236,234,226,.1)}.m-bar i{display:block;height:100%;border-radius:4px;background:var(--accent)}
.m-artist em{font-style:normal;color:var(--dim);font-size:13px;white-space:nowrap}
.m-src{margin:clamp(28px,5vh,48px) 0 0;color:var(--dim);font-size:13px}
@media(max-width:720px){.m-badge>button{max-width:42vw}.m-badge-text{font-size:11px}}
@media(prefers-reduced-motion:reduce){.eq i{animation:none;height:8px}}
.guide{position:fixed;z-index:30;left:max(16px,env(safe-area-inset-left,0px));bottom:max(16px,env(safe-area-inset-bottom,0px));display:flex;gap:8px;flex-wrap:wrap}
.guide a{font:500 13px/1 var(--sans);color:#fff;background:rgba(8,2,18,.88);border:1px solid rgba(236,234,226,.3);border-radius:999px;padding:11px 14px;text-decoration:none}
"""
guide = (
    '<div class="guide" aria-label="Preview shortcuts"><a href="#offduty">Off duty stop</a><a href="#music">Music section</a>'
    '<a href="#top">Back to top</a></div>'
)
script = """<script>{const b=document.querySelector('.m-badge'),btn=b.querySelector('button'),pop=b.querySelector('.m-pop');
const show=o=>{pop.hidden=!o;btn.setAttribute('aria-expanded',String(o))};
const hover=matchMedia('(hover: hover)').matches;btn.addEventListener('click',()=>show(hover||pop.hidden));
if(matchMedia('(hover: hover)').matches){b.addEventListener('mouseenter',()=>show(true));b.addEventListener('mouseleave',()=>show(false))}
document.addEventListener('click',e=>{if(!e.target.closest('.m-badge'))show(false)});addEventListener('keydown',e=>{if(e.key==='Escape')show(false)})}</script>"""
boot = (
    "(function(){var d=document.documentElement;d.lang='en';d.classList.add('js');d.dataset.accent='purple';"
    "if(!matchMedia('(prefers-reduced-motion: reduce)').matches){d.classList.add('live');d.style.setProperty('--vh',innerHeight+'px')}})()"
)
doc = (
    '<meta charset="utf-8">\n<title>Music on Your Site</title>\n<meta name="claude:viewport-fit-sides" content="cover">\n'
    '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@62..125,100..900&display=swap">\n'
    f'<style>{css}</style>\n<style>:root{{--font-archivo:"Archivo";color-scheme:dark}}{MUSIC_CSS}</style>\n'
    f'<script>{boot}</script>\n{body}\n{guide}\n{script}\n<script src="app.js"></script>\n'
)
open(out, "w").write(doc)
print(
    "bytes",
    len(doc.encode()),
    "| email present:",
    "riyanmak123" in doc,
    "| next refs left:",
    len(re.findall(r"/_next/", body)),
    "| photos:",
    sorted(set(re.findall(r'src="(photos/[^"]+)"', body))),
)
