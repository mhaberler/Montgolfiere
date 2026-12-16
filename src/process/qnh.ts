import { locationAvailable, location } from "../sensors/location";
import { Geolocation, Position } from "@capacitor/geolocation";
import { manualQNHvalue, autoQNHflag } from "@/composables/useAppState";
import { usePersistedRef } from "@/composables/usePersistedRef";

import { Http, HttpResponse } from "@leadscout/http";
import { ref, watch, watchEffect } from "vue";
import { distance } from "@turf/distance";
import { point } from "@turf/helpers";

const degrees = 2;
const numNeighbours = 5;
const MAX_CACHE_AGE_S = 3 * 3600; // don't start a session on an older cached QNH
const REFRESH_MS = 30 * 60 * 1000;
const SHOW_AGE_AFTER_MIN = 60;

// Persisted QNH settings - imported directly from centralized app state
const currentQNH = ref<number>(0);
const currentQNHsource = ref<string>("man");

interface AirportQnh {
  icao: string;
  site: string;
  distance: number;
  qnh: number;
  obsTime: number; // METAR observation time, epoch seconds
  lat: number;
  lon: number;
}

// Add ref to store airport QNH data
const airportQnhData = ref<AirportQnh[]>([]);

// Last successful METAR list, used when fetching fails (no network in flight)
const qnhCache = usePersistedRef<AirportQnh[]>("qnhCache", []);

// Reactive clock for age labels, ticked while refresh is running
const now = ref(Date.now());
let lastFetchMs = 0;
let refreshTimer: ReturnType<typeof setInterval> | null = null;
let clockTimer: ReturnType<typeof setInterval> | null = null;

// Define interface for aerodrome data
interface Aerodrome {
  icaoId: string;
  iataId: string;
  faaId: string;
  wmoId: string;
  lat: number;
  lon: number;
  elev: number;
  site: string;
  state: string;
  country: string;
  priority: number;
  distance?: number; // Add distance property for sorting
  metar?: Metar; // Add optional METAR data
}

// Define interface for METAR data
interface Metar {
  metar_id: number;
  icaoId: string;
  receiptTime: string;
  obsTime: number;
  reportTime: string;
  temp: number;
  dewp: number;
  wdir: string;
  wspd: number;
  wgst: number | null;
  visib: string;
  altim: number;
  slp: number | null;
  qcField: number;
  wxString: string | null;
  presTend: number | null;
  maxT: number | null;
  minT: number | null;
  maxT24: number | null;
  minT24: number | null;
  precip: number | null;
  pcp3hr: number | null;
  pcp6hr: number | null;
  pcp24hr: number | null;
  snow: number | null;
  vertVis: number | null;
  metarType: string;
  rawOb: string;
  mostRecent: number;
  lat: number;
  lon: number;
  elev: number;
  prior: number;
  name: string;
  clouds: Array<{
    cover: string;
    base: number | null;
  }>;
}

// metar example:
// [
//     {
//         "metar_id": 812255250,
//         "icaoId": "LOWG",
//         "receiptTime": "2025-08-08 20:25:10",
//         "obsTime": 1754684400,
//         "reportTime": "2025-08-08 20:20:00",
//         "temp": 22,
//         "dewp": 16,
//         "wdir": "VRB",
//         "wspd": 1,
//         "wgst": null,
//         "visib": "6+",
//         "altim": 1021,
//         "slp": null,
//         "qcField": 18,
//         "wxString": null,
//         "presTend": null,
//         "maxT": null,
//         "minT": null,
//         "maxT24": null,
//         "minT24": null,
//         "precip": null,
//         "pcp3hr": null,
//         "pcp6hr": null,
//         "pcp24hr": null,
//         "snow": null,
//         "vertVis": null,
//         "metarType": "METAR",
//         "rawOb": "LOWG 082020Z AUTO VRB01KT 9999 NCD 22/16 Q1021 NOSIG",
//         "mostRecent": 1,
//         "lat": 46.997,
//         "lon": 15.447,
//         "elev": 337,
//         "prior": 3,
//         "name": "Graz Arpt, ST, AT",
//         "clouds": [
//             {
//                 "cover": "CLR",
//                 "base": null
//             }
//         ]
//     }
async function fetchMetars(
  lat: number,
  lon: number,
  deg: number,
): Promise<Metar[]> {
  // API rejects coords with >6 decimals (HTTP 400)
  const f = (v: number) => v.toFixed(3);
  const bbox = `${f(lat - deg)},${f(lon - deg)},${f(lat + deg)},${f(lon + deg)}`;
  const options = {
    url: `https://aviationweather.gov/api/data/metar`,
    headers: {
      Accept: "application/json",
      "User-Agent": "Montgolfiere/1.0",
    },
    params: { bbox: bbox, format: "json", taf: "false" },
    method: "GET",
  };
  try {
    let response: HttpResponse = await Http.get(options);
    // aviationweather.gov gateway returns intermittent 502s; retry a few times
    for (let i = 0; i < 3 && response.status >= 500; i++) {
      await new Promise((r) => setTimeout(r, 1000));
      response = await Http.get(options);
    }
    if (response.status !== 200) {
      throw new Error(`Network response was not ok: ${response.status}`);
    }
    return response.data as Metar[];
  } catch (error: any) {
    console.error("Error details:", {
      message: error.message,
      code: error.code,
      stack: error.stack,
      fullError: error,
    });
    throw error;
  }
}

