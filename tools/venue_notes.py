"""Hand-written venue facts and notes. Scorecards: published club cards (checked against OpenStreetMap pars)."""
lat=lambda p,M:M['clat']-p[:,1].mean()/M['kz']
VENUES={
'okemo':dict(kind='ski',name='Okemo',where='Ludlow, Vermont',start='Upper World Cup',blurb='Long, even, carefully groomed cruisers. Easy to read, hard to get lost on, and friendly to families and people coming back to skiing.'),
'stowe':dict(kind='ski',name='Stowe',where='Stowe, Vermont',start='Nosedive',keep=lambda n,p,M:lat(p,M)<44.5518 and n not in('Stowe Derby Trail','The Bruce Trail'),blurb='Classic New England skiing on Mount Mansfield. The Front Four (Goat, Starr, National and Liftline) are the famous steeps. Gondolier and Perry Merrill are long, scenic cruisers.'),
'vail':dict(kind='ski',name='Vail',where='Vail, Colorado',start='Born Free',open=True,blurb='A huge mountain in three parts: groomed runs on the Front Side, wide open Back Bowls, and quiet Blue Sky Basin. Pick one area for the morning, or you will spend it on lifts.'),
'pebble':dict(kind='golf',name='Pebble Beach Golf Links',where='Pebble Beach, California',osm=3741806,sea=1.45,trees='cypress',lummax=95,hole=lambda t,p,M:'name' not in t and 'par' in t and p[0][0]/M['kx']+M['clon']>-121.955,blurb='Public, bucket list golf on the cliffs above Carmel Bay. The greens are tiny, so distance control beats power. Holes 4 to 10 run along the ocean.'),
'maynard':dict(kind='golf',name='Maynard Golf Course',where='Maynard, Massachusetts',osm=29783043,trees='oak',hole=lambda t,p,M:True,blurb='A friendly nine hole course in the middle of town. Tree lined, rolling, and quick to walk. Par 35, with one par 5 and two par 3s.'),
'wayland':dict(kind='golf',name='Wayland Country Club',where='Wayland, Massachusetts',osm=4085921,sea=34.1,marsh=34.68,trees='oak',hole=lambda t,p,M:M['clat']-p[0][1]/M['kz']>42.368,blurb='A flat, walkable public eighteen beside the Sudbury River marsh. Mostly short par 4s with trees between fairways. Par 70, about 6,000 yards from the back.'),
}
TRAIL_NOTES={
'stowe':{
 'Nosedive':'One of the oldest race trails in the East, cut in the 1930s. The top winds through tight bends, then it opens into a wide cruiser. Save your legs for the bottom.',
 'Upper Nosedive':'The narrow, twisting top of a 1930s race trail. Finish each turn early so the next bend does not surprise you.',
 'Goat':'One of the Front Four. Narrow, bumpy and tilted sideways as well as down. Short turns only, and wait for good snow cover.',
 'Upper Goat':'One of the Front Four. Narrow, bumpy and tilted sideways as well as down. Short turns only.',
 'Starr':'One of the Front Four. It rolls over so steeply that you cannot see the bottom from the top. Side slip in and have a look first.',
 'Upper Starr':'One of the Front Four. It rolls over so steeply that you cannot see the bottom from the top.',
 'National':'One of the Front Four and an old race trail. Wide enough for real turns, but it holds its pitch for a long time.',
 'Upper National':'One of the Front Four. Steep and often bumpy, with more room than Goat or Starr.',
 'Liftline':'One of the Front Four and the best place to start with them. It is the widest, and the chair above gives you a good look first.',
 'Upper Liftline':'One of the Front Four and the best place to start with them. Straight and wide, and the chair gives you a preview.',
 'Perry Merrill':'A long gondola cruiser with a consistent pitch. A great warm up run.',
 'Upper Perry Merrill':'The start of a long gondola cruiser. Watch for people stopping at the trail splits.',
 'Upper Gondolier':'The curvier cruise from the gondola. Rolling terrain, good for learning to look ahead.',
 'Upper Toll Road':'The easiest way down from the top. Very long and gentle, with some flat parts, so keep your speed.',
 'Lower Toll Road':'Very long and gentle. Snowboarders should carry speed through the flats.',
 'Upper Lord':'A favorite intermediate run from the top of the Quad. Good views and easy choices all the way down.'},
'okemo':{
 'Mountain Road':'The gentle way down from the summit. It follows the auto road, so it is long, narrow and easy.',
 'Upper World Cup':'A long fall line cruiser. Wide and even, so it is ideal for finding a rhythm.',
 'Lower World Cup':'The lower half of a classic cruiser. It keeps its pitch, so control speed with turn shape.',
 'Outrage':'Steep, narrow and left natural. Okemo at its toughest.',
 'Double Diamond':'Bumps and trees on a steep pitch. Pick your line two turns ahead.',
 'Quantum Leap':'The signature black run at Jackson Gore. Straight down the fall line.',
 'Jolly Green Giant':'A wide, mellow cruiser in the Solitude area.'},
'vail':{
 'Riva Ridge':'The longest run at Vail, from the top almost to the village. Named for the Italian ridge taken by the 10th Mountain Division, whose veterans founded Vail. Tourist Trap is the steep pitch in the middle.',
 'Riva Ridge - Tourist Trap':'The short, steep pitch that catches people cruising Riva Ridge. There is an easier way around.',
 'Forever':'Deep in Sun Down Bowl. The name comes from the long climb out before there was a lift.',
 "Lindsey's":'Vail\'s race hill, renamed for Lindsey Vonn. Steep, straight and often firm.',
 'Born Free':'The classic Lionshead cruiser. Rolling, wide and forgiving.',
 'Highline':'A long, relentless bump run. Short, soft turns, and rest at the sides.',
 'Blue Ox':'A steady mogul run beside Highline with a bit more room.',
 'Prima Cornice':'Vail\'s steepest inbounds terrain on the Front Side. Rocks, trees and a drop in. Look before you go.',
 "Pepi's Face":'The steep last pitch above Vail Village. Everyone on the gondola is watching.',
 'Northwoods':'A sustained groomed black. A good first black diamond at Vail.',
 'Poppyfields':'The easiest way to say you skied the Back Bowls. A groomed blue through China Bowl.'}}
