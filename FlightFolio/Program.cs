using FlightFolio.Models;
using FlightFolio.Data;
using Microsoft.EntityFrameworkCore;

var builder = WebApplication.CreateBuilder(args);

var databasePath = Path.Combine(builder.Environment.ContentRootPath, "flights.db");

builder.Services.AddDbContext<FlightDbContext>(options =>
    options.UseSqlite($"Data Source={databasePath}"));

builder.Services.AddSingleton(AirportDirectory.Load(
    Path.Combine(builder.Environment.ContentRootPath, "ReferenceData", "airports.csv")));

var referencePath = Path.Combine(builder.Environment.ContentRootPath, "ReferenceData");
builder.Services.AddSingleton(AirlineDirectory.Load(Path.Combine(referencePath, "airlines.dat")));
builder.Services.AddSingleton(AircraftDirectory.Load(Path.Combine(referencePath, "aircraft.json")));

var app = builder.Build();

using (var scope = app.Services.CreateScope())
{
    var db = scope.ServiceProvider.GetRequiredService<FlightDbContext>();
    db.Database.Migrate();
}

app.UseDefaultFiles();
app.UseStaticFiles();


app.MapPost("/flights", async (Flight flight, FlightDbContext db, AirportDirectory airports,
    AirlineDirectory airlines, AircraftDirectory aircraft) =>
{
    flight.Normalize();
    if (!airports.Exists(flight.OriginIata) || !airports.Exists(flight.DestinationIata))
    {
        return Results.BadRequest(new { message = "Pick airports from the list." });
    }
    
    if (!airlines.Exists(flight.AirlineIcao) || !aircraft.Exists(flight.AircraftType))
    {
        return Results.BadRequest(new { message = "Pick an airline and aircraft from the list." });
    }
    
    if (!flight.IsValid())
    {
        return Results.BadRequest(new { message = "Fill valid values in all the fields." });
    }

    flight.Id = 0; // Let the database assign the ID
    db.Flights.Add(flight);
    await db.SaveChangesAsync();

    return Results.Json(flight, statusCode: 201);
});

app.MapGet("/flights", async (FlightDbContext db) =>
    await db.Flights.ToListAsync());

app.MapPut("/flights/{id:int}", async (int id, Flight updated, FlightDbContext db, AirportDirectory airports,
    AirlineDirectory airlines, AircraftDirectory aircraft) =>
{
    updated.Normalize();
    if (!airports.Exists(updated.OriginIata) || !airports.Exists(updated.DestinationIata))
    {
        return Results.BadRequest(new { message = "Pick airports from the list." });
    }
    
    if (!airlines.Exists(updated.AirlineIcao) || !aircraft.Exists(updated.AircraftType))
    {
        return Results.BadRequest(new { message = "Pick an airline and aircraft from the list." });
    }
    
    if (!updated.IsValid())
    {
        return Results.BadRequest(new { message = "Enter valid flight details." });
    }

    var flight = await db.Flights.FindAsync(id);
    if (flight is null)
    {
        return Results.NotFound();
    }

    flight.FlightNumber = updated.FlightNumber;
    flight.OriginIata = updated.OriginIata;
    flight.DestinationIata = updated.DestinationIata;
    flight.AirlineIcao = updated.AirlineIcao;
    flight.AircraftType = updated.AircraftType;
    flight.DepartureDate = updated.DepartureDate;
    flight.DurationMinutes = updated.DurationMinutes;

    await db.SaveChangesAsync();
    return Results.NoContent();
});

app.MapDelete("/flights/{id:int}", async (int id, FlightDbContext db) =>
{
    var flight = await db.Flights.FindAsync(id);
    if (flight is null)
    {
        return Results.NotFound();
    }

    db.Flights.Remove(flight);
    await db.SaveChangesAsync();
    return Results.NoContent();
});

app.MapGet("/airports", (string? q, AirportDirectory airports) => airports.Search(q));

app.MapGet("/airlines", (string? q, AirlineDirectory airlines) => airlines.Search(q));

app.MapGet("/aircraft", (string? q, AircraftDirectory aircraft) => aircraft.Search(q));

app.Run();