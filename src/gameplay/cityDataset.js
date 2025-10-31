const POPULATED_PLACES_URL = 'https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_110m_populated_places_simple.geojson';
// Source: Natural Earth 1:110m populated places (public domain, https://www.naturalearthdata.com)

let cachedCities = null;

/**
 * Load and normalize the Natural Earth populated places dataset.
 * Filters for globally recognizable cities (large population, world cities, or major capitals).
 */
export async function loadCityDataset() {
    if (cachedCities) {
        return cachedCities;
    }

    const response = await fetch(POPULATED_PLACES_URL, {
        cache: 'force-cache',
    });

    if (!response.ok) {
        throw new Error(`Failed to fetch populated places dataset: ${response.status} ${response.statusText}`);
    }

    const geojson = await response.json();
    const dedupe = new Map();

    for (const feature of geojson.features ?? []) {
        if (!feature || feature.type !== 'Feature') {
            continue;
        }
        const properties = feature.properties ?? {};
        const latitude = Number(properties.latitude);
        const longitude = Number(properties.longitude);
        const population = Number(properties.pop_max ?? properties.pop_min ?? 0);

        if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) {
            continue;
        }

        const isCapital = Number(properties.adm0cap) === 1;
        const isWorldCity = Number(properties.worldcity) === 1;
        const isMegaCity = Number(properties.megacity) === 1;
        const meetsPopulationCutoff = population >= 400_000;
        const meetsCapitalCutoff = isCapital && population >= 150_000;

        if (!(meetsPopulationCutoff || isWorldCity || isMegaCity || meetsCapitalCutoff)) {
            continue;
        }

        const key = `${properties.name}__${properties.adm0name}`.toLowerCase();
        if (dedupe.has(key)) {
            continue;
        }

        dedupe.set(key, {
            id: key,
            name: properties.nameascii || properties.name || properties.namealt || properties.namepar,
            displayName: properties.name || properties.nameascii,
            country: properties.adm0name || properties.sov0name,
            latitude,
            longitude,
            population,
            isCapital,
            isWorldCity: isWorldCity === 1,
            isMegaCity: isMegaCity === 1,
            rank: Number(properties.rank_max ?? properties.rank_min ?? 0),
        });
    }

    cachedCities = Array.from(dedupe.values()).filter((city) => Boolean(city.name));
    cachedCities.sort((a, b) => (b.population ?? 0) - (a.population ?? 0));
    return cachedCities;
}
