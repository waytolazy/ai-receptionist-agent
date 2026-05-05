/**
 * Simple Google Places business scraper.
 *
 * Usage:
 *   npm run scrape -- "auto detailing" "Phoenix, AZ" 20
 *
 * Args (in order):
 *   1. search query                  e.g. "auto detailing"
 *   2. location (city, state)         e.g. "Phoenix, AZ"
 *   3. max results (optional, default 20, max 60)
 *
 * Output: prospects.csv in the project root.
 *
 * Setup:
 *   1. Get a Google Maps Platform API key:
 *      https://developers.google.com/maps/documentation/places/web-service/get-api-key
 *      Enable "Places API (New)" on your project.
 *   2. Add to .env.local:  GOOGLE_PLACES_API_KEY=AIza...
 *   3. Run the command above.
 *
 * Cost: free under Google's $200/mo credit. ~$0.03 per business returned.
 */

import * as fs from "node:fs";
import * as path from "node:path";

interface Place {
  name: string;
  formattedAddress?: string;
  nationalPhoneNumber?: string;
  internationalPhoneNumber?: string;
  websiteUri?: string;
  rating?: number;
  userRatingCount?: number;
  googleMapsUri?: string;
}

interface SearchResponse {
  places?: Place[];
  nextPageToken?: string;
}

async function loadEnv() {
  // Tiny .env.local loader so you don't need dotenv.
  const envPath = path.join(process.cwd(), ".env.local");
  if (!fs.existsSync(envPath)) return;
  const text = fs.readFileSync(envPath, "utf8");
  for (const line of text.split("\n")) {
    const m = line.match(/^([A-Z_][A-Z0-9_]*)=(.*)$/);
    if (m && !process.env[m[1]]) {
      process.env[m[1]] = m[2].replace(/^"(.*)"$/, "$1");
    }
  }
}

async function searchPlaces(
  query: string,
  location: string,
  apiKey: string,
  pageToken?: string
): Promise<SearchResponse> {
  const res = await fetch("https://places.googleapis.com/v1/places:searchText", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Goog-Api-Key": apiKey,
      "X-Goog-FieldMask":
        "places.name,places.displayName,places.formattedAddress,places.nationalPhoneNumber,places.internationalPhoneNumber,places.websiteUri,places.rating,places.userRatingCount,places.googleMapsUri,nextPageToken",
    },
    body: JSON.stringify({
      textQuery: `${query} in ${location}`,
      pageSize: 20,
      pageToken,
    }),
  });

  if (!res.ok) {
    const body = await res.text();
    throw new Error(`Places API ${res.status}: ${body}`);
  }

  const data = (await res.json()) as {
    places?: Array<{
      displayName?: { text?: string };
      formattedAddress?: string;
      nationalPhoneNumber?: string;
      internationalPhoneNumber?: string;
      websiteUri?: string;
      rating?: number;
      userRatingCount?: number;
      googleMapsUri?: string;
    }>;
    nextPageToken?: string;
  };

  return {
    places: (data.places ?? []).map((p) => ({
      name: p.displayName?.text ?? "",
      formattedAddress: p.formattedAddress,
      nationalPhoneNumber: p.nationalPhoneNumber,
      internationalPhoneNumber: p.internationalPhoneNumber,
      websiteUri: p.websiteUri,
      rating: p.rating,
      userRatingCount: p.userRatingCount,
      googleMapsUri: p.googleMapsUri,
    })),
    nextPageToken: data.nextPageToken,
  };
}

function csvEscape(v: string | number | undefined | null): string {
  if (v === undefined || v === null) return "";
  const s = String(v);
  if (/[",\n]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
  return s;
}

async function main() {
  await loadEnv();

  const apiKey = process.env.GOOGLE_PLACES_API_KEY;
  if (!apiKey) {
    console.error(
      "Missing GOOGLE_PLACES_API_KEY in .env.local. Get one at:\n" +
        "  https://developers.google.com/maps/documentation/places/web-service/get-api-key"
    );
    process.exit(1);
  }

  const args = process.argv.slice(2);
  const query = args[0];
  const location = args[1];
  const max = Math.min(parseInt(args[2] ?? "20", 10), 60);

  if (!query || !location) {
    console.error(
      'Usage: npm run scrape -- "<query>" "<city, state>" [max=20]\n' +
        'Example: npm run scrape -- "auto detailing" "Phoenix, AZ" 20'
    );
    process.exit(1);
  }

  console.log(`Searching for "${query}" in ${location}, up to ${max} results…`);

  const all: Place[] = [];
  let pageToken: string | undefined = undefined;
  while (all.length < max) {
    const res: SearchResponse = await searchPlaces(query, location, apiKey, pageToken);
    all.push(...(res.places ?? []));
    if (!res.nextPageToken) break;
    pageToken = res.nextPageToken;
    // Google requires a short delay before using the next page token.
    await new Promise((r) => setTimeout(r, 2000));
  }
  const trimmed = all.slice(0, max);

  // CSV header — `email` and `owner_name` are intentionally blank for you to
  // fill in by visiting each website.
  const header = [
    "business_name",
    "phone",
    "website",
    "email",          // FILL IN MANUALLY from website
    "owner_name",     // FILL IN MANUALLY if you can find it
    "address",
    "rating",
    "reviews",
    "google_maps",
    "notes",
  ];

  const rows = trimmed.map((p) =>
    [
      p.name,
      p.nationalPhoneNumber ?? p.internationalPhoneNumber ?? "",
      p.websiteUri ?? "",
      "",
      "",
      p.formattedAddress ?? "",
      p.rating ?? "",
      p.userRatingCount ?? "",
      p.googleMapsUri ?? "",
      "",
    ]
      .map(csvEscape)
      .join(",")
  );

  const csv = [header.join(","), ...rows].join("\n") + "\n";
  const outPath = path.join(process.cwd(), "prospects.csv");
  fs.writeFileSync(outPath, csv, "utf8");

  console.log(`\nWrote ${trimmed.length} businesses to ${outPath}`);
  console.log(
    "\nNext: open prospects.csv, visit each website, fill in `email` and `owner_name`,\n" +
      "then paste the filled rows back to Claude to draft personalized emails."
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
