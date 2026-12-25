# DO NOT EDIT — generated from upstash_box/_async/ by scripts/generate_sync.py.
# Edit the async source and re-run the generator. Hand-written sync code that
# can't be generated cleanly belongs in upstash_box/_sync/_fallbacks.py.
"""Generated synchronous client — DO NOT EDIT.

Produced from upstash_box/_async/ by scripts/generate_sync.py. Edit the async
source and re-run the generator."""

from __future__ import annotations

import codecs
import json
import re
from typing import Any, Iterator, List, Tuple

import httpx

from ..errors import BoxError
from ..types import ExecExitChunk, ExecOutputChunk, ExecStreamChunk

_ANSI_RE = re.compile(r"\x1b\[[0-9;]*[A-Za-z]")
_SPINNER_RE = re.compile(r"^[\\|/\-\s]*")

_EXEC_EVENT_PREFIXES = ("event: exit\n", "event: error\n")
_EXEC_DATA_LINE_RE = re.compile(r"^data:\s*.+\n", re.MULTILINE)


def iter_sse_events(response: httpx.Response) -> Iterator[Tuple[str, str]]:
    """Yield ``(event_type, data)`` pairs from a Box SSE run-stream response.

    Mirrors the JS parser: strips ANSI escapes and leading spinner characters,
    and flushes a trailing event when the buffer drains.
    """
    decoder = codecs.getincrementaldecoder("utf-8")("replace")
    buffer = ""
    event_type = ""
    event_data = ""

    for value in response.iter_bytes():
        chunk = _ANSI_RE.sub("", decoder.decode(value))
        buffer += chunk

        lines = buffer.split("\n")
        buffer = lines.pop() if lines else ""

        for line in lines:
            line = line.rstrip("\r")
            line = _SPINNER_RE.sub("", line)
            if line.startswith("event: "):
                event_type = line[7:].strip()
            elif line.startswith("data: "):
                event_data = line[6:]
            elif line.strip() == "" and event_type and event_data:
                yield (event_type, event_data)
                event_type = ""
                event_data = ""

        if event_type and event_data and buffer.strip() == "":
            yield (event_type, event_data)
            event_type = ""
            event_data = ""

    if event_type and event_data:
        yield (event_type, event_data)


def _safe_exec_output_length(buffer: str) -> int:
    max_prefix = max(len(p) for p in _EXEC_EVENT_PREFIXES)
    max_suffix = min(len(buffer), max_prefix - 1)
    for length in range(max_suffix, 0, -1):
        suffix = buffer[-length:]
        if any(p.startswith(suffix) for p in _EXEC_EVENT_PREFIXES):
            return len(buffer) - length
    return len(buffer)


def _parse_exit_data(after: str) -> ExecExitChunk:
    match = re.search(r"^data:\s*(.+)", after, re.MULTILINE)
    if match:
        try:
            parsed = json.loads(match.group(1))
            return ExecExitChunk(
                exit_code=parsed.get("exit_code", 0), cpu_ns=parsed.get("cpu_ns", 0)
            )
        except Exception:
            return ExecExitChunk(exit_code=0, cpu_ns=0)
    return ExecExitChunk(exit_code=0, cpu_ns=0)


def _raise_exec_error(after: str) -> None:
    match = re.search(r"^data:\s*(.+)", after, re.MULTILINE)
    if match:
        try:
            parsed = json.loads(match.group(1))
        except Exception:
            raise BoxError("Stream error") from None
        raise BoxError(parsed.get("error") or "Stream error")
    raise BoxError("Stream error")


def _flush_exec_buffer(buffer: str) -> List[ExecStreamChunk]:
    err_idx = buffer.find("event: error\n")
    if err_idx != -1:
        _raise_exec_error(buffer[err_idx + len("event: error\n") :])

    exit_idx = buffer.find("event: exit\n")
    out: List[ExecStreamChunk] = []
    if exit_idx != -1:
        if exit_idx > 0:
            out.append(ExecOutputChunk(data=buffer[:exit_idx]))
        out.append(_parse_exit_data(buffer[exit_idx + len("event: exit\n") :]))
    else:
        out.append(ExecOutputChunk(data=buffer))
    return out


def iter_exec_stream(response: httpx.Response) -> Iterator[ExecStreamChunk]:
    """Yield ``ExecStreamChunk`` values from an exec/code-stream response."""
    decoder = codecs.getincrementaldecoder("utf-8")("replace")
    buffer = ""

    for value in response.iter_bytes():
        buffer += decoder.decode(value)

        # The marker and its payload can land in separate network reads. Both
        # branches yield the raw output before the marker, keep the marker at the
        # head of the buffer, and wait for the complete payload line: acting on
        # the marker alone would report exit code 0 for a command that failed,
        # and a generic message for an error.
        err_idx = buffer.find("event: error\n")
        if err_idx != -1:
            if err_idx > 0:
                yield ExecOutputChunk(data=buffer[:err_idx])
                buffer = buffer[err_idx:]
            if _EXEC_DATA_LINE_RE.search(buffer):
                _raise_exec_error(buffer[len("event: error\n") :])
            continue

        exit_idx = buffer.find("event: exit\n")
        if exit_idx == -1:
            out_len = _safe_exec_output_length(buffer)
            if out_len > 0:
                yield ExecOutputChunk(data=buffer[:out_len])
                buffer = buffer[out_len:]
            continue

        if exit_idx > 0:
            yield ExecOutputChunk(data=buffer[:exit_idx])
            buffer = buffer[exit_idx:]
        if not _EXEC_DATA_LINE_RE.search(buffer):
            continue
        yield _parse_exit_data(buffer[len("event: exit\n") :])
        return

    if buffer:
        for chunk in _flush_exec_buffer(buffer):
            yield chunk


def parse_done_data(data: Any) -> dict:  # pragma: no cover - trivial passthrough
    return data
