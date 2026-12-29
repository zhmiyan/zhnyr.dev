"""Small Discord copy. Always post the URL for the full-quality version too."""
from pathlib import Path
import subprocess as sp
import imageio_ffmpeg as ff
exe=ff.get_ffmpeg_exe()
master=Path('dist/a-little-higher.mp4');small=Path('build/A-Little-Higher.mp4')
if not master.exists():master=Path('build/master.mp4')
assert master.is_file()
# Pin the exact source inode for the two passes if the main render is being published.
link=Path('build/pinned.mp4')
link.unlink(missing_ok=True);link.hardlink_to(master)
for i in (1,2):
    print('Pass',i,flush=True)
    args=[exe,'-v','error','-y','-threads','2','-i',str(link),'-i','build/sound.wav','-map','0:v','-vf','scale=960:540:flags=lanczos','-codec:v','libx264','-preset','medium','-threads','2','-b:v','502k','-pix_fmt','yuv420p','-g','144','-pass',str(i),'-passlogfile','build/transfer']
    if i==1:args+=['-an','-f','null','-']
    else:args+=['-map','1:a','-c:a','aac','-b:a','96k','-movflags','faststart',str(small)]
    sp.run(args,check=True)
link.unlink()
print(small,small.stat().st_size,'bytes',flush=True)
assert small.stat().st_size<10000000
frames,duration=ff.count_frames_and_secs(str(small));print(frames,duration,flush=True)
assert frames==3024 and abs(duration-126)<.05
sp.run([exe,'-xerror','-v','error','-threads','2','-i',str(small),'-map','0:v','-map','0:a','-f','null','-'],check=True)
for t in (3,10,15,21,29,38,44,54,57,62,69,78,92,100,108,113,124):
    sp.run([exe,'-v','error','-y','-ss',str(t),'-i',str(small),'-frames:v','1','-vf','scale=656:370','-q:v','5',f'build/check{t}.jpg'],check=True)
print('Discord edition fully decoded')
