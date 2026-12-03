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
VOICES = {
    "vstep-b2": {"N": "en-US-AriaNeural", "M": "en-GB-RyanNeural", "W": "en-GB-SoniaNeural"},
    "hsk4": {"N": "zh-CN-YunxiNeural", "M": "zh-CN-YunjianNeural", "W": "zh-CN-XiaoxiaoNeural"},
}
RATE = {"vstep-b2": "-4%", "hsk4": "-8%"}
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


async def build(item: dict, course: str) -> bytes:
    voices, rate = VOICES[course], RATE[course]
    parts: list[bytes] = []
    for line in item["transcript"].splitlines():
        line = line.strip()
        if not line:
            continue
        speaker, _, text = line.partition(": ")
        voice = voices.get(speaker, voices["N"])
        for attempt in range(3):
            try:
                parts.append(await speak(text, voice, rate))
                break
            except Exception as e:  # mạng chập chờn → thử lại
                if attempt == 2:
                    raise
                print(f"    thử lại ({e})")
                await asyncio.sleep(2 * (attempt + 1))
    gap = silence(parts[0], PAUSE_BETWEEN_TURNS)
    return silence(parts[0], LEAD_IN) + gap.join(parts) + silence(parts[0], 0.4)


def fingerprint(item: dict, course: str) -> str:
    key = json.dumps([item["transcript"], VOICES[course], RATE[course], PAUSE_BETWEEN_TURNS], ensure_ascii=False)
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

    made = skipped = 0
    for course, it in items:
        out = PUBLIC / it["audio"]
        fp = fingerprint(it, course)
        if not force and out.exists() and manifest.get(it["audio"]) == fp:
            skipped += 1
            continue
        print(f"  ♪ {it['audio']}")
        audio = await build(it, course)
        out.parent.mkdir(parents=True, exist_ok=True)
        out.write_bytes(audio)
        manifest[it["audio"]] = fp
        made += 1
        MANIFEST.parent.mkdir(parents=True, exist_ok=True)
        MANIFEST.write_text(json.dumps(manifest, indent=1, sort_keys=True), "utf-8")
    print(f"Xong: tạo {made} file, giữ nguyên {skipped} file.")


if __name__ == "__main__":
    asyncio.run(main())
