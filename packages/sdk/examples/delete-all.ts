import { Box } from "@upstash/box";

const boxes = await Box.list({
  apiKey: process.env.UPSTASH_BOX_API_KEY!,
  baseUrl: process.env.UPSTASH_BOX_BASE_URL,
});

const active = boxes.filter((b) => b.status !== "deleted");
console.log(`Found ${active.length} active box(es)`);

for (const box of active) {
  console.log(`Deleting ${box.id} (status: ${box.status})`);
  try {
    await Box.delete({
      apiKey: process.env.UPSTASH_BOX_API_KEY!,
      baseUrl: process.env.UPSTASH_BOX_BASE_URL,
      boxIds: box.id,
    });
    console.log(`  Deleted ${box.id}`);
  } catch (error) {
    console.error(`  Failed to delete ${box.id}: ${error}`);
  }
}

console.log("Done");