// 931.3 to 1066.7 hPa
const isValidQNH = (qnh: number | null | undefined): boolean => {
  if (qnh == null || qnh == undefined || typeof qnh != "number") return false;
  if (qnh < 931.3 || qnh > 1066.7) return false;
  return true;
};

const locationToQnh = async (location: Position | null) => {
  const lat = location?.coords?.latitude;
  const lon = location?.coords?.longitude;
  if (!lat || !lon) return;

  // console.log(JSON.stringify(location, null, 2));

  try {
    console.log(`Extracting METARs in bbox`);

    // Fetch METARs for the nearest aerodromes
    const metars = await fetchMetars(lat, lon, degrees);
    //console.log('Retrieved METARs:', JSON.stringify(metars, null, 2));

    // Filter METARs that have valid altim readings
    const validMetars = metars.filter((metar) => isValidQNH(metar.altim));

    // Create a point for the user's location
    const userLocation = point([lon, lat]);

    // Calculate distances and sort by distance
    const metarsWithDistance = validMetars.map((metar) => {
      const metarLocation = point([metar.lon, metar.lat]);
      const distanceKm = distance(userLocation, metarLocation, {
        units: "kilometers",
      });

      return {
        ...metar,
        distance: Math.round(distanceKm),
      };
    });

    // Sort by distance (closest first)
    const closestWithMetars = metarsWithDistance
      .sort((a, b) => a.distance - b.distance)
      .slice(0, numNeighbours);

    console.log(
      `Found ${closestWithMetars.length} closest METARs (out of ${metars.length}) with valid QNH data:`,
      closestWithMetars.map(
        (m) => `${m.icaoId} (${m.distance}km, QNH: ${m.altim})`,
      ),
    );

    return closestWithMetars;
  } catch (error) {
    console.error("Error in locationToQnh:", error);
    return [];
  }
};

const newestObsTime = (list: AirportQnh[]): number =>
  Math.max(0, ...list.map((a) => a.obsTime || 0));

// Minutes since the METAR observation (reactive via `now`)
const obsAgeMinutes = (obsTime: number): number =>
  Math.max(0, Math.round((now.value / 1000 - obsTime) / 60));

// Re-rank stations by distance from the current position
const sortByDistance = (
  list: AirportQnh[],
  loc: Position | null | undefined,
): AirportQnh[] => {
  const lat = loc?.coords?.latitude;
  const lon = loc?.coords?.longitude;
  if (!lat || !lon) return list;
  const here = point([lon, lat]);
  return list
    .map((a) => ({
      ...a,
      distance: Math.round(
        distance(here, point([a.lon, a.lat]), { units: "kilometers" }),
      ),
    }))
    .sort((a, b) => a.distance - b.distance);
};

// Fetch failed: keep the current list, or start from a recent cached one
const useFallback = (loc: Position | null | undefined) => {
  let source = airportQnhData.value;
  if (source.length === 0) {
    const ageS = Date.now() / 1000 - newestObsTime(qnhCache.value);
    if (qnhCache.value.length === 0 || ageS > MAX_CACHE_AGE_S) return;
    console.warn(`Using cached METAR QNH, ${Math.round(ageS / 60)} min old`);
    source = qnhCache.value;
  }
  airportQnhData.value = sortByDistance(source, loc);
};

