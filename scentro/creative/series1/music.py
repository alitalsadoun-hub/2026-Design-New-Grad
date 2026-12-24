# Original, synthesised background bed (no samples, so no licence issue). python3 music.py <dur> <cuts,comma> <out.wav> <seed>
import sys,numpy as np,wave
dur=float(sys.argv[1]);cuts=[float(c) for c in sys.argv[2].split(',')];out=sys.argv[3];rng=np.random.default_rng(int(sys.argv[4]));sr=44100;N=int(dur*sr);mix=np.zeros(N)
def add(sig,t,g):
    i=int(t*sr)
    if i<N: s=sig[:N-i];mix[i:i+len(s)]+=g*s
def pluck(f,l=1.6):  # Karplus-Strong, oud-like
    n=int(sr/f);b=rng.uniform(-1,1,n);b=np.convolve(b,np.ones(5)/5,'same');L=int(l*sr);y=np.empty(L)
    for i in range(0,L,n):
        m=min(n,L-i);y[i:i+m]=b[:m];b=.996*(.5*b+.5*np.roll(b,1))
    return y*np.minimum(1,np.arange(L)/60)*np.linspace(1,0,L)**.5
f=lambda m:440*2**((m-69)/12)
bpm=92;beat=60/bpm;D=[50,51,54,55,57,58,60,62] # D hijaz
pat=[0,None,4,3,2,None,3,None,4,5,4,None,2,1,0,None];bass=[38,38,43,38]
t=0;k=0
while t<dur:
    p=pat[k%16]
    if p is not None: add(pluck(f(D[p]+12 if k%32>15 and p<3 else D[p])),t,.55)
    if k%8==0:
        l=np.arange(int(2.4*sr))/sr;fb=f(bass[(k//8)%4]);add((np.sin(2*np.pi*fb*l)+.3*np.sin(4*np.pi*fb*l))*np.exp(-l*1.3)*np.minimum(1,l*80),t,.3)
    if k%4==0 or k%16==6:
        l=np.arange(int(.28*sr))/sr;add(np.sin(2*np.pi*(55*l+18*(1-np.exp(-l*30))/3))*np.exp(-l*14),t,.6)
    if k%4==2:
        l=np.arange(int(.12*sr))/sr;nz=rng.normal(0,1,len(l));add(np.diff(nz,prepend=0)*np.exp(-l*45),t,.10)
    if k%2==1:
        l=np.arange(int(.05*sr))/sr;add(np.diff(rng.normal(0,1,len(l)),prepend=0)*np.exp(-l*90),t,.045)
    t+=beat/2;k+=1
for c in cuts: # soft spray "psst" on every cut
    if c<=0: continue
    l=np.arange(int(.38*sr))/sr;add(np.diff(rng.normal(0,1,len(l)),prepend=0)*np.minimum(1,l*60)*np.exp(-l*11),c,.13)
mix*=np.minimum(1,np.arange(N)/(.05*sr))*np.minimum(1,(N-np.arange(N))/(1.2*sr));mix=np.tanh(mix/np.abs(mix).max()*1.4);mix=mix/np.abs(mix).max()*.8
w=wave.open(out,'wb');w.setnchannels(1);w.setsampwidth(2);w.setframerate(sr);w.writeframes((mix*32767).astype('<i2').tobytes());w.close()
