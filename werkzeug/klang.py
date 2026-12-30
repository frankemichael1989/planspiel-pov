#!/usr/bin/env python3
"""Baut die Geräusche der App aus freien Aufnahmen. klang.py <Ordner game-sound-effects> <Ordner UFO-Klänge> <Ordner minetest_game/mods> <Ziel>
Herkunft und Lizenzen: klang/QUELLEN.md. Schleifen enden mit der Wiederholung ihres Anfangs, damit klang.js ohne Lücke darin springen kann."""
import sys,subprocess,numpy as np
from scipy.signal import butter,sosfilt,resample_poly
G,U,M,Z=[p.rstrip('/')+'/' for p in sys.argv[1:5]];R=44100;rng=np.random.default_rng(7);G+='public/sounds/'
def lade(p):
    b=subprocess.run(['ffmpeg','-v','error','-i',p,'-ac','1','-ar',str(R),'-f','f32le','-'],stdout=subprocess.PIPE,check=True).stdout
    return np.frombuffer(b,'<f4').astype(float)
def filt(x,art,f,o=2):return sosfilt(butter(o,f,art,fs=R,output='sos'),x)
def norm(x,p=.85):return x*p/max(1e-9,np.abs(x).max())
def laut(x,r):return np.tanh(x*r/max(1e-9,np.sqrt(np.mean(x**2))))
def rand(x,a=.004,b=.05):
    x=x.copy();n,m=int(a*R),int(b*R);x[:n]*=np.linspace(0,1,n);x[-m:]*=np.linspace(1,0,m);return x
def schreib(n,x,kbit=64):
    subprocess.run(['ffmpeg','-y','-v','error','-f','f32le','-ar',str(R),'-ac','1','-i','-','-b:a',f'{kbit}k',Z+n+'.mp3'],input=np.clip(x,-1,1).astype('<f4').tobytes(),check=True);print(n,round(len(x)/R,2),'s')
def schleife(x,ueb=.8):
    n=int(ueb*R);t=np.linspace(0,np.pi/2,n);k=x[:-n].copy();k[:n]=x[:n]*np.sin(t)+x[-n:]*np.cos(t);return np.concatenate([k,k[:int(.5*R)]])
def tempo(x,f):return np.interp(np.arange(0,len(x)-1,f),np.arange(len(x)),x)
rausch=lambda s:rng.standard_normal(int(s*R))
def dazu(z,x,t,v=1):
    i=int(t*R);n=min(len(x),len(z)-i)
    if n>0:z[i:i+n]+=x[:n]*v
# Feuer: Knistern der Aufnahme, darunter das dumpfe Fauchen größerer Brände
f=lade(G+'opengameart/campfire-1.mp3');schreib('feuer',schleife(laut(f,.13)*.8))
n=int(12*R);w=1+.5*np.interp(np.arange(n),np.linspace(0,n,40),rng.standard_normal(40));x=filt(rausch(12),'bandpass',[60,520])*w;x=laut(x,.12)+.5*laut(np.resize(tempo(f,.8),n),.07);schreib('grossfeuer',schleife(x))
# Wasser: ruhiges Plätschern (Aufnahme) und das Rauschen eines Flusses
teile=[lade(f'{M}env_sounds/sounds/env_sounds_water.{i}.ogg') for i in(1,2,3,4)];n=int(.4*R);z=teile[0]
for t in teile[1:]:
    a=np.linspace(0,1,n);z=np.concatenate([z[:-n],z[-n:]*(1-a)+t[:n]*a,t[n:]])
