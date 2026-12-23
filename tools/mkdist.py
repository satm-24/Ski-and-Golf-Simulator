"""Bundle index.html and src/*.js into one file, dist/index.html (dist/data links to ../data). Run from the project root."""
import re
s=open('index.html').read()
def inline(m):
    t=open(m[1]).read()
    t='\n'.join(l for l in t.split('\n') if not l.endswith('/*DBG*/') or not l.startswith('Object.assign(window.__d'))
    t=re.sub(r'window\.__d=\{.*?\};/\*DBG\*/','',t)
    assert '</script' not in t,m[1]
    return '<script>\n'+t+'\n</script>'
s,n=re.subn(r'<script src="(src/[\w.]+)"></script>',inline,s)
assert n==10,n
for b in ['__d','__shot','127.0.0.1','DBG']: assert b not in s,b
open('dist/index.html','w').write(s);print('dist ok',n,'scripts',len(s))
