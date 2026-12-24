# Synthesised sound effects (no samples, no music) + voice-over mix.  python3 sfx.py <ep> <dur> <vo.wav 44.1k mono> <out.wav>
import sys,numpy as np,wave
from scipy.signal import butter,sosfilt
ep=int(sys.argv[1]);dur=float(sys.argv[2]);sr=44100;N=int(dur*sr);fx=np.zeros(N);rng=np.random.default_rng(ep)
def bp(x,lo,hi): return sosfilt(butter(2,[lo,hi],'band',fs=sr,output='sos'),x)
def T(d): return np.arange(int(d*sr))/sr
def add(s,t,g):
    i=int(t*sr); s=s[:max(0,N-i)]; fx[i:i+len(s)]+=g*s/(np.abs(s).max()+1e-9)
def spray(t,g=.5,d=.5): l=T(d);add(bp(rng.normal(size=len(l)),2500,11000)*np.minimum(1,l*90)*np.exp(-np.maximum(0,l-.22)*13),t,g)
def click(t,g=.4): l=T(.05);add(bp(rng.normal(size=len(l)),900,5000)*np.exp(-l*130)+.6*np.sin(2*np.pi*190*l)*np.exp(-l*90),t,g)
def pop(t,f=520,g=.3): l=T(.14);add(np.sin(2*np.pi*(f*l+f*1.1*l*l))*np.exp(-l*34),t,g)
def swish(t,g=.25,d=.42,lo=500,hi=3800): l=T(d);add(bp(rng.normal(size=len(l)),lo,hi)*np.sin(np.pi*l/d)**2,t-.08 if t>.1 else t,g)
def glass(t,g=.22):
    l=T(1.1);add(sum(a*np.sin(2*np.pi*f*l)*np.exp(-l*k) for f,a,k in((2310,1,7),(3870,.55,10),(5620,.3,14)))*np.minimum(1,l*900),t,g)
def thud(t,g=.6): l=T(.3);add(np.sin(2*np.pi*(62*l+4*(1-np.exp(-l*28))))*np.exp(-l*15),t,g)
def rub(a,b,g=.3): l=T(b-a);add(bp(rng.normal(size=len(l)),500,2600)*(np.abs(np.cos(l*15))**1.5)*np.minimum(1,l*12),a,g)
if ep==1:
    rub(0,2.2);thud(2.25);swish(3.4,.14,1.4,300,1800);swish(5.1,.12,1.2,300,1800);click(7.32);spray(7.5,.5);swish(9.45)
    for t,f in((10.52,470),(11.32,560),(12.13,660)): pop(t,f)
    swish(12.93);glass(13.15);swish(16.85,.2);glass(18.0,.16)
if ep==2:
    pop(0.05,420,.25);pop(1.3,560,.25)
    for t in(2.58,6.42,9.95,13.6): swish(t,.3);pop(t+.18,480,.3);glass(t+.5,.13)
    swish(17.55,.25)
    for i in range(4): pop(17.75+i*.11,420+i*90,.22)
if ep==3:
    swish(.1,.16,1.4,300,1800);swish(1.6,.22);glass(1.85,.2);swish(3.38);l=T(.9);add(bp(rng.normal(size=len(l)),300,1500)*np.sin(np.pi*l/.9),4.9,.2);spray(5.7,.28,.4);swish(7.14)
    for i,t in enumerate((7.3,7.75,8.2)): pop(t,640-i*120,.28)
    swish(9.2,.14,1,300,1800);swish(12.08);spray(12.5,.4);click(14.2,.3);swish(16.05);glass(16.3);swish(19.88,.2);click(20.1,.3)
w=wave.open(sys.argv[3]);v=np.frombuffer(w.readframes(w.getnframes()),'<i2')/32768;v=v/np.abs(v).max()*.85
mix=fx*.42;n=min(N,len(v));mix[:n]+=v[:n];f=int(.25*sr);mix[-f:]*=np.linspace(1,0,f);mix=np.tanh(mix*1.05)
o=wave.open(sys.argv[4],'wb');o.setnchannels(1);o.setsampwidth(2);o.setframerate(sr);o.writeframes((mix/np.abs(mix).max()*.9*32767).astype('<i2').tobytes())
