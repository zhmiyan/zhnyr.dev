from pathlib import Path
import subprocess,sys,os
os.chdir(Path(__file__).parent)
Path('build').mkdir(exist_ok=True)
subprocess.run([sys.executable, '-m', 'ziglang', 'c++','-target','wasm32-freestanding', '-std=c++17','-O3','-ffast-math','-nostdlib','-rdynamic','-fno-exceptions','-fno-rtti','-Wl,--no-entry','-Wl,--export-memory','-Wl,--strip-all','src/tide.cpp','-o','build/tide.wasm'],check=True)
