using System.ComponentModel.DataAnnotations;

namespace FlightFolio.Models;

public class Flight {
    
    // using IATA codes
    public int Id { get; set; }
    
    [MaxLength(6)]
    public string FlightNumber { get; set; } = "";
    
    [MaxLength(3)]
    public string OriginIata { get; set; } = "";
    
    [MaxLength(3)]
    public string DestinationIata { get; set; } = "";
    
    [MaxLength(3)]
    public string AirlineIcao { get; set; } = "";
    
    [MaxLength(4)]
    public string AircraftType { get; set; } = "";
    
    public DateOnly DepartureDate { get; set; }
    
    public int? DurationMinutes { get; set; }

    public bool IsValid() {
        return (FlightNumber?.Trim().Length is >= 3 and <= 6) &&
               OriginIata?.Trim().Length == 3 &&
               DestinationIata?.Trim().Length == 3 &&
               AirlineIcao?.Trim().Length == 3 &&
               DepartureDate != default &&
               DurationMinutes is > 0 &&
               AircraftType?.Trim().Length is >= 2 and <= 4;
    }
    
    public void Normalize()
    {
        FlightNumber = FlightNumber?.Trim().ToUpperInvariant() ?? "";
        OriginIata = OriginIata?.Trim().ToUpperInvariant() ?? "";
        DestinationIata = DestinationIata?.Trim().ToUpperInvariant() ?? "";
        AirlineIcao = AirlineIcao?.Trim().ToUpperInvariant() ?? "";
        AircraftType = AircraftType?.Trim().ToUpperInvariant() ?? "";
    }
}