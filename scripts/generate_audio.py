"""
Tạo audio cho bài Nghe từ transcript (plan.md 8.1 — TTS lúc soạn nội dung).

- Quét mọi câu dạng listening_group trong content/**.json
- Mỗi dòng transcript "M: …" / "W: …" / "N: …" đọc bằng một giọng riêng (edge-tts, miễn phí)
- Ghép các lượt lời, chèn khoảng lặng giữa các lượt → public/<audio>.mp3
- Chỉ tạo lại file khi transcript thay đổi (lưu dấu vân tay trong public/audio/manifest.json)

Cài: python -m pip install --user edge-tts
Chạy: python scripts/generate_audio.py            (chỉ tạo file mới/thay đổi)
      python scripts/generate_audio.py --force    (tạo lại tất cả)
"""

import asyncio
import hashlib
import json
import sys
from pathlib import Path

import edge_tts

ROOT = Path(__file__).resolve().parent.parent
CONTENT = ROOT / "content"
PUBLIC = ROOT / "public"
MANIFEST = PUBLIC / "audio" / "manifest.json"

# Giọng theo khóa & người nói (giọng neural miễn phí của Microsoft Edge)
# Mỗi khóa có một hay nhiều bộ giọng. Bộ "" ghi đúng đường dẫn trong nội dung; bộ khác ghi vào thư mục con
# cùng tên (người học chọn trong Cài đặt — id phải khớp src/lib/audio/voices.ts).
VOICE_SETS = {
    "vstep-b2": {
        "": {"N": "en-US-EmmaMultilingualNeural", "M": "en-US-AndrewMultilingualNeural", "W": "en-US-AvaMultilingualNeural"},
        "b": {"N": "en-US-AvaMultilingualNeural", "M": "en-US-BrianMultilingualNeural", "W": "en-US-EmmaMultilingualNeural"},
        "c": {"N": "en-GB-SoniaNeural", "M": "en-GB-ThomasNeural", "W": "en-GB-LibbyNeural"},
        "d": {"N": "en-US-AriaNeural", "M": "en-US-GuyNeural", "W": "en-US-JennyNeural"},
        "e": {"N": "en-US-AriaNeural", "M": "en-US-ChristopherNeural", "W": "en-US-MichelleNeural"},
    },
    # tiếng Trung đại lục chỉ có 2 giọng nữ chuẩn (Xiaoxiao, Xiaoyi) nên các bộ có giọng trùng nhau
    "hsk4": {
        "": {"N": "zh-CN-YunxiNeural", "M": "zh-CN-YunjianNeural", "W": "zh-CN-XiaoxiaoNeural"},
        "b": {"N": "zh-CN-YunyangNeural", "M": "zh-CN-YunxiNeural", "W": "zh-CN-XiaoyiNeural"},
        "c": {"N": "zh-CN-XiaoxiaoNeural", "M": "zh-CN-YunyangNeural", "W": "zh-CN-XiaoyiNeural"},
        "d": {"N": "zh-CN-XiaoyiNeural", "M": "zh-CN-YunjianNeural", "W": "zh-CN-XiaoxiaoNeural"},
        "e": {"N": "zh-CN-YunyangNeural", "M": "zh-CN-YunxiaNeural", "W": "zh-CN-XiaoxiaoNeural"},
    },
}
RATE = {"vstep-b2": "-12%", "hsk4": "-8%"}
PAUSE_BETWEEN_TURNS = 0.7  # giây
LEAD_IN = 0.6  # giây im lặng đầu bài


def find_listening(obj, out):
    if isinstance(obj, dict):
        if obj.get("type") == "listening_group" and "audio" in obj and "transcript" in obj:
            out.append(obj)
        elif obj.get("type") == "repeat_after" and "audio" in obj and "text" in obj:
            out.append({"audio": obj["audio"], "transcript": f"W: {obj['text']}"})  # câu nghe rồi nhắc lại (thi nói)
        for v in obj.values():
            find_listening(v, out)
    elif isinstance(obj, list):
        for v in obj:
            find_listening(v, out)


