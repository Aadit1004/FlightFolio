using FlightFolio.Models;
using FlightFolio.Data;
using Microsoft.EntityFrameworkCore;

var builder = WebApplication.CreateBuilder(args);

var databasePath = Path.Combine(builder.Environment.ContentRootPath, "flights.db");

builder.Services.AddDbContext<FlightDbContext>(options =>
    options.UseSqlite($"Data Source={databasePath}"));

var app = builder.Build();

using (var scope = app.Services.CreateScope())
{
    var db = scope.ServiceProvider.GetRequiredService<FlightDbContext>();
    db.Database.EnsureCreated();
}

app.UseDefaultFiles();
app.UseStaticFiles();


app.MapPost("/flights", async (Flight flight, FlightDbContext db) =>
{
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

app.MapPut("/flights/{id:int}", async (int id, Flight updated, FlightDbContext db) =>
{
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

app.Run();