z=laut(z,.11);schreib('wasser',schleife(z))
n=len(z);w=1+.16*np.interp(np.arange(n),np.linspace(0,n,60),rng.standard_normal(60));rr=filt(rausch(n/R)[:n],'bandpass',[180,1500])*w+.45*filt(rausch(n/R)[:n],'bandpass',[1500,6000]);schreib('fluss',schleife(laut(rr,.11)+.6*z))
# Wetter
schreib('regen',schleife(laut(lade(G+'opengameart/rain-1.mp3'),.12)));schreib('wind',schleife(laut(lade(G+'opengameart/wind-4.mp3'),.11)))
schreib('donner',rand(norm(lade(G+'opengameart/thunder-1.mp3')),b=.6))
imp=lambda art,i:lade(f'{G}impact-sounds/{art}_00{i%5}.mp3')
# Explosion: Schlag, Druckwelle, langes Grollen, danach fallen Teile
z=np.zeros(int(6*R));k=lade(M+'tnt/sounds/tnt_explode.ogg');dazu(z,norm(k),0,.9);dazu(z,norm(tempo(k,.55)),.01,.9)
t=np.arange(int(5*R))/R;dazu(z,np.sin(2*np.pi*(34*t+22*(1-np.exp(-t*7))/7*2.2))*np.exp(-t*3.2),0,1);dazu(z,filt(rausch(5),'lowpass',150)*np.exp(-t*1.1)*4,.02,1);dazu(z,filt(rausch(5),'bandpass',[200,1800])*np.exp(-t*2.6),.0,.5)
for i in range(38):dazu(z,imp(['impactMining','impactPlate_light','impactGlass_light','impactWood_light'][i%4],i),.7+rng.random()*2.9,.05+.13*rng.random())
schreib('explosion',rand(np.tanh(z*1.5)*.9,b=1.2),96)
# Einsturz: Knacken, Brechen, Schuttlawine, Nachrieseln
z=np.zeros(int(9*R))
for i,s in enumerate([.0,.35,.55,.8,.95]):dazu(z,imp('impactWood_heavy' if i%2 else 'impactPlank_medium',i),s,.5+.1*i)
d=int(7.6*R);t=np.arange(d)/R;h=np.clip(t/.7,0,1)*np.exp(-np.clip(t-1.6,0,None)*.95);dazu(z,filt(rausch(7.6)[:d],'lowpass',130)*h*5,1,1);dazu(z,filt(rausch(7.6)[:d],'bandpass',[250,2600])*h,1,.35)
for i in range(420):
    s=1+rng.gamma(2.2,.85)
    if s<8.2:g=np.exp(-max(0,s-3)*.7);dazu(z,tempo(imp(['impactMining','impactPlate_heavy','impactGeneric_light','impactWood_heavy','impactGlass_medium','impactSoft_heavy'][i%6],i),.45+rng.random()*.9),s,(.06+.34*rng.random()**2)*g)
schreib('einsturz',rand(np.tanh(z*1.3)*.9,b=1.4),96)
# Martinshorn (a1 und d2 nach DIN 14610, je etwa 0,75 s): sechs Tonfolgen als Schleife
t=np.arange(int(.75*R))/R;ton=lambda f:sum(np.sin(2*np.pi*f*k*t)/k**.85*(1 if k%2 else .7) for k in range(1,12))*np.clip(t/.012,0,1)*np.clip((.75-t)/.012,0,1);h=np.concatenate([ton(435),ton(580)]*4);h=filt(h,'bandpass',[350,4200]);h=norm(h,.7);schreib('horn',np.concatenate([h,h[:int(.5*R)]]))
# Schritte
for a,b in(('hart','concrete'),('wiese','grass'),('schnee','snow')):
    for i in range(4):schreib(f'schritt-{a}{i}',rand(norm(lade(f'{G}impact-sounds/footstep_{b}_00{i}.mp3'),.6),b=.03),48)
for i in range(3):schreib(f'schritt-nass{i}',rand(norm(lade(f'{M}default/sounds/default_water_footstep.{i+1}.ogg'),.6),b=.03),48)
# Stimmen. Lautheit angeglichen, Stille abgeschnitten
def stimme(n,p,r=.16):
    x=filt(lade(p),'highpass',120);e=np.convolve(np.abs(x),np.ones(441)/441,'same');i=np.where(e>e.max()*.03)[0];x=x[max(0,i[0]-400):i[-1]+2500];schreib(n,rand(laut(x,r),b=.08),80)
for n,p in(('frau0','civfemscream01a'),('frau1','civfemscream02a'),('frau2','civfemdeath01a'),('frau3','civfemdeath02a'),('mann0','civmalehurt01a'),('mann1','civmaledeath01a'),('mann2','civmaledeath02a')):stimme('schrei-'+n,f'{U}civilians/{p}.ogg')
stimme('schrei-frau4',G+'opengameart/scream-1.mp3')
for i in range(5):stimme(f'stoehnen-{i}',f'{U}soldiers/maledeath0{i+1}.ogg',.13)
