import json,math,random,struct,wave,sys,subprocess
name,dur=sys.argv[1],float(sys.argv[2]);SR=44100;random.seed(7)
N=int((dur+0.5)*SR);buf=[0.0]*N
def add(t,samples,g=1.0):
    i=int(t*SR)
    for k,v in enumerate(samples):
        if 0<=i+k<N:buf[i+k]+=v*g
def click(vol=1.0):  # soft UI tap: short filtered noise + low "thock"
    L=int(0.05*SR);out=[]
    for k in range(L):
        t=k/SR;env=math.exp(-t*90)
        out.append(env*(0.5*math.sin(2*math.pi*1400*t)+0.35*math.sin(2*math.pi*620*t)+0.15*(random.random()*2-1)))
    return [v*vol for v in out]
def tick(): # keyboard tick
    L=int(0.022*SR);return [math.exp(-k/SR*220)*(0.6*math.sin(2*math.pi*2300*k/SR)+0.4*(random.random()*2-1))*0.35 for k in range(L)]
def chime():
    L=int(0.9*SR);return [math.exp(-k/SR*5)*(0.5*math.sin(2*math.pi*880*k/SR)+0.35*math.sin(2*math.pi*1318*k/SR)+0.15*math.sin(2*math.pi*1760*k/SR))*0.55 for k in range(L)]
ev=json.load(open(f'{name}_events.json'))
for e in ev:
    t=e[0]
    if e[1]=='click':add(t,click(0.55))
    elif e[1]=='type':
        for j in range(e[2]):add(t+j*0.055,tick(),0.8+0.2*random.random())
    elif e[1]=='done':add(t+0.25,chime(),0.8)
pk=max(abs(v) for v in buf) or 1
w=wave.open(f'{name}_sfx.wav','wb');w.setnchannels(1);w.setsampwidth(2);w.setframerate(SR)
w.writeframes(b''.join(struct.pack('<h',int(max(-1,min(1,v/pk*0.85))*32767)) for v in buf));w.close()
