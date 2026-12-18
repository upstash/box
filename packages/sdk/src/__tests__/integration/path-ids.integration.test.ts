import { once } from "node:events";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { expect, it } from "vitest";
import { Box, BoxError } from "../../index.js";

it("keeps schedule requests on their intended route using real fetch", async () => {
  const requests: string[] = [];
  const server = createServer((req, res) => {
    requests.push(`${req.method} ${req.url}`);
    res.end(JSON.stringify({ id: "box-1" }));
  });
  server.listen(0, "127.0.0.1");
  try {
    await once(server, "listening");
    const { port } = server.address() as AddressInfo;
    const box = await Box.getByName("test box", {
      apiKey: "local-test",
      baseUrl: `http://127.0.0.1:${port}`,
    });
    await expect(box.schedule.get("..")).rejects.toThrow(BoxError);
    await expect(box.schedule.delete("a/b")).rejects.toThrow(BoxError);
    await box.schedule.get("sched_v1.2-3");
    expect(requests).toEqual([
      "GET /v2/box/test%20box",
      "GET /v2/box/box-1/schedules/sched_v1.2-3",
    ]);
  } finally {
    server.close();
  }
});
