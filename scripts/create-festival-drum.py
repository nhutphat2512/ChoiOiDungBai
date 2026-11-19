"""Synthetic festival-style drum cue for game feedback, not a heritage recording."""
import math, random, wave, struct
from pathlib import Path
rate=44100
duration=4.0
samples=[0.0]*int(rate*duration)
rng=random.Random(18)
hits=[(0,.8),(.45,.7),(.9,.9),(1.35,.65),(1.58,.7),(1.81,.8),(2.04,.9),(2.5,1)]
for start,strength in hits:
    noise=0
    for i in range(int(rate*1.4)):
        t=i/rate
        index=int(start*rate)+i
        if index>=len(samples):break
        noise=.65*noise+.35*rng.uniform(-1,1)
        body=sum(level*math.sin(2*math.pi*(freq*t+5*(1-math.exp(-t*25))/25))*math.exp(-t/decay)
                 for freq,level,decay in [(64,1,.33),(101,.5,.22),(138,.27,.17),(187,.16,.12)])
        strike=noise*1.4*math.exp(-t/.018)
        envelope=min(1,t/.0015)
        samples[index]+=(body+strike)*strength*envelope
peak=max(abs(s) for s in samples)
out=Path(__file__).resolve().parents[1]/'public/assets/festival-openings/drum-cue.wav'
with wave.open(str(out),'wb') as wav:
    wav.setparams((1,2,rate,0,'NONE','not compressed'))
    wav.writeframes(b''.join(struct.pack('<h',int(max(-1,min(1,s/peak*.88))*32767)) for s in samples))
