"""Offline only: python tools/render-listening.py <Kokoro-v1.0 directory>.
Requires kokoro-onnx 0.7.0, onnxruntime, numpy, ffmpeg. No model download.
"""
from pathlib import Path
import hashlib
import json
import re
import subprocess
import sys
import numpy as np
import onnxruntime as ort
from kokoro_onnx import Kokoro

ROOT = Path(__file__).resolve().parents[1]
MODEL = Path(sys.argv[1])
VOICE = 'af_heart'
opts = ort.SessionOptions()
opts.intra_op_num_threads = 3
opts.inter_op_num_threads = 1
session = ort.InferenceSession(str(MODEL / 'kokoro-v1.0.onnx'), opts,
                               providers=['CPUExecutionProvider'])
engine = Kokoro.from_session(session, str(MODEL / 'voices-v1.0.bin'))
lines = json.loads(subprocess.check_output(['node', 'tools/listening-lines.cjs'], cwd=ROOT))


def render(text):
    # Keep punctuation and words, allow time for the listener to separate clauses.
    parts = re.split(r'(?<=[.!?])\s+', text)
    chunks = []
    for part in parts:
        speed = .84 if part.endswith('!') else .81 if part.endswith('?') else .80
        # eSpeak's default for these homographs is the noun/adjective.
        # In these cues 'lives' is a present-tense verb and 'close' a command.
        word = re.fullmatch(r"[a-z]+(?:'[a-z]+)?", part)
        phones = engine.tokenizer.phonemize(part + '.' if word else part, 'en-us')
        if part in ('live', 'lives'):
            phones = phones.replace('lˈaɪv', 'lˈɪv')  # verbs: live in, lives in
        if part in ('i', 'write', 'see', 'sun'):
            speed = .78  # separate takes for homophones of eye, right, sea, son
        if re.search(r'\blives (near|at|by|in)\b', part):
            phones = phones.replace('lˈaɪvz', 'lˈɪvz')
        if part in ('Close your eyes.', 'Close the door.'):
            phones = phones.replace('klˈoʊs', 'klˈoʊz')
        if 'thirteen' in part:
            phones = phones.replace('θˈɜːtiːn', 'θˌɜːɹtˈiːn')
        samples, rate = engine.create(phones, voice=VOICE, speed=speed, is_phonemes=True)
        if rate != 24000 or not np.isfinite(samples).all() or np.max(abs(samples)) < .025:
            raise ValueError('Empty audio: ' + part)
        if chunks:
            chunks.append(np.zeros(round(.36 * rate), dtype='f'))
        chunks.append(samples)
    pcm = np.concatenate(chunks).astype('<f4')
    if not .20 < len(pcm) / rate < 15:
        raise ValueError('Unexpected length: ' + text)
    return subprocess.run([
        'ffmpeg', '-loglevel', 'error', '-f', 'f32le', '-ar', str(rate), '-ac', '1',
        '-i', 'pipe:0', '-af', 'loudnorm=I=-18:TP=-2:LRA=7,adelay=70,apad=pad_dur=0.22',
        '-ar', '24000', '-codec:a', 'libmp3lame', '-b:a', '96k', '-f', 'mp3', 'pipe:1',
    ], input=pcm.tobytes(), stdout=subprocess.PIPE, check=True).stdout


for section, folder, manifest in [
    ('public', 'training/audio', 'training/listening/tracks.js'),
    ('local', 'tools/course-audio', 'tools/course-tracks.js'),
]:
    directory = ROOT / folder
    directory.mkdir(exist_ok=True)
    path = ROOT / manifest
    tracks = {}
    if path.exists() and '--all' not in sys.argv:
        previous = json.loads(path.read_text().split('/* tracks */')[1])
    else:
        previous = {}
    for i, line in enumerate(lines[section], 1):
        if line in previous and line not in sys.argv[2:] and (ROOT / previous[line]).is_file():
            tracks[line] = previous[line]
            continue
        audio = render(line)
        if len(audio) < 3500:
            raise ValueError('Short MP3: ' + line)
        name = hashlib.sha256(audio).hexdigest()[:16] + '.mp3'
        (directory / name).write_bytes(audio)
        tracks[line] = folder + '/' + name
        print(section, i, name, len(audio), line, flush=True)
    payload = json.dumps(tracks, ensure_ascii=False, indent=2, sort_keys=True)
    intro = ('window.ListeningTracks=' if section == 'public'
             else 'Object.assign(window.ListeningTracks,')
    outro = ';' if section == 'public' else ');'
    path.write_text('// Kokoro v1.0 · en-US · ' + VOICE + ' · tools/render-listening.py\n' +
                    intro + '/* tracks */' + payload + '/* tracks */' + outro + '\n')
    print(section, 'ready', len(tracks), flush=True)
