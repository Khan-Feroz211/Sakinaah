import { Router, type IRouter, type Request } from "express";

const router: IRouter = Router();

interface CacheEntry<T> {
  data: T;
  expiresAt: number;
}

const surahListCache: { entry: CacheEntry<unknown> | null } = { entry: null };
const surahDetailCache = new Map<string, CacheEntry<unknown>>();
const geoCache = new Map<string, CacheEntry<unknown>>();
const placesCache = new Map<string, CacheEntry<unknown>>();

const ONE_DAY_MS = 24 * 60 * 60 * 1000;
const TEN_MIN_MS = 10 * 60 * 1000;

function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const toRad = (d: number) => (d * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function getClientIp(req: Request): string {
  const fwd = req.headers["x-forwarded-for"];
  if (typeof fwd === "string" && fwd.trim()) {
    return fwd.split(",")[0].trim();
  }
  if (Array.isArray(fwd) && fwd[0]) {
    return fwd[0].split(",")[0].trim();
  }
  return req.socket?.remoteAddress || "";
}

// 1. Complete Quran: all 114 Surahs metadata
router.get("/quran/surahs", async (_req, res) => {
  try {
    if (surahListCache.entry && surahListCache.entry.expiresAt > Date.now()) {
      return res.json(surahListCache.entry.data);
    }

    const r = await fetch("https://api.alquran.cloud/v1/surah", {
      signal: AbortSignal.timeout(10000),
    });
    if (!r.ok) {
      throw new Error(`AlQuran Cloud returned ${r.status}`);
    }
    const json = (await r.json()) as {
      data?: Array<{
        number: number;
        name: string;
        englishName: string;
        englishNameTranslation: string;
        numberOfAyahs: number;
        revelationType: string;
      }>;
    };

    const surahs = (json.data ?? []).map((s) => ({
      number: s.number,
      arabicName: s.name,
      englishName: s.englishName,
      englishTranslation: s.englishNameTranslation,
      numberOfAyahs: s.numberOfAyahs,
      revelationType: s.revelationType,
    }));

    const payload = { total: surahs.length, surahs };
    surahListCache.entry = { data: payload, expiresAt: Date.now() + ONE_DAY_MS };
    return res.json(payload);
  } catch (err) {
    return res.status(502).json({
      error: "Failed to load complete Surah directory",
      detail: err instanceof Error ? err.message : String(err),
    });
  }
});

// 2. Complete Quran: full Surah with all Ayahs (Arabic Uthmani + English Sahih + Transliteration + Audio)
router.get("/quran/surahs/:number", async (req, res) => {
  const num = Number.parseInt(req.params.number, 10);
  if (!Number.isInteger(num) || num < 1 || num > 114) {
    return res.status(400).json({ error: "Surah number must be between 1 and 114." });
  }

  const reciter = typeof req.query.reciter === "string" && req.query.reciter.trim()
    ? req.query.reciter.trim()
    : "ar.alafasy";

  const cacheKey = `${num}`;
  try {
    const cached = surahDetailCache.get(cacheKey);
    if (cached && cached.expiresAt > Date.now()) {
      const base = cached.data as Record<string, unknown>;
      return res.json({
        ...base,
        reciter,
        fullAudioUrl: `https://cdn.islamic.network/quran/audio-surah/128/${reciter}/${num}.mp3`,
      });
    }

    const r = await fetch(
      `https://api.alquran.cloud/v1/surah/${num}/editions/quran-uthmani,en.sahih,en.transliteration`,
      { signal: AbortSignal.timeout(12000) },
    );
    if (!r.ok) {
      throw new Error(`AlQuran Cloud returned ${r.status}`);
    }
    const json = (await r.json()) as {
      data?: Array<{
        number: number;
        name: string;
        englishName: string;
        englishNameTranslation: string;
        revelationType: string;
        numberOfAyahs: number;
        ayahs: Array<{
          number: number;
          numberInSurah: number;
          text: string;
          juz: number;
          page: number;
          sajda: boolean | object;
        }>;
      }>;
    };

    const [arabicEd, englishEd, translitEd] = json.data ?? [];
    if (!arabicEd) {
      throw new Error("Missing Arabic edition in Quran response");
    }

    const ayahs = arabicEd.ayahs.map((a, idx) => ({
      globalNumber: a.number,
      numberInSurah: a.numberInSurah,
      juz: a.juz,
      page: a.page,
      sajda: Boolean(a.sajda),
      arabic: a.text,
      english: englishEd?.ayahs?.[idx]?.text ?? "",
      transliteration: translitEd?.ayahs?.[idx]?.text ?? "",
      audioUrl: `https://cdn.islamic.network/quran/audio/128/ar.alafasy/${a.number}.mp3`,
    }));

    const payload = {
      number: arabicEd.number,
      arabicName: arabicEd.name,
      englishName: arabicEd.englishName,
      englishTranslation: arabicEd.englishNameTranslation,
      revelationType: arabicEd.revelationType,
      numberOfAyahs: arabicEd.numberOfAyahs,
      ayahs,
    };

    surahDetailCache.set(cacheKey, { data: payload, expiresAt: Date.now() + ONE_DAY_MS });
    return res.json({
      ...payload,
      reciter,
      fullAudioUrl: `https://cdn.islamic.network/quran/audio-surah/128/${reciter}/${num}.mp3`,
    });
  } catch (err) {
    return res.status(502).json({
      error: "Failed to load Surah verses",
      detail: err instanceof Error ? err.message : String(err),
    });
  }
});

// 3. Real-Time City & Coordinate Detection (GPS reverse-geocode OR IP geolocation)
router.get("/geo/resolve", async (req, res) => {
  const latParam = typeof req.query.lat === "string" ? Number.parseFloat(req.query.lat) : NaN;
  const lngParam = typeof req.query.lng === "string" ? Number.parseFloat(req.query.lng) : NaN;

  // Case A: Exact GPS coordinates provided -> reverse geocode to real city
  if (Number.isFinite(latParam) && Number.isFinite(lngParam)) {
    const key = `gps:${latParam.toFixed(2)},${lngParam.toFixed(2)}`;
    const cached = geoCache.get(key);
    if (cached && cached.expiresAt > Date.now()) {
      return res.json(cached.data);
    }

    try {
      const r = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${latParam}&lon=${lngParam}&accept-language=en`,
        {
          headers: { "User-Agent": "SakinahRamadanCompanion/1.0 (https://sakinah.app)" },
          signal: AbortSignal.timeout(7000),
        },
      );
      if (r.ok) {
        const j = (await r.json()) as {
          address?: {
            city?: string;
            town?: string;
            village?: string;
            municipality?: string;
            suburb?: string;
            state?: string;
            country?: string;
          };
          display_name?: string;
        };
        const a = j.address ?? {};
        const city = a.city || a.town || a.village || a.municipality || a.suburb || a.state || "Your Location";
        const country = a.country || "";
        const payload = {
          city,
          region: a.state || "",
          country,
          displayName: country ? `${city}, ${country}` : city,
          lat: latParam,
          lng: lngParam,
          source: "gps" as const,
        };
        geoCache.set(key, { data: payload, expiresAt: Date.now() + TEN_MIN_MS });
        return res.json(payload);
      }
    } catch {
      // fall through to coordinate-only response
    }

    return res.json({
      city: `${latParam.toFixed(2)}, ${lngParam.toFixed(2)}`,
      region: "",
      country: "",
      displayName: `${latParam.toFixed(3)}°, ${lngParam.toFixed(3)}°`,
      lat: latParam,
      lng: lngParam,
      source: "gps" as const,
    });
  }

  // Case B: Automatic IP geolocation fallback (so it detects user's real city immediately!)
  const clientIp = getClientIp(req);
  const isPrivateIp =
    !clientIp ||
    clientIp.startsWith("127.") ||
    clientIp.startsWith("10.") ||
    clientIp.startsWith("192.168.") ||
    clientIp === "::1" ||
    clientIp.startsWith("::ffff:127.") ||
    clientIp.startsWith("172.");

  const ipKey = `ip:${isPrivateIp ? "self" : clientIp}`;
  const cached = geoCache.get(ipKey);
  if (cached && cached.expiresAt > Date.now()) {
    return res.json(cached.data);
  }

  try {
    const url = isPrivateIp ? "https://ipwho.is/" : `https://ipwho.is/${encodeURIComponent(clientIp)}`;
    const r = await fetch(url, { signal: AbortSignal.timeout(6000) });
    if (r.ok) {
      const j = (await r.json()) as {
        success?: boolean;
        city?: string;
        region?: string;
        country?: string;
        latitude?: number;
        longitude?: number;
      };
      if (j.success !== false && typeof j.latitude === "number" && typeof j.longitude === "number") {
        const city = j.city || j.region || "Your Location";
        const country = j.country || "";
        const payload = {
          city,
          region: j.region || "",
          country,
          displayName: country ? `${city}, ${country}` : city,
          lat: j.latitude,
          lng: j.longitude,
          source: "ip" as const,
        };
        geoCache.set(ipKey, { data: payload, expiresAt: Date.now() + TEN_MIN_MS });
        return res.json(payload);
      }
    }
  } catch {
    // ignore
  }

  return res.status(200).json({
    city: "Your Location",
    region: "",
    country: "",
    displayName: "Enable GPS for exact city",
    lat: null,
    lng: null,
    source: "fallback" as const,
  });
});

export interface NearbyIftarPlace {
  id: string;
  name: string;
  category: "masjid" | "halal_food" | "dates_water" | "rest_stop";
  lat: number;
  lng: number;
  distanceKm: number;
  etaMinutes: number;
  address: string;
  tags: string[];
  openNowHint: string;
}

// 4. Travel Iftar Finder: real nearby places to open your fast around live coordinates
router.get("/places/iftar-nearby", async (req, res) => {
  const lat = Number.parseFloat(String(req.query.lat ?? ""));
  const lng = Number.parseFloat(String(req.query.lng ?? ""));
  const radius = Math.min(Math.max(Number.parseInt(String(req.query.radius ?? "5000"), 10) || 5000, 1000), 15000);

  if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
    return res.status(400).json({ error: "Valid lat and lng query parameters are required." });
  }

  const cacheKey = `${lat.toFixed(2)},${lng.toFixed(2)},${radius}`;
  const cached = placesCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    return res.json(cached.data);
  }

  const overpassQuery = `
[out:json][timeout:10];
(
  node["amenity"="place_of_worship"]["religion"="muslim"](around:${radius},${lat},${lng});
  way["amenity"="place_of_worship"]["religion"="muslim"](around:${radius},${lat},${lng});
  node["diet:halal"~"yes|only"](around:${radius},${lat},${lng});
  node["amenity"~"restaurant|cafe|fast_food"]["cuisine"~"halal|middle_eastern|turkish|indian|pakistani|arab|lebanese|kebab|malaysian|indonesian"](around:${radius},${lat},${lng});
  node["shop"~"supermarket|convenience|bakery"](around:${Math.min(radius, 3500)},${lat},${lng});
  node["amenity"="fuel"](around:${Math.min(radius, 4500)},${lat},${lng});
  node["highway"~"services|rest_area"](around:${radius},${lat},${lng});
);
out center 40;
`;

  const places: NearbyIftarPlace[] = [];
  let source: "overpass" | "fallback" = "overpass";

  try {
    const r = await fetch("https://overpass-api.de/api/interpreter", {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
        "User-Agent": "SakinahRamadanCompanion/1.0",
      },
      body: `data=${encodeURIComponent(overpassQuery)}`,
      signal: AbortSignal.timeout(11000),
    });

    if (r.ok) {
      const json = (await r.json()) as {
        elements?: Array<{
          id: number;
          type: string;
          lat?: number;
          lon?: number;
          center?: { lat: number; lon: number };
          tags?: Record<string, string>;
        }>;
      };

      const seen = new Set<string>();
      for (const el of json.elements ?? []) {
        const elLat = el.lat ?? el.center?.lat;
        const elLng = el.lon ?? el.center?.lon;
        const t = el.tags ?? {};
        if (typeof elLat !== "number" || typeof elLng !== "number") continue;

        let category: NearbyIftarPlace["category"] = "dates_water";
        const featureTags: string[] = [];

        if (t.amenity === "place_of_worship" && t.religion === "muslim") {
          category = "masjid";
          featureTags.push("Masjid · Iftar & Maghrib");
          if (t.wheelchair === "yes") featureTags.push("Wheelchair");
        } else if (t["diet:halal"] || t.amenity === "restaurant" || t.amenity === "cafe" || t.amenity === "fast_food") {
          category = "halal_food";
          featureTags.push(t["diet:halal"] ? "Halal Verified" : "Halal-Friendly Food");
          if (t.cuisine) featureTags.push(t.cuisine.split(";")[0]);
        } else if (t.amenity === "fuel" || t.highway === "services" || t.highway === "rest_area") {
          category = "rest_stop";
          featureTags.push("Travel Stop · Water & Rest");
          if (t.brand) featureTags.push(t.brand);
        } else {
          category = "dates_water";
          featureTags.push("Dates, Water & Essentials");
          if (t.shop) featureTags.push(t.shop);
        }

        const name =
          t.name ||
          t["name:en"] ||
          t.brand ||
          (category === "masjid"
            ? "Nearby Masjid"
            : category === "halal_food"
              ? "Halal Eatery"
              : category === "rest_stop"
                ? "Travel Service Station"
                : "Grocery & Water Stop");

        const dedupeKey = `${category}:${name.toLowerCase()}`;
        if (seen.has(dedupeKey)) continue;
        seen.add(dedupeKey);

        const dist = Number(haversineKm(lat, lng, elLat, elLng).toFixed(2));
        const address = [t["addr:housenumber"], t["addr:street"], t["addr:suburb"], t["addr:city"]]
          .filter(Boolean)
          .join(", ") || `${dist} km from your live position`;

        places.push({
          id: `${el.type}-${el.id}`,
          name,
          category,
          lat: elLat,
          lng: elLng,
          distanceKm: dist,
          etaMinutes: Math.max(2, Math.round((dist / 32) * 60)),
          address,
          tags: featureTags,
          openNowHint: t.opening_hours || (category === "masjid" ? "Open for Maghrib & Iftar" : "Check live hours"),
        });
      }
    } else {
      source = "fallback";
    }
  } catch {
    source = "fallback";
  }

  places.sort((a, b) => a.distanceKm - b.distanceKm);
  const topPlaces = places.slice(0, 28);

  const payload = {
    center: { lat, lng },
    radiusMeters: radius,
    source,
    count: topPlaces.length,
    places: topPlaces,
  };

  placesCache.set(cacheKey, { data: payload, expiresAt: Date.now() + TEN_MIN_MS });
  return res.json(payload);
});

export default router;
