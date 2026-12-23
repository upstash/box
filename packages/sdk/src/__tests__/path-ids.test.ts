import { afterEach, describe, expect, it, vi } from "vitest";
import { Box, BoxError, Run } from "../client.js";
import { createTestBox, mockResponse, TEST_BOX_DATA, TEST_CONFIG } from "./helpers.js";

describe("resource IDs in request paths", () => {
  afterEach(() => vi.unstubAllGlobals());

  it.each([
    "",
    " ",
    ".",
    "..",
    "a/b",
    "a\\b",
    "a?b",
    "a#b",
    "a%b",
    "%2e",
    "a\nb",
    "a\u0000b",
    "a\u007fb",
    "x ",
  ])("rejects %j before any schedule request", async (id) => {
    const { box, fetchMock } = await createTestBox();
    fetchMock.mockClear();
    await expect(box.schedule.get(id)).rejects.toThrow(BoxError);
    await expect(box.schedule.update(id, { timeout: 0 })).rejects.toThrow(BoxError);
    await expect(box.schedule.pause(id)).rejects.toThrow(BoxError);
    await expect(box.schedule.resume(id)).rejects.toThrow(BoxError);
    await expect(box.schedule.delete(id)).rejects.toThrow(BoxError);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("rejects an invalid box ID returned by the API before polling or creating a handle", async () => {
    const data = { ...TEST_BOX_DATA, id: "a/b" };
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(mockResponse(data))
      .mockResolvedValueOnce(mockResponse({ ...data, status: "creating" }));
    vi.stubGlobal("fetch", fetchMock);
    await expect(Box.get("test", TEST_CONFIG)).rejects.toThrow("Invalid resource ID");
    await expect(Box.create(TEST_CONFIG)).rejects.toThrow("Invalid resource ID");
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("rejects invalid IDs in resource lookups and handles", async () => {
    const { box, fetchMock } = await createTestBox();
    fetchMock.mockClear();
    const id = "a/b";
    await expect(Box.get(id, TEST_CONFIG)).rejects.toThrow(BoxError);
    await expect(Box.getByName(id, TEST_CONFIG)).rejects.toThrow(BoxError);
    await expect(box.deleteSnapshot(id)).rejects.toThrow(BoxError);
    await expect(box.browser.recordings.get(id)).rejects.toThrow(BoxError);
    await expect(box.browser.recordings.download(id)).rejects.toThrow(BoxError);
    expect(() => box.browser.getTab(id)).toThrow(BoxError);
    await expect(new Run(box, "command", id).cancel()).rejects.toThrow(BoxError);
    await expect(box.skills.remove("owner/../skill")).rejects.toThrow(BoxError);
    await expect(box.deletePublicURL(".." as unknown as number)).rejects.toThrow(BoxError);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
