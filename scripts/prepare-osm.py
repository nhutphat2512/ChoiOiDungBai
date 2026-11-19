"""Convert the downloaded OSM XML extracts to bounded, attributed scenery data."""
from pathlib import Path
import xml.etree.ElementTree as ET
import math,json,shutil,sys
root=Path(__file__).resolve().parents[1]
for mode,lat,lon in [('hoi_an',15.8765,108.3275),('binh_dinh',13.7675,109.2285)]:
 source=(Path(sys.argv[1]) if len(sys.argv)>1 else root/'public/maps')/f'{mode}.osm'
 tree=ET.parse(source).getroot();nodes={n.attrib['id']:(float(n.attrib['lat']),float(n.attrib['lon'])) for n in tree.findall('node')};features=[]
 for w in tree.findall('way'):
  tags={t.attrib['k']:t.attrib['v'] for t in w.findall('tag')}
  kind='building' if 'building' in tags else 'park' if tags.get('leisure')=='park' else 'road' if 'highway' in tags else None
  if not kind:continue
  coords=[nodes[n.attrib['ref']] for n in w.findall('nd') if n.attrib['ref'] in nodes]
  points=[[round((lo-lon)*111320*math.cos(math.radians(lat))*.12,3),round(-(la-lat)*111320*.12,3)] for la,lo in coords]
  if len(points)<2 or any(abs(x)>21 or abs(z)>21 for x,z in points):continue
  features.append(dict(id=int(w.attrib['id']),kind=kind,tags=tags,points=points))
 data=dict(attribution='© OpenStreetMap contributors',license='https://opendatacommons.org/licenses/odbl/1-0/',source=f'https://www.openstreetmap.org/#map=17/{lat}/{lon}',downloaded='2026-11-17',center=[lat,lon],scale=.12,note='Scaled background scenery; festival and fictional shops are separately designed. Untagged building heights are illustrative.',features=features)
 target=root/'public/maps';target.mkdir(exist_ok=True)
 (target/f'{mode}.json').write_text(json.dumps(data,ensure_ascii=False,separators=(',',':')))
 if source.resolve()!=(target/f'{mode}.osm').resolve():shutil.copyfile(source,target/f'{mode}.osm')
 print(mode,{k:sum(f['kind']==k for f in features) for k in ['building','road','park']})