def silence(sample: bytes, seconds: float) -> bytes:
    """Khung MP3 im lặng cùng định dạng với `sample` (MPEG-2 Layer III 24 kHz 48 kbps của edge-tts)."""
    i = next(k for k in range(len(sample) - 1) if sample[k] == 0xFF and (sample[k + 1] & 0xE0) == 0xE0)
    header = bytearray(sample[i : i + 4])
    header[2] &= 0xFD  # bỏ bit padding
    version_bits = (header[1] >> 3) & 0b11  # 3 = MPEG-1, 2 = MPEG-2, 0 = MPEG-2.5
    bitrate_idx = header[2] >> 4
    sr_idx = (header[2] >> 2) & 0b11
    if version_bits == 3:
        bitrates = [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320]
        rates = [44100, 48000, 32000]
        coef, samples = 144, 1152
    else:
        bitrates = [0, 8, 16, 24, 32, 40, 48, 56, 64, 80, 96, 112, 128, 144, 160]
        rates = [22050, 24000, 16000] if version_bits == 2 else [11025, 12000, 8000]
        coef, samples = 72, 576
    bitrate, sr = bitrates[bitrate_idx] * 1000, rates[sr_idx]
    frame_len = coef * bitrate // sr
    frame = bytes(header) + bytes(frame_len - 4)
    n = max(1, round(seconds * sr / samples))
    return frame * n


async def speak(text: str, voice: str, rate: str) -> bytes:
    data = bytearray()
    async for chunk in edge_tts.Communicate(text, voice, rate=rate).stream():
        if chunk["type"] == "audio":
            data.extend(chunk["data"])
    if not data:
        raise RuntimeError(f"TTS rỗng cho: {text[:40]}")
    return bytes(data)


async def build(item: dict, course: str, voices: dict) -> bytes:
    rate = RATE[course]
    parts: list[bytes] = []
    for line in item["transcript"].splitlines():
        line = line.strip()
        if not line:
            continue
        speaker, _, text = line.partition(": ")
        voice = voices.get(speaker, voices["N"])
        for attempt in range(5):
            try:
                parts.append(await speak(text, voice, rate))
                break
            except Exception as e:  # mạng chập chờn → thử lại
                if attempt == 4:
                    raise
                print(f"    thử lại ({e})")
                await asyncio.sleep(2 * (attempt + 1))
    gap = silence(parts[0], PAUSE_BETWEEN_TURNS)
    return silence(parts[0], LEAD_IN) + gap.join(parts) + silence(parts[0], 0.4)


def fingerprint(item: dict, course: str, voices: dict) -> str:
    key = json.dumps([item["transcript"], voices, RATE[course], PAUSE_BETWEEN_TURNS], ensure_ascii=False)
    return hashlib.sha256(key.encode()).hexdigest()[:16]


async def main():
    force = "--force" in sys.argv
    manifest = json.loads(MANIFEST.read_text("utf-8")) if MANIFEST.exists() else {}
    items: list[tuple[str, dict]] = []
    for course_dir in sorted(p for p in CONTENT.iterdir() if p.is_dir()):
        found: list[dict] = []
        for f in sorted(course_dir.rglob("*.json")):
            find_listening(json.loads(f.read_text("utf-8")), found)
        items += [(course_dir.name, it) for it in found]

    jobs: list[tuple[str, dict, str, dict]] = []  # (khóa, bài, đường dẫn xuất, bộ giọng)
    for course, it in items:
        folder, _, name = it["audio"].rpartition("/")
        for set_id, voices in VOICE_SETS[course].items():
            path = f"{folder}/{set_id}/{name}" if set_id else it["audio"]
            jobs.append((course, it, path, voices))

    made = skipped = 0
    limit = asyncio.Semaphore(4)

    async def run(course: str, it: dict, path: str, voices: dict):
        nonlocal made, skipped
        out = PUBLIC / path
        fp = fingerprint(it, course, voices)
        if not force and out.exists() and manifest.get(path) == fp:
            skipped += 1
            return
        async with limit:
            audio = await build(it, course, voices)
        print(f"  ♪ {path}", flush=True)
        out.parent.mkdir(parents=True, exist_ok=True)
        out.write_bytes(audio)
        manifest[path] = fp
        made += 1
        MANIFEST.parent.mkdir(parents=True, exist_ok=True)
        MANIFEST.write_text(json.dumps(manifest, indent=1, sort_keys=True), "utf-8")

    results = await asyncio.gather(*(run(*j) for j in jobs), return_exceptions=True)
    failed = [(j[2], r) for j, r in zip(jobs, results) if isinstance(r, BaseException)]
    for path, err in failed:
        print(f"  LỖI {path}: {err}")
    print(f"Xong: tạo {made} file, giữ nguyên {skipped} file, lỗi {len(failed)}.")
    if failed:
        sys.exit(1)


if __name__ == "__main__":
    asyncio.run(main())
