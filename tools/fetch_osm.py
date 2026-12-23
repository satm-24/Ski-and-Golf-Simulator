import json,subprocess,sys,os,time
RAW=sys.argv[1]
Q={
'okemo':('piste',43.375,-72.775,43.435,-72.690),
'stowe':('piste',44.505,-72.815,44.565,-72.735),
'vail':('piste',39.555,-106.420,39.650,-106.290),
'pebble':('golf',36.555,-121.965,36.575,-121.925),
'maynard':('golf',42.41,-71.49,42.45,-71.43),
'wayland':('golf',42.34,-71.40,42.40,-71.33)}
for k,(t,s,w,n,e) in Q.items():
    f=f'{RAW}/{k}.osm.json'
    if os.path.exists(f) and os.path.getsize(f)>2000: continue
    b=f'({s},{w},{n},{e})'
    if t=='piste': q=f'[out:json][timeout:120];(way["piste:type"]{b};relation["piste:type"]{b};way["aerialway"]{b};way["building"]{b};node["natural"="peak"]{b};way["landuse"="winter_sports"]{b};relation["landuse"="winter_sports"]{b};);out geom;'
    else: q=f'[out:json][timeout:120];(way["golf"]{b};relation["golf"]{b};node["golf"]{b};way["leisure"="golf_course"]{b};relation["leisure"="golf_course"]{b};way["natural"~"water|coastline|wood|sand|beach|cliff|bare_rock"]{b};relation["natural"~"water|wood"]{b};way["waterway"]{b};way["building"]{b};way["highway"]{b};way["landuse"~"forest|grass"]{b};);out geom;'
    for a in range(4):
        r=subprocess.run(['curl','-s','-m','150','-A','map-data-script/1.0','--data-urlencode','data='+q,'https://overpass-api.de/api/interpreter','-o',f])
        try: d=json.load(open(f));print(k,len(d['elements']));break
        except Exception as ex: print(k,'retry',ex,open(f).read()[:200]);time.sleep(8)
