import { and, eq, sql } from "drizzle-orm";
import { closeDb } from "../../db/client";
import { db } from "../../db/drizzle";
import { developers, developerStacks, stacks } from "../../db/schema/00-core";
import { developerLocations, hackathons } from "../../db/schema/05-geo";

const HACKATHON_NAME = "Hack the Milan 2026";
const RADIUS_METERS = 150_000;

async function main(): Promise<void> {
  console.log(
    `\nDevelopers within ${RADIUS_METERS / 1000}km of ${HACKATHON_NAME}:`,
  );
  const nearby = await db
    .select({
      developer: developers.name,
      homeCity: developers.homeCity,
      hackathon: hackathons.name,
      distanceKm: sql<number>`round((ST_Distance(${developerLocations.location}, ${hackathons.location}) / 1000)::numeric, 2)`,
    })
    .from(developerLocations)
    .innerJoin(developers, eq(developers.id, developerLocations.developerId))
    .innerJoin(hackathons, eq(hackathons.name, HACKATHON_NAME))
    .where(
      sql`ST_DWithin(${developerLocations.location}, ${hackathons.location}, ${RADIUS_METERS})`,
    )
    .orderBy(
      sql`ST_Distance(${developerLocations.location}, ${hackathons.location})`,
    );
  console.table(nearby);

  console.log("\nNearby developers with required stack match:");
  const matching = await db
    .select({
      developer: developers.name,
      requiredStack: stacks.name,
      distanceKm: sql<number>`round((ST_Distance(${developerLocations.location}, ${hackathons.location}) / 1000)::numeric, 2)`,
    })
    .from(developerLocations)
    .innerJoin(developers, eq(developers.id, developerLocations.developerId))
    .innerJoin(hackathons, eq(hackathons.name, HACKATHON_NAME))
    .innerJoin(stacks, eq(stacks.id, hackathons.requiredStackId))
    .innerJoin(
      developerStacks,
      and(
        eq(developerStacks.developerId, developers.id),
        eq(developerStacks.stackId, hackathons.requiredStackId),
      ),
    )
    .where(
      sql`ST_DWithin(${developerLocations.location}, ${hackathons.location}, ${RADIUS_METERS})`,
    )
    .orderBy(
      sql`ST_Distance(${developerLocations.location}, ${hackathons.location})`,
    );
  console.table(matching);
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await closeDb();
  });
