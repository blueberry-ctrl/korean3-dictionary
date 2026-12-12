#!/usr/bin/env python3
"""드라이브에서 내려받은 인트로/배경 음악을 웹용 MP3로 변환하고,
선택적으로 단독 HTML 미리보기의 BGM 데이터를 동기화합니다.

사용법:
  python3 scripts/processAudioAssets.py
  python3 scripts/processAudioAssets.py --sync-preview /path/to/korean3_dictionary_game.html
"""
import argparse
import base64
import json
import os
import subprocess
import tempfile

ROOT_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
OUT_DIR = os.path.join(ROOT_DIR, 'src', 'assets', 'audio')
DEFAULT_RAW_DIR = (
    '/home/antigravity/.gemini/jetski/brain/v1/default/'
    'jetski_remote_agents_3p_devbox/652ddd7c-6e5f-481e-b939-7af251399aa1/scratch/audio_raw'
)


def probe_duration_sec(src_path: str) -> float:
    res = subprocess.run(
        [
            'ffprobe',
            '-v',
            'error',
            '-show_entries',
            'format=duration',
            '-of',
            'default=noprint_wrappers=1:nokey=1',
            src_path,
        ],
        capture_output=True,
        text=True,
        check=True,
    )
    return float(res.stdout.strip())


def transcode_mp3(
    src_path: str,
    dest_path: str,
    bitrate: str,
    sample_rate: int,
    channels: int | None = None,
) -> None:
    cmd = [
        'ffmpeg',
        '-y',
        '-i',
        src_path,
        '-vn',
        '-acodec',
        'libmp3lame',
        '-b:a',
        bitrate,
        '-ar',
        str(sample_rate),
    ]
    if channels is not None:
        cmd.extend(['-ac', str(channels)])
    cmd.append(dest_path)
    subprocess.run(cmd, capture_output=True, text=True, check=True)


def encode_mp3_data_uri(
    src_path: str,
    bitrate: str,
    sample_rate: int,
    channels: int | None = None,
) -> tuple[str, int]:
    with tempfile.NamedTemporaryFile(suffix='.mp3') as tf:
        transcode_mp3(src_path, tf.name, bitrate, sample_rate, channels)
        with open(tf.name, 'rb') as f:
            raw_bytes = f.read()
    b64 = base64.b64encode(raw_bytes).decode('ascii')
    return f'data:audio/mpeg;base64,{b64}', len(raw_bytes)


def sync_html_preview(
    html_path: str,
    intro_src: str,
    game_src: str,
    combined_duration: float,
) -> None:
    if combined_duration > 300:
        bitrate, sample_rate, channels = '48k', 24000, 1
    else:
        bitrate, sample_rate, channels = '64k', 32000, None

    intro_uri, intro_bytes = encode_mp3_data_uri(intro_src, bitrate, sample_rate, channels)
    game_uri, game_bytes = encode_mp3_data_uri(game_src, bitrate, sample_rate, channels)

    bgm_map = {'intro': intro_uri, 'game': game_uri}
    new_line = f'    const BGM = {json.dumps(bgm_map, ensure_ascii=False)};\n'

    with open(html_path, 'r', encoding='utf-8') as f:
        lines = f.readlines()

    replaced = False
    for idx, line in enumerate(lines):
        if line.lstrip().startswith('const BGM = '):
            lines[idx] = new_line
            replaced = True
            break

    if not replaced:
        inserted = False
        for idx, line in enumerate(lines):
            if line.lstrip().startswith('const IMGS = '):
                lines.insert(idx + 1, new_line)
                inserted = True
                break
        if not inserted:
            raise RuntimeError(f'{html_path}에서 const BGM = 또는 const IMGS = 라인을 찾지 못했습니다.')

    with open(html_path, 'w', encoding='utf-8') as f:
        f.writelines(lines)

    ch_label = f'{channels}ch' if channels else 'stereo'
    print(
        f'Synced BGM into {html_path} ({bitrate}, {sample_rate}Hz, {ch_label}; '
        f'intro={intro_bytes / 1024:.1f}KB, game={game_bytes / 1024:.1f}KB)'
    )


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument('--raw-dir', default=DEFAULT_RAW_DIR)
    parser.add_argument('--sync-preview', default='')
    args = parser.parse_args()

    intro_src = os.path.join(args.raw_dir, 'intro_raw.mp3')
    game_src = os.path.join(args.raw_dir, 'game_raw.mp4')
    for path in (intro_src, game_src):
        if not os.path.exists(path):
            raise FileNotFoundError(f'원본 오디오/영상 파일을 찾을 수 없습니다: {path}')

    intro_dur = probe_duration_sec(intro_src)
    game_dur = probe_duration_sec(game_src)
    combined_dur = intro_dur + game_dur

    os.makedirs(OUT_DIR, exist_ok=True)
    intro_out = os.path.join(OUT_DIR, 'intro_bgm.mp3')
    game_out = os.path.join(OUT_DIR, 'game_bgm.mp3')

    transcode_mp3(intro_src, intro_out, bitrate='96k', sample_rate=44100)
    transcode_mp3(game_src, game_out, bitrate='96k', sample_rate=44100)

    print(
        f'Saved intro_bgm.mp3 ({os.path.getsize(intro_out) / 1024:.1f}KB, {intro_dur:.1f}s) <- intro_raw.mp3'
    )
    print(
        f'Saved game_bgm.mp3 ({os.path.getsize(game_out) / 1024:.1f}KB, {game_dur:.1f}s) <- game_raw.mp4'
    )

    if args.sync_preview:
        sync_html_preview(args.sync_preview, intro_src, game_src, combined_dur)


if __name__ == '__main__':
    main()
