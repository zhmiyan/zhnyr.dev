"""A Little Higher | original stereo miniature for felt keys, glass and tide.
All pitches, room responses and field sounds are generated here. No samples.
"""
from pathlib import Path
import subprocess
import numpy as np
from scipy.signal import butter,sosfilt,oaconvolve
from scipy.io.wavfile import write
import imageio_ffmpeg

R=32000
N=126*R
rng=np.random.default_rng(742)
uniform=rng.uniform
tau=2*np.pi
mix=np.zeros((2,N),np.float32)
send=np.zeros_like(mix)
def T(d): return np.arange(int(d*R))/R
def fade(t,a,b):
    p=np.clip((t-a)/(b-a),0,1);return p*p*(3-2*p)
def noise(t,lo,hi):
    s=sosfilt(butter(2,[lo,hi],btype='bandpass',fs=R,output='sos'),rng.standard_normal(len(t)))
    return s/s.std()
def emit(at,s,pan=0,wet=.25):
    a=round(at*R);n=min(len(s),N-a)
    if n<=0:return
    for i,g in enumerate((1-pan,1+pan)):
        v=np.float32(s[:n]*np.sqrt(g*.5));mix[i,a:a+n]+=v;send[i,a:a+n]+=v*wet

def key(at,note,v=.8,d=5):
    f=440*2**((note-69)/12); t=T(d);k=f/440
    # Slight stiffness, paired strings, hammer, and short sympathetic body.
    out=0
    for j,g in enumerate([1,.47,.243,.129,.065,.036,.018,.011,.006],1):
        p=t*tau*f*j*np.sqrt(1+.000103*j*j)
        phase=uniform(-.18,.18)
        out+=g*(.57*np.sin(p+phase)+.43*np.sin(1.00111*p-phase))*np.exp(-t*(.48+.34*k+.205*(j-1)**1.35))
    out+=.056*noise(t,150,1620)*np.exp(-57*t)+.10*np.sin(2*np.pi*106*t)*np.exp(-22*t)
    emit(at,.154*v*out*(1-np.exp(-310*t))*fade(t,d,d*.62),np.clip((note-63)*.024,-.55,.62),.53)

def bow(at,notes,d,v=.52):
    t=T(d)
    for j,n in enumerate(notes):
        f=440*2**((n-69)/12);a=uniform(0,6.28)
        env=fade(t,0,d*uniform(.29,.48))*fade(t,d,d*.51)
        p=t*tau*f+.038*(f/220)*np.sin(29*t+a)+.62*np.sin(t*1.84+a)
        sound=0
        for h,g in enumerate([1,.37,.21,.082,.046,.02],1):
            ph=p*h+uniform(-2,2)
            sound+=g*(np.sin(ph)+.63*np.sin(ph*1.0037)+.52*np.sin(ph*.9964))
        emit(at+uniform(0,.18),sound*env*(.88+.12*np.sin(3.2*t+a))*.041*v,uniform(-.71,.71),.66)

def bell(at,f,g,d):
    t=T(d);s=0
    for ratio,amp in [(1,1),(2.018,.52),(2.699,.18),(4.09,.12),(5.44,.08)]:
        s+=amp*np.exp(-t*(.74+ratio*.25))*np.sin(t*tau*f*ratio)
    emit(at,g*s*fade(t,0,.009)*fade(t,d,d*.71),.29,.76)

# A melody which keeps trying to reach a step further. Space between phrases
# belongs to the little noises: two footfalls, the pencil, the storm.
for at,notes,d,v in [
 (0,[38,45,57,64],9,.52),(5.4,[43,50,59,66],9,.5),(12,[40,47,62],8,.32),
 (17,[38,45,64,69],8.5,.49),(22.1,[35,42,49,57],8,.48),(27,[30,37,43],6,.6),
 (32,[35,42,57],10,.34),(37,[31,38,52,59],9,.41),(43,[28,40,47,55],9,.41),
 (49.8,[33,40,50,59],9,.57),(54.3,[38,50,57,61],11,.61),(61.4,[43,50,57,62,66],9,.61),
 (67,[42,49,57,64],9,.49),(73,[40,47,54,62],9,.48),(78.7,[31,43,54,59],8,.44),
 (85,[33,40,50,59],9,.48),(89.4,[38,45,57,61,69],9,.68),
 (97,[31,43,50,59,66],10,.54),(101,[38,45,54,62,69],9,.77),
 (106,[35,42,54,57,64],9,.64),(111,[31,43,50,59,62],9,.46),(116,[38,45,54,61,64],9.9,.52)]:bow(at,notes,d,v)
