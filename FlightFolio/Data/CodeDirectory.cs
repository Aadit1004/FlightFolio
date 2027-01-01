using System.Text.Json;
using Microsoft.VisualBasic.FileIO;

namespace FlightFolio.Data;

public record CodeEntry(string Code, string Name, string Alias = "");

public class CodeDirectory(IEnumerable<CodeEntry> entries)
{
    private readonly Dictionary<string, CodeEntry> _byCode = entries
        .GroupBy(e => e.Code)
        .ToDictionary(g => g.Key, g => g.First());

    public bool Exists(string code) => _byCode.ContainsKey(code);

    public IEnumerable<CodeEntry> Search(string? query)
    {
        var q = query?.Trim() ?? "";
        if (q.Length < 2) return [];

        const StringComparison ic = StringComparison.OrdinalIgnoreCase;
        return _byCode.Values
            .Where(e => e.Code.StartsWith(q, ic) || e.Alias.Equals(q, ic) || e.Name.Contains(q, ic))
            .OrderBy(e => e.Code.Equals(q, ic) || e.Alias.Equals(q, ic) ? 0 : 1)
            .ThenBy(e => e.Name)
            .Take(8);
    }
    
    public CodeEntry? Find(string code) => _byCode.GetValueOrDefault(code);
}

public class AirlineDirectory(IEnumerable<CodeEntry> entries) : CodeDirectory(entries)
{
    public static AirlineDirectory Load(string path)
    {
        // Airlines missing from OpenFlights (Alias is the IATA code)
        var airlines = new List<CodeEntry> { new("AKJ", "Akasa Air", "QP") };

        using var parser = new TextFieldParser(path);
        parser.SetDelimiters(",");
        parser.HasFieldsEnclosedInQuotes = true;

        while (!parser.EndOfData)
        {
            // id, name, alias, iata, icao, callsign, country, active
            var f = parser.ReadFields()!;
            if (f[7] != "Y" || f[4].Length != 3 || !f[4].All(char.IsLetter)) continue;
            airlines.Add(new CodeEntry(f[4].ToUpperInvariant(), f[1], f[3] == @"\N" ? "" : f[3]));
        }

        return new AirlineDirectory(airlines);
    }
}

public class AircraftDirectory(IEnumerable<CodeEntry> entries) : CodeDirectory(entries)
{
    public static AircraftDirectory Load(string path) => new(
        JsonSerializer.Deserialize<List<CodeEntry>>(File.ReadAllText(path), JsonSerializerOptions.Web)!);
}