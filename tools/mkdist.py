import re
s=open('index.html').read()
i=s.index('window.__d=');j=s.index('\n',i)
s=s[:i]+s[j:]
for b in ['__d','__shot','127.0.0.1','DBG']: assert b not in s,b
open('dist/index.html','w').write(s);print('dist ok',len(s))
