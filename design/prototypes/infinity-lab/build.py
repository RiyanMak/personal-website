# Builds the lab preview page: server-rendered home page + built CSS, from a running copy of the site.
#   python3 build.py http://localhost:4400 <out>/index.html
#   NODE_PATH=<repo>/node_modules esbuild main.ts --bundle --minify --format=iife --tsconfig=<repo>/tsconfig.json --outfile=<out>/app.js
import re, sys, urllib.request
base, out = sys.argv[1], sys.argv[2]
get = lambda path: urllib.request.urlopen(base + path).read().decode()
page = get('/')
css = ''.join(get(h) for h in dict.fromkeys(re.findall(r'href="(/_next/[^"]+\.css)"', page)))
css = re.sub(r'@font-face\{[^}]*\}', '', css)   # the site's own font files are not in the preview; Google Fonts stands in
body = page[page.index('<body'):page.rindex('</body>')]
body = body[body.index('>') + 1:]
body = re.sub(r'<script\b.*?</script>', '', body, flags=re.S)
body = re.sub(r'<!--.*?-->', '', body, flags=re.S)
body = body.replace('riyanmak123@gmail.com', 'email hidden in this preview')
body = re.sub(r'<button[^>]*id="copy"[^>]*>.*?</button>', '', body)
body = body.replace('href="/resume.pdf"', 'href="https://riyanmaknojia.com/resume.pdf" target="_blank" rel="noopener"')
body = body.replace('href="/projects"', 'href="https://riyanmaknojia.com/projects" target="_blank" rel="noopener"')
boot = ("(function(){var d=document.documentElement;d.lang='en';d.classList.add('js');d.dataset.accent=['purple','red','blue'][Math.random()*3|0];"
        "if(!matchMedia('(prefers-reduced-motion: reduce)').matches){d.classList.add('live');d.style.setProperty('--vh',innerHeight+'px')}})()")
html = ('<title>Riyan’s Globe Preview</title>\n<meta name="claude:viewport-fit-sides" content="cover">\n'
        '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@62..125,100..900&family=Martian+Mono:wdth,wght@75..112.5,100..800&display=swap">\n'
        f'<style>{css}</style>\n<style>:root{{--font-archivo:"Archivo";--font-martian:"Martian Mono";color-scheme:dark}}</style>\n'
        f'<script>{boot}</script>\n{body}\n<script src="app.js"></script>\n')
open(out, 'w').write(html)
print('html bytes', len(html.encode()), '| email present:', 'riyanmak123' in html, '| leftover next refs:', len(re.findall(r'/_next/', body)))
