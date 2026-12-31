---
"@upstash/box": patch
---

Keep the server's message when an error event in `exec.stream` or `exec.streamCode` reaches the client in more than one network read. It was replaced with "Stream error". Output received before the error is no longer dropped.
