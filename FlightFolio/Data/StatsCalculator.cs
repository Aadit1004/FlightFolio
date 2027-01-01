using FlightFolio.Models;

namespace FlightFolio.Data;

public record TopItem(string Code, string Name, int Count);

public record FlightStats(int Flights, int TotalMinutes, int DistanceKm, int Countries,
    int Airports, TopItem? TopAirport, TopItem? TopAirline, TopItem? TopAircraft);

public static class StatsCalculator
{
    public static FlightStats Calculate(IReadOnlyCollection<Flight> flights,
        AirportDirectory airports, AirlineDirectory airlines, AircraftDirectory aircraft)
    {
        // Both ends of every flight
        var codes = flights
            .SelectMany(f => new[] { f.OriginIata, f.DestinationIata })
            .ToList();

        var countries = codes
            .Select(code => airports.Find(code)?.CountryCode)
            .OfType<string>()
            .Distinct()
            .Count();

        var distance = flights.Sum(f =>
            airports.Find(f.OriginIata) is { } from && airports.Find(f.DestinationIata) is { } to
                ? DistanceKm(from, to)
                : 0);

        return new FlightStats(
            flights.Count,
            flights.Sum(f => f.DurationMinutes ?? 0),
            (int)Math.Round(distance),
            countries,
            codes.Distinct().Count(),
            Top(codes, code => airports.Find(code)?.Name),
            Top(flights.Select(f => f.AirlineIcao), code => airlines.Find(code)?.Name),
            Top(flights.Select(f => f.AircraftType), code => aircraft.Find(code)?.Name));
    }

    // Most common code; ties go to the first alphabetically
    private static TopItem? Top(IEnumerable<string> codes, Func<string, string?> nameOf) => codes
        .Where(code => !string.IsNullOrEmpty(code))
        .GroupBy(code => code)
        .OrderByDescending(g => g.Count())
        .ThenBy(g => g.Key)
        .Select(g => new TopItem(g.Key, nameOf(g.Key) ?? g.Key, g.Count()))
        .FirstOrDefault();

    // Great-circle distance (haversine formula)
    private static double DistanceKm(Airport from, Airport to)
    {
        const double earthRadiusKm = 6371;
        static double Radians(double degrees) => degrees * Math.PI / 180;

        var latitude = Radians(to.Latitude - from.Latitude);
        var longitude = Radians(to.Longitude - from.Longitude);
        var a = Math.Pow(Math.Sin(latitude / 2), 2) +
                Math.Cos(Radians(from.Latitude)) * Math.Cos(Radians(to.Latitude)) *
                Math.Pow(Math.Sin(longitude / 2), 2);

        return 2 * earthRadiusKm * Math.Asin(Math.Min(1, Math.Sqrt(a)));
    }
}