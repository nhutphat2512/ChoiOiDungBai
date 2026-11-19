"""Extract the printed columns supplied by the project; preserve source PNGs."""
import json
from pathlib import Path
from PIL import Image
root=Path(__file__).resolve().parents[1]
# Bounds follow each source card's printed grid, excluding the wooden handle.
bounds={
 11:([919,1463,1530,2030,2098,2603],726,2694),
 12:([896,1448,1489,2043,2084,2633],755,2684),
 13:([882,1453,1510,2040,2096,2645],577,2663),
 14:([865,1438,1490,2050,2103,2662],617,2592),
 15:([884,1440,1490,2049,2099,2638],635,2691),
 16:([909,1443,1479,2044,2077,2543],715,2579),
 17:([863,1419,1471,2023,2074,2629],638,2591),
 18:([857,1418,1467,2018,2070,2612],689,2636),
 19:([864,1433,1488,2051,2105,2660],611,2598),
 20:([864,1435,1492,2048,2103,2665],614,2592),
}
manifest=root/'src/data/playerHandImages.json'
data=json.loads(manifest.read_text())
for item in data.values():
 if item['mode']!='hoi_an': continue
 number=int(Path(item['url']).stem.split('-')[0]);col=item['column'];xs,top,bottom=bounds[number]
 image=Image.open(root/f'public/assets/player-hands/hoi_an/{number}.png')
 crop=image.crop((xs[col*2],top,xs[col*2+1]+1,bottom+1))
 crop.thumbnail((256,900),Image.Resampling.LANCZOS)
 target=f'/assets/player-hands/hoi_an/{number}-{col}.webp'
 crop.save(root/'public'/target.lstrip('/'),quality=90)
 item['url']=target
manifest.write_text(json.dumps(data,ensure_ascii=False,indent=2)+'\n')