HOLE_NOTES={'pebble':{
1:'A gentle opener that bends right. Leave the driver in the bag and find the middle of the fairway.',
2:'Reachable in two for long hitters, but a deep barranca crosses in front of the green. If in doubt, lay up short of it.',
3:'Bends left and downhill toward the ocean. Favor the right side for the best look at the green.',
4:'Short, with the cliff along the right side and one of the smallest greens here. A long iron and a wedge is plenty.',
5:'The newest hole, designed by Jack Nicklaus in 1998. It hugs the cliff over Stillwater Cove. Miss left.',
6:'Bunkers left, ocean right, then a steep climb over the hill. The second shot is blind up the slope.',
7:'About 107 yards, straight downhill, ocean on three sides. It can be a wedge or a punched mid iron. Trust the wind, not the number.',
8:'A blind drive up to the cliff edge, then one of the great second shots in golf over the chasm to a small, sloping green. Do not drive it too far.',
9:'A long par 4 tilting toward the ocean on the right. Aim left and let the slope help.',
10:'More cliff on the right and more slope toward it. Left center is the only safe line.',
11:'You turn inland and uphill. The green is narrow from front to back and leans hard toward you. Stay below the hole.',
12:'A long par 3 to a shallow green behind a big bunker. Take the club that reaches the middle.',
13:'Plays longer than it looks, uphill, to a green that slopes strongly right to left. Below the hole matters most.',
14:'The hardest hole on the card. A sweeping right hand par 5 with a deep bunker guarding a raised green. Three good shots, no heroics.',
15:'A straight drive over a gully. The right side opens up the green.',
16:'Downhill to a green hidden behind trees and a dip. Take enough club to carry the gully.',
17:'A long par 3 toward the sea with an hourglass green. Nicklaus hit the flagstick here in 1972 and Watson chipped in here in 1982.',
18:'The famous finish. The bay runs along the whole left side. Aim at the trees in the fairway, lay up right, and enjoy the walk.'}}
def card(pars,hcp,**tees):
    names=list(tees);return [dict(par=p,hcp=hcp[i] if hcp else None,yds=tees[names[0]][i],tees={n:tees[n][i] for n in names}) for i,p in enumerate(pars)]
CARDS={
'pebble':card([4,5,4,4,3,5,3,4,4,4,4,3,4,5,4,4,3,5],[6,10,12,16,14,2,18,4,8,3,9,17,7,1,13,11,15,5],
 Blue=[378,509,397,333,189,498,107,416,483,444,370,202,401,559,393,400,182,541],Gold=[349,491,381,308,145,490,98,388,463,428,349,187,390,545,375,378,176,531],White=[337,458,340,295,134,465,94,364,436,408,338,176,370,490,338,368,166,506],Red=[310,358,285,197,111,420,87,349,350,338,298,126,295,446,247,312,142,454]),
'maynard':card([4,5,3,4,4,3,4,4,4],None,Blue=[385,512,170,372,365,196,353,348,312],White=[375,487,148,345,355,165,342,338,298],Yellow=[365,435,143,335,353,157,280,342,308],Red=[355,425,143,295,353,141,279,331,279]),
'wayland':card([5,4,4,3,4,3,4,3,4,4,4,5,4,3,4,4,3,5],[9,7,1,17,5,11,15,13,3,12,18,8,10,14,4,2,6,None],Blue=[454,418,400,145,381,193,265,155,412,320,334,503,360,205,378,400,222,457],White=[418,324,364,123,360,170,250,127,390,305,309,479,345,175,357,385,185,395],Gold=[383,305,342,104,288,163,243,103,332,278,285,393,323,133,341,353,173,379],Red=[380,302,339,101,285,160,240,100,329,275,246,390,320,130,338,350,170,376])}
CARDS['wayland'][17]['hcp']=16
