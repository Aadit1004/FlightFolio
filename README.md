# FlightFolio

FlightFolio is a personal log for flights you’ve taken. Each entry records the departure and arrival airports, airline, 
aircraft, and more. You can filter your flight history, open individual entries, and edit or delete them. A 
map shows the routes you’ve flown, and a statistics view summarizes your flight history.

## Tech stack

- C# and .NET 10 (ASP.NET Core APIs)
- Entity Framework Core with SQLite
- HTML, CSS and JavaScript

## How to run

You need the [.NET 10 SDK](https://dotnet.microsoft.com/download/dotnet/10.0).

**Rider:** open `FlightFolio.sln`, select the **FlightFolio: http** run
configuration and click Run.

**Terminal:** from the repository root:

```bash
dotnet run --project FlightFolio
```

Then open http://localhost:5250. The database is created automatically
on first run.

## Data sources

- Airports and countries: [OurAirports](https://ourairports.com/data/) (public domain)
- Airlines: [OpenFlights](https://openflights.org/data) (Open Database License)
- Map tiles: [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors
- Maps: [OpenFreeMap](https://openfreemap.org), data from OpenStreetMap