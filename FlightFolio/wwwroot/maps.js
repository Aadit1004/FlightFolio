// Other options: "liberty" and "bright" (colourful), or "dark"
const MAP_STYLE = "dark";
const ROUTE_COLOUR = "#ffc83d";

const airportCache = new Map();

// Looks up an airport's coordinates, asking the server only once per code
function getAirport(code) {
    if (!airportCache.has(code)) {
        airportCache.set(code, fetch(`/airports/${encodeURIComponent(code)}`)
            .then((response) => response.ok ? response.json() : null)
            .catch(() => {
                airportCache.delete(code); // try again next time
                return null;
            }));
    }
    return airportCache.get(code);
}

function createRouteMap(elementId) {
    const map = L.map(elementId, {
        minZoom: 1,
        maxZoom: 18,
        maxBounds: [[-85, -360], [85, 360]], // no grey strip above or below the world
        maxBoundsViscosity: 1
    }).setView([25, 30], 1);
    L.maplibreGL({ style: `https://tiles.openfreemap.org/styles/${MAP_STYLE}` }).addTo(map);

    const routes = L.featureGroup().addTo(map);
    let latest = 0;

    return {
        async show(flights) {
            const request = ++latest;
            routes.clearLayers();

            const pairs = await Promise.all(flights.map((flight) => Promise.all([
                getAirport(flight.originIata),
                getAirport(flight.destinationIata)
            ])));
            if (request !== latest) return; // a newer request has started

            map.invalidateSize(); // needed when the map was inside a closed dialog

            for (const [from, to] of pairs) {
                if (!from || !to) continue;

                // Curved great-circle line
                new L.Geodesic([
                    [from.latitude, from.longitude],
                    [to.latitude, to.longitude]
                ], { weight: 2, steps: 6, color: ROUTE_COLOUR }).addTo(routes);

                for (const airport of [from, to]) {
                    const label = document.createElement("span");
                    label.textContent = `${airport.iata} - ${airport.name}`;
                    L.circleMarker([airport.latitude, airport.longitude], { radius: 4, color: ROUTE_COLOUR })
                        .bindTooltip(label)
                        .addTo(routes);
                }
            }

            if (routes.getLayers().length > 0) {
                map.fitBounds(routes.getBounds(), { padding: [20, 20], maxZoom: 6 });
            } else {
                map.setView([25, 30], 1);
            }
        }
    };
}