"""Stream the same Wasm cut without a browser through H.264 + AAC."""
import subprocess as sp
from pathlib import Path
import imageio_ffmpeg as ff
Path('dist').mkdir(exist_ok=True)
output=Path('dist/a-little-higher.mp4')
tmp=Path('build/master.mp4')
with sp.Popen(['node','export.cjs','--video'],stdout=sp.PIPE) as movie:
    proc=sp.Popen([ff.get_ffmpeg_exe(),'-v','error','-y','-f','rawvideo','-pix_fmt','rgba','-s','1440x810','-r','24','-i','pipe:0','-i','build/sound.wav','-map','0:v','-map','1:a','-c:v','libx264','-pix_fmt','yuv420p','-preset','veryfast','-threads','2','-crf','16','-g','72','-c:a','aac','-b:a','160k','-movflags','+faststart','-metadata','title=A Little Higher','-metadata','artist=Sapphire',str(tmp)],stdin=movie.stdout)
    assert movie.stdout is not None
    movie.stdout.close()
    if proc.wait() or movie.wait():raise SystemExit('render failed')
print('Encoded frames',ff.count_frames_and_secs(str(tmp)),flush=True)
assert ff.count_frames_and_secs(str(tmp))[0]==3024
sp.run([ff.get_ffmpeg_exe(),'-v','error','-xerror','-i',str(tmp),'-map','0:a','-map','0:v','-f','null','-'],check=True)
tmp.replace(output)
print(output,output.stat().st_size,'bytes')
