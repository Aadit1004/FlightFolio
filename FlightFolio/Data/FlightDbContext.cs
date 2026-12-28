using FlightFolio.Models;
using Microsoft.EntityFrameworkCore;

namespace FlightFolio.Data;

public class FlightDbContext : DbContext {
    public FlightDbContext(DbContextOptions<FlightDbContext> options)
        : base(options)
    {
    }

    public DbSet<Flight> Flights => Set<Flight>();
}