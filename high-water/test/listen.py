from pathlib import Path
import subprocess
import imageio_ffmpeg as ff
import numpy as np
track=Path('build/sound.mp3')
assert track.is_file(), 'No soundtrack to sync with the cut'
y=np.frombuffer(subprocess.check_output([ff.get_ffmpeg_exe(),'-loglevel','error','-i',str(track),'-ac','2','-ar','32000','-f','f32le','-']),dtype='float32').reshape(-1,2)
assert abs(len(y)/32000-126)<.05 and np.isfinite(y).all()
assert .25<np.max(np.abs(y))<.995
rms=lambda s:float(np.sqrt(np.mean(s*s)))
assert rms(y[:,0]-y[:,1])>.002
for a,b in [(0,25.5),(25.5,32),(32,54.5),(54.5,87.5),(87.5,102),(102,126)]:
    v=y[int(32000*a):int(32000*b)]
    print(a,b,round(20*np.log10(rms(v)),1),'dB RMS',round(np.max(np.abs(v)),3),'peak')
    assert .007<rms(v)<.25
assert rms(y[-3000:])<.003
print('Decoded audio duration',len(y)/32000,'s; headroom, stereo, all movements and fade OK')