// No high-accuracy fix yet (e.g. no GPS lock): a network/cached position is
// plenty to pick the nearest METAR stations.
const coarsePosition = async (): Promise<Position | null> => {
  try {
    const pos = await Geolocation.getCurrentPosition({
      enableHighAccuracy: false,
      timeout: 15000,
      maximumAge: 30 * 60 * 1000,
    });
    console.log(`QNH: using coarse position (±${pos.coords.accuracy} m)`);
    return pos;
  } catch (e) {
    console.warn("QNH: no coarse position available:", e);
    return null;
  }
};

// New exported function that handles the retrieval and state updates
const updateQnhFromLocation = async (
  currentLocation?: Position | null,
): Promise<void> => {
  const targetLocation =
    currentLocation || location.value || (await coarsePosition());

  console.log(`Updating QNH from location`);
  try {
    const closestWithMetars = await locationToQnh(targetLocation);

    // Check if we have valid data before accessing it
    if (closestWithMetars && closestWithMetars.length > 0) {
      // Extract airport QNH data
      airportQnhData.value = closestWithMetars.map((metar) => ({
        icao: metar.icaoId,
        site: metar.name || metar.icaoId, // Use name as site, fallback to ICAO ID
        distance: metar.distance || 0,
        qnh: metar.altim || 0,
        obsTime: metar.obsTime,
        lat: metar.lat,
        lon: metar.lon,
      }));
      qnhCache.value = airportQnhData.value;
      lastFetchMs = Date.now();

      console.log("Airport QNH data:", airportQnhData.value);
    } else {
      console.warn(
        "No airports with METAR data found, keeping previous QNH value",
      );
      useFallback(targetLocation);
    }
  } catch (error) {
    console.error("Failed to process location for QNH:", error);
    useFallback(targetLocation);
    throw error; // Re-throw so caller can handle if needed
  }
};

// Non-throwing variant for timers and network-recovery hooks
let refreshing = false;
const refreshQnh = () => {
  if (refreshing) return; // startup triggers overlap; one fetch is enough
  refreshing = true;
  updateQnhFromLocation()
    .catch((e) => console.error("QNH refresh failed:", e))
    .finally(() => (refreshing = false));
};

const startQnhRefresh = () => {
  if (refreshTimer) return;
  now.value = Date.now();
  clockTimer = setInterval(() => (now.value = Date.now()), 60 * 1000);
  refreshTimer = setInterval(refreshQnh, REFRESH_MS);
  if (Date.now() - lastFetchMs > REFRESH_MS) refreshQnh();
};

const stopQnhRefresh = () => {
  if (refreshTimer) clearInterval(refreshTimer);
  if (clockTimer) clearInterval(clockTimer);
  refreshTimer = clockTimer = null;
};

watch(locationAvailable, (newLocationAvailable) => {
  console.log(`newLocationAvailable: ${newLocationAvailable}`);
  // A flaky GPS toggles availability; don't refetch on every toggle
  if (newLocationAvailable && Date.now() - lastFetchMs > 5 * 60 * 1000) {
    refreshQnh();
  }
});

watchEffect(() => {
  if (airportQnhData.value.length > 0 && autoQNHflag.value) {
    const nearest = airportQnhData.value[0];
    const ageMin = nearest.obsTime ? obsAgeMinutes(nearest.obsTime) : 0;
    currentQNH.value = nearest.qnh;
    currentQNHsource.value =
      ageMin >= SHOW_AGE_AFTER_MIN
        ? `${nearest.icao} ${ageMin}m`
        : nearest.icao;
  } else {
    currentQNH.value = manualQNHvalue.value;
    currentQNHsource.value = "man";
  }
  console.log(
    `currentQNH = ${currentQNH.value} currentQNHsource = ${currentQNHsource.value}.`,
  );
});

export {
  manualQNHvalue,
  autoQNHflag,
  currentQNH,
  currentQNHsource,
  airportQnhData,
  updateQnhFromLocation,
  refreshQnh,
  startQnhRefresh,
  stopQnhRefresh,
  obsAgeMinutes,
};
