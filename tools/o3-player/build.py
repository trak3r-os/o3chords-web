"""Build the pinned o3Chords host target for Pages or native parity checks."""
import os
from pathlib import Path
import re
import shutil
import subprocess
import sys
import tempfile

PIN = 'd9a0fada9487232f20140d03f3ffb2ed51e30ef6'
here = Path(__file__).resolve().parent
src = Path(sys.argv[1]).resolve()
git = ['git', '-C', src]
if (subprocess.check_output(git+['rev-parse', 'HEAD']).decode().strip() != PIN or
        subprocess.check_output(git+['status', '--porcelain', '--', 'src', 'test', 'LICENSE'])):
    sys.exit('Expected clean esp-o3Chords ' + PIN)


def patch(file, old, new):
    data = file.read_text()
    if data.count(old) != 1:
        sys.exit('Check HAL hook in ' + str(file))
    file.write_text(data.replace(old, new))


with tempfile.TemporaryDirectory() as tmp:
    stubs = Path(tmp)/'stubs'
    shutil.copytree(src/'test/stubs', stubs)
    patch(stubs/'midi_stubs.cpp', 'namespace midi {',
          'extern bool captureMessage(const uint8_t*, size_t);\nnamespace midi {')
    patch(stubs/'midi_stubs.cpp', 'UsbDeviceMidi::write_message(const uint8_t*, size_t) { return true; }',
          'UsbDeviceMidi::write_message(const uint8_t* p, size_t n) { return captureMessage(p,n); }')
    patch(stubs/'esp_random.h', 'static_cast<uint32_t>(rand())', 'host_random()')
    patch(stubs/'esp_random.h', '#pragma once', '#pragma once\nextern unsigned int host_random();')
    cmake = (src/'test/CMakeLists.txt').read_text().split('set(STUB_SOURCES')[1].split('add_library(o3_host')[0]
    roots = {'STUB_DIR': stubs, 'SRC_DIR': src/'src'}
    files = [roots[k]/f for k, f in re.findall(r'\$\{(STUB_DIR|SRC_DIR)\}/([\w/]+\.cpp)', cmake)]
    if len(sys.argv) == 3:
        cmd = ['g++', '-shared', '-fPIC', '-O2', '-o', sys.argv[2]]
    else:
        cmd = [os.getenv('ZIG', 'zig'), 'c++', '-target', 'wasm32-wasi', '-mexec-model=reactor',
               '-include', here/'single_thread.h', '-Os', '-flto', '-s', '-o', here.parents[1]/'o3chords/player/controller.wasm']
    subprocess.run(cmd + ['-std=c++17', '-DNATIVE_TEST=1', '-fno-exceptions', '-fno-rtti',
                          '-I', stubs, '-I', src/'test/tools', '-I', src/'src',
                          here/'bridge.cpp', *files], check=True)
    if len(sys.argv) == 2:
        (here.parents[1]/'o3chords/player/controller.wasm').chmod(0o644)