for at,base,v,run in [
 (1.42,0,.81,[(0,64),(1.27,69),(2.1,73),(4.43,71),(5.01,69)]),
 (7.52,0,.86,[(0,43),(.22,59),(.66,66),(1.98,64),(3.09,62),(4.74,57)]),
 (13.6,0,.68,[(0,52),(.41,59),(.97,64),(2.17,66),(2.66,69),(3.4,71)]),
 (17.9,0,.8,[(0,50),(.36,57),(.99,64),(1.86,69),(3.25,73),(4.17,74)]),
 (33.52,0,.64,[(0,54),(.44,61),(3.18,64),(6.35,59),(6.89,66),(8.66,62)]),
 (44.1,0,.64,[(0,40),(.33,52),(.87,59),(2.24,62),(5.75,61),(6.83,57),(8.17,52)]),
 (55.1,12,.32,[(0,50),(1.21,57),(3.35,61),(5.73,59),(7.1,57)]),
 (64.63,0,.88,[(0,43),(.54,55),(1.06,62),(2.11,66),(3.36,69),(5.06,66),(5.56,64),(6.78,61)]),
 (73.3,0,.63,[(0,52),(.44,59),(.8,62),(4.13,66),(5.11,64),(6.27,59),(7.64,62)]),
 (83.98,0,.51,[(0,57),(.59,64),(2.16,71)]),
 (89.45,0,.79,[(0,38),(.68,50),(1.14,57),(2.67,64),(4.03,69),(5.25,73),(6.45,76)]),
 (99.44,0,.84,[(0,43),(.18,50),(.74,59),(1.21,66),(2.07,69),(2.53,71),(3.04,74)]),
 (103.69,0,.88,[(0,50),(.14,57),(.61,64),(1.08,69),(1.59,73),(2.19,76),(3.19,74),(4.17,73),(4.73,71),(5.79,69)]),
 (110.82,0,.65,[(0,43),(.43,62),(1.13,66),(2.18,69),(3.88,71),(5.06,69)]),
 (117.02,0,.77,[(0,38),(.34,50),(.59,57),(1.34,64),(2.24,69),(3.36,73),(4.76,74)])]:
    for delta,n in run:key(at+delta,n+base,v*uniform(.75,1.08),4.9 if n>60 else 6.2)

# Shore wash, rain front, submerged current, wind in the tree.
for a,b,lo,hi,g in [(4,26,175,2400,.009),(5,24,65,270,.009),(22,33,34,277,.048),(24,32,660,8800,.034),
 (31,52,110,3640,.007),(51.5,66,60,244,.029),(64,86,208,1750,.008),(94,121,240,3750,.008)]:
    t=T(b-a)
    for pan in [-.92,.92]:
        env=fade(t,0,2.5)*fade(t,b-a,b-a-2.2)*(.7+.27*np.sin(1.32*t+pan)+.11*np.sin(3.5*t))
        emit(a,g*noise(t,lo,hi)*env,pan,.085)
for at in [27.78,30.46]:
    t=T(4.32);emit(at,.143*noise(t,29,104)*np.exp(-t*1.26)*fade(t,0,.116),-.14,.45)
for _ in range(430):
    t=T(.056);emit(uniform(25.32,31.64),noise(t,1200,6770)*np.exp(-t*116)*uniform(.006,.037),uniform(-.93,.93),.13)
for at in [14.1,15.9,79.4,81.6]:
    t=T(.31);emit(at,(.092*np.sin(2*np.pi*(134-82*t)*t)+.051*noise(t,120,500))*np.exp(-t*23)*fade(t,0,.012),-.32)
for at in [19.10,33.59,115.52]:
    t=T(1.23);env=fade(t,0,.08)*fade(t,1.23,.92)*(.68+.28*np.sin(31*t)+.12*np.sin(291*t))
    emit(at,noise(t,960,5200)*.033*env,.28,.21)
for _ in range(46):
    t=T(.16);f=uniform(380,1850);emit(uniform(53.5,64.7),np.sin(tau*f*t*(1+.73*t))*np.exp(-t*39)*.034,uniform(-.87,.75),.61)
for at in [8.1,11.6,16.1,66.24,71.18,75.2,96.65,102.01,107.6,114.77]:
    pan=uniform(-.84,.84);f=uniform(1570,2520)
    for delay in [0,.24,.37]:
        t=T(.166);emit(at+delay,.013*np.sin(tau*f*t*(1.02+delay+.88*t-.96*t*t))*np.sin(np.pi*t/.166)**3,pan,.56)
bell(98.67,583,.074,4.8);bell(99.9,583,.061,4.7)
# Diffuse hall with sparse early reflections and a darker tail.
t=T(4.32)
for ch in range(2):
    ir=noise(t,120,4470)*np.exp(-1.82*t)*fade(t,.034,.131)
    ir*=.62/np.linalg.norm(ir)
    for dt,g in [(.067,.18),(.141,.136),(.236,.105),(.412,.067)]:ir[int(R*dt+ch*131)]+=g
    mix[ch]+=oaconvolve(send[ch]+send[1-ch]*.20,ir.astype('float32'))[:N]
peak=np.max(np.abs(mix));mix=.91*np.tanh(mix*(1.65/peak))
mix[:,-R*3:]*=np.linspace(1,0,R*3)**1.4
Path('build').mkdir(exist_ok=True)
write('build/sound.wav',R,(mix.T*32767).astype('int16'))
subprocess.run([imageio_ffmpeg.get_ffmpeg_exe(),'-loglevel','error','-y','-i','build/sound.wav','-codec:a','libmp3lame','-b:a','112k','build/sound.mp3'],check=True)
