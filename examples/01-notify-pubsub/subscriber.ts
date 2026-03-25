import { pool } from "../../db/client";

const CHANNEL = "dev_events";

async function main(): Promise<void> {
  // LISTEN requires a dedicated connection — drizzle uses a pool
  // and releases connections, so we hold one from the shared pool.
  const client = await pool.connect();

  client.on("notification", (msg) => {
    if (msg.channel !== CHANNEL) {
      return;
    }

    const payload = msg.payload ?? "";
    try {
      console.log("[event]", JSON.parse(payload));
    } catch {
      console.log("[event-raw]", payload);
    }
  });

  await client.query(`LISTEN ${CHANNEL}`);
  console.log(`Listening on channel: ${CHANNEL}`);

  const shutdown = async () => {
    console.log("\nStopping subscriber...");
    client.release();
    await pool.end();
    process.exit(0);
  };

  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
