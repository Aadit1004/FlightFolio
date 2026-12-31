using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace FlightFolio.Migrations
{
    /// <inheritdoc />
    public partial class InitialCreate : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "Flights",
                columns: table => new
                {
                    Id = table.Column<int>(type: "INTEGER", nullable: false)
                        .Annotation("Sqlite:Autoincrement", true),
                    FlightNumber = table.Column<string>(type: "TEXT", maxLength: 6, nullable: false),
                    OriginIata = table.Column<string>(type: "TEXT", maxLength: 3, nullable: false),
                    DestinationIata = table.Column<string>(type: "TEXT", maxLength: 3, nullable: false),
                    AirlineIcao = table.Column<string>(type: "TEXT", maxLength: 3, nullable: false),
                    AircraftType = table.Column<string>(type: "TEXT", maxLength: 4, nullable: false),
                    DepartureDate = table.Column<DateOnly>(type: "TEXT", nullable: false),
                    DurationMinutes = table.Column<int>(type: "INTEGER", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Flights", x => x.Id);
                });
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "Flights");
        }
    }
}
