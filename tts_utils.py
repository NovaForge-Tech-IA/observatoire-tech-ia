"""Synthèse vocale segmentée avec reprise et assemblage FFmpeg."""
from __future__ import annotations

import asyncio
import re
import tempfile
from pathlib import Path


def decouper_texte_narration(text: str, max_chars: int = 2800) -> list[str]:
    """Découpe la narration en segments courts sans couper les mots."""
    words = re.findall(r"\S+", text)
    chunks, current = [], ""
    for word in words:
        candidate = f"{current} {word}".strip()
        if len(candidate) > max_chars and current:
            chunks.append(current)
            current = word
        else:
            current = candidate
    if current:
        chunks.append(current)
    return chunks


async def generer_audio_par_segments(
    text: str,
    output_path: Path,
    voice: str = "fr-FR-RemyMultilingualNeural",
) -> None:
    """Génère les segments TTS séparément puis les assemble en un seul MP3."""
    import aiohttp
    import edge_tts

    chunks = decouper_texte_narration(text)
    if not chunks:
        raise RuntimeError("La narration est vide.")

    output_path = Path(output_path)
    output_path.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(prefix="documentaire-tts-") as temp_dir:
        temp = Path(temp_dir)
        parts = []
        for index, chunk in enumerate(chunks):
            part = temp / f"part-{index:03d}.mp3"
            last_error = None
            for attempt in range(2):
                try:
                    await asyncio.wait_for(
                        edge_tts.Communicate(
                            chunk, voice, rate="-5%", pitch="+0Hz", volume="+0%"
                        ).save(str(part)),
                        timeout=90,
                    )
                    if part.is_file() and part.stat().st_size >= 500:
                        last_error = None
                        break
                    last_error = RuntimeError("Segment audio vide ou trop petit.")
                except (TimeoutError, OSError, RuntimeError, aiohttp.ClientError) as exc:
                    last_error = exc
                    if attempt == 0:
                        await asyncio.sleep(2)
            if last_error is not None:
                raise RuntimeError(
                    f"Échec TTS au segment {index + 1}/{len(chunks)} après une nouvelle tentative."
                ) from last_error
            parts.append(part)

        concat_file = temp / "concat.txt"
        concat_file.write_text(
            "".join(f"file '{part.as_posix()}'\n" for part in parts),
            encoding="utf-8",
        )
        process = await asyncio.create_subprocess_exec(
            "ffmpeg", "-hide_banner", "-loglevel", "error", "-y",
            "-f", "concat", "-safe", "0", "-i", str(concat_file),
            "-c", "copy", str(output_path),
            stdout=asyncio.subprocess.PIPE,
            stderr=asyncio.subprocess.PIPE,
        )
        try:
            _stdout, stderr = await asyncio.wait_for(process.communicate(), timeout=120)
        except TimeoutError as exc:
            process.kill()
            await process.wait()
            raise RuntimeError("Assemblage audio interrompu après 120 secondes.") from exc
        if process.returncode != 0:
            detail = stderr.decode("utf-8", errors="replace")[-500:]
            raise RuntimeError("Assemblage des segments audio impossible : " + detail)

    if not output_path.is_file() or output_path.stat().st_size < 1000:
        raise RuntimeError("Le fichier audio final n'a pas été créé correctement.")
