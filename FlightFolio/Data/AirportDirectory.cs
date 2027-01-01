using Microsoft.VisualBasic.FileIO;

namespace FlightFolio.Data;

public record Airport(string Iata, string Name, string City, string CountryCode,
    double Latitude, double Longitude, string Type);

public class AirportDirectory
{
    private readonly Dictionary<string, Airport> _byCode;

    private AirportDirectory(Dictionary<string, Airport> byCode) => _byCode = byCode;

    public static AirportDirectory Load(string path)
    {
        using var parser = new TextFieldParser(path);
        parser.SetDelimiters(",");
        parser.HasFieldsEnclosedInQuotes = true;

        var header = parser.ReadFields()!;
        int Col(string name) => Array.IndexOf(header, name);
        int iata = Col("iata_code"), name = Col("name"), city = Col("municipality"),
            country = Col("iso_country"), lat = Col("latitude_deg"),
            lon = Col("longitude_deg"), type = Col("type");

        var airports = new List<Airport>();
        while (!parser.EndOfData)
        {
            var f = parser.ReadFields()!;
            if (f[iata].Length != 3 || f[type] == "closed") continue;

            airports.Add(new Airport(f[iata].ToUpperInvariant(), f[name], f[city], f[country],
                double.Parse(f[lat], System.Globalization.CultureInfo.InvariantCulture),
                double.Parse(f[lon], System.Globalization.CultureInfo.InvariantCulture),
                f[type]));
        }

        // A few codes appear twice, so keep the biggest airport
        return new AirportDirectory(airports
            .GroupBy(a => a.Iata)
            .ToDictionary(g => g.Key, g => g.OrderBy(SizeRank).First()));
    }

    public bool Exists(string code) => _byCode.ContainsKey(code);

    public IEnumerable<Airport> Search(string? query)
    {
        var q = query?.Trim() ?? "";
        if (q.Length < 2) return [];

        const StringComparison ic = StringComparison.OrdinalIgnoreCase;
        return _byCode.Values
            .Where(a => a.Iata.StartsWith(q, ic) || a.City.Contains(q, ic) || a.Name.Contains(q, ic))
            .OrderBy(a => a.Iata.Equals(q, ic) ? 0 : 1)
            .ThenBy(SizeRank)
            .ThenBy(a => a.Name)
            .Take(8);
    }

    private static int SizeRank(Airport a) => a.Type switch
    {
        "large_airport" => 0,
        "medium_airport" => 1,
        _ => 2
    };
    
    public Airport? Find(string code) => _byCode.GetValueOrDefault(code);
}