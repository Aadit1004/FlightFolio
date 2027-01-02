const dialog = document.querySelector("#add-dialog");
const form = document.querySelector("#flight-form");
const formHeading = document.querySelector("#add-heading");
const saveButton = document.querySelector("#save");
const formStatus = document.querySelector("#form-status");
const listStatus = document.querySelector("#list-status");
const tableBody = document.querySelector("#flights");

const detailsDialog = document.querySelector("#details-dialog");
const details = document.querySelector("#details");
const detailsStatus = document.querySelector("#details-status");
const editButton = document.querySelector("#edit");
const deleteButton = document.querySelector("#delete");

let selected = null;  // flight shown in the details pop-up
let editingId = null; // null means the form is adding a new flight
let selectedYear = null; // null means all years

const mainMap = createRouteMap("main-map");
let detailsMap = null; // created the first time the pop-up opens

function formatDuration(totalMinutes) {
    if (totalMinutes == null) return "Unknown";

    const hours = Math.floor(totalMinutes / 60);
    const minutes = String(totalMinutes % 60).padStart(2, "0");

    return `${hours} hr ${minutes} min`;
}

// Turns a code into "CODE - Full name"
async function describe(kind, code) {
    if (!code) return "Unknown";
    try {
        const response = await fetch(`/${kind}/${encodeURIComponent(code)}`);
        if (!response.ok) return code;
        const item = await response.json();
        return `${code} - ${item.name}`;
    } catch {
        return code;
    }
}

function describeAll(flight) {
    return Promise.all([
        describe("airports", flight.originIata),
        describe("airports", flight.destinationIata),
        describe("airlines", flight.airlineIcao),
        describe("aircraft", flight.aircraftType)
    ]);
}

// Shared by the airport, airline and aircraft fields
function setupPicker(input) {
    // Airports send "iata"; airlines and aircraft send "code"
    const codeOf = (item) => item.code ?? item.iata;

    const list = document.createElement("ul");
    list.className = "options";
    list.setAttribute("role", "listbox");
    list.hidden = true;
    input.parentElement.after(list);

    let results = [];
    let active = 0;

    const select = (code) => {
        input.dataset.code = code;
        input.setCustomValidity(code ? "" : "Pick an option from the list.");
    };
    const close = () => { list.hidden = true; };
    const choose = (item) => {
        input.value = `${codeOf(item)} - ${item.name}`;
        select(codeOf(item));
        close();
    };
    // Used to pre-fill the field when editing
    input.fill = (code, label) => {
        input.value = label;
        select(code);
    };
    const render = () => {
        list.replaceChildren(...results.map((result, i) => {
            const item = document.createElement("li");
            item.setAttribute("role", "option");
            item.className = i === active ? "active" : "";
            item.textContent = `${codeOf(result)} - ${result.name}`;
            item.addEventListener("mousedown", (e) => { e.preventDefault(); choose(result); });
            return item;
        }));
        list.hidden = results.length === 0;
    };

    input.addEventListener("input", async () => {
        select("");
        results = [];
        close();
        const query = input.value;
        const response = await fetch(`/${input.dataset.picker}?q=${encodeURIComponent(query)}`);
        if (!response.ok || query !== input.value) return; // ignore outdated replies
        results = await response.json();
        active = 0;
        render();
    });

    input.addEventListener("keydown", (e) => {
        if (list.hidden) return;
        if (e.key === "ArrowDown" || e.key === "ArrowUp") {
            e.preventDefault();
            const step = e.key === "ArrowDown" ? 1 : -1;
            active = (active + step + results.length) % results.length;
            render();
        } else if (e.key === "Enter") {
            e.preventDefault();
            choose(results[active]);
        } else if (e.key === "Tab") {
            choose(results[active]);
        } else if (e.key === "Escape") {
            e.preventDefault(); // close the list, not the dialog
            close();
        }
    });

    input.addEventListener("blur", close);
    form.addEventListener("reset", () => { select(""); close(); });
    select("");
}

document.querySelectorAll("[data-picker]").forEach(setupPicker);

function openForm(title, buttonText) {
    formHeading.textContent = title;
    saveButton.textContent = buttonText;
    formStatus.textContent = "";
    dialog.showModal();
}

function showEntries(entries) {
    details.replaceChildren(...entries.flatMap(([label, value]) => {
        const term = document.createElement("dt");
        term.textContent = label;
        const description = document.createElement("dd");
        description.textContent = value;
        return [term, description];
    }));
}

async function showDetails(flight) {
    selected = flight;
    detailsStatus.textContent = "";

    const entries = (origin, destination, airline, aircraft) => [
        ["Flight", flight.flightNumber],
        ["Origin", origin],
        ["Destination", destination],
        ["Airline", airline],
        ["Aircraft", aircraft || "Unknown"],
        ["Date", flight.departureDate],
        ["Duration", formatDuration(flight.durationMinutes)]
    ];

    // Show codes straight away, then swap in the full names
    showEntries(entries(flight.originIata, flight.destinationIata,
        flight.airlineIcao, flight.aircraftType));
    detailsDialog.showModal();
    detailsMap ??= createRouteMap("details-map");
    detailsMap.show([flight]);

    const names = await describeAll(flight);
    if (selected === flight) showEntries(entries(...names));
}

document.querySelector("#open-form").addEventListener("click", () => {
    editingId = null;
    form.reset();
    openForm("Add a flight", "Add flight");
});

document.querySelector("#cancel").addEventListener("click", () => dialog.close());
document.querySelector("#close-details").addEventListener("click", () => detailsDialog.close());

editButton.addEventListener("click", async () => {
    const flight = selected;
    editButton.disabled = true;
    const names = await describeAll(flight);
    editButton.disabled = false;
    if (!detailsDialog.open || selected !== flight) return;

    detailsDialog.close();
    editingId = flight.id;
    form.reset();

    const fields = form.elements;
    const codes = [flight.originIata, flight.destinationIata, flight.airlineIcao, flight.aircraftType];
    [fields.originIata, fields.destinationIata, fields.airlineIcao, fields.aircraftType]
        .forEach((input, i) => input.fill(codes[i], codes[i] ? names[i] : ""));

    fields.flightNumber.value = flight.flightNumber;
    fields.departureDate.value = flight.departureDate;
    fields.hours.value = Math.floor((flight.durationMinutes ?? 0) / 60);
    fields.minutes.value = (flight.durationMinutes ?? 0) % 60;

    openForm("Edit flight", "Save changes");
});

deleteButton.addEventListener("click", async () => {
    if (!confirm(`Delete flight ${selected.flightNumber}?`)) return;

    deleteButton.disabled = true;
    try {
        const response = await fetch(`/flights/${selected.id}`, { method: "DELETE" });
        if (!response.ok) {
            detailsStatus.textContent = "Could not delete the flight.";
            return;
        }
        detailsDialog.close();
        await loadFlights();
    } catch {
        detailsStatus.textContent = "Could not reach the server.";
    } finally {
        deleteButton.disabled = false;
    }
});

function renderYearFilter(years) {
    const buttons = [...years, null].map((year) => {
        const button = document.createElement("button");
        button.type = "button";
        button.textContent = year ?? "All";
        button.setAttribute("aria-pressed", String(year === selectedYear));
        button.addEventListener("click", () => {
            selectedYear = year;
            loadFlights();
        });
        return button;
    });
    document.querySelector("#year-filter").replaceChildren(...buttons);
}

function renderStats(stats) {
    const top = (item) =>
        item ? `${item.code} - ${item.name} (${item.count})` : "—";

    const entries = [
        ["Flights", stats.flights],
        ["Time in the air", stats.flights ? formatDuration(stats.totalMinutes) : "—"],
        ["Distance", stats.flights ? `${stats.distanceKm.toLocaleString("en")} km` : "—"],
        ["Countries visited", stats.countries],
        ["Airports visited", stats.airports],
        ["Top airport", top(stats.topAirport)],
        ["Top airline", top(stats.topAirline)],
        ["Top aircraft", top(stats.topAircraft)]
    ];

    document.querySelector("#stats").replaceChildren(...entries.map(([label, value]) => {
        const card = document.createElement("div");
        const term = document.createElement("dt");
        term.textContent = label;
        const description = document.createElement("dd");
        description.textContent = value;
        card.append(term, description);
        return card;
    }));
}

// Adds ?year= when a year is selected
function withYear(url) {
    return selectedYear === null ? url : `${url}?year=${selectedYear}`;
}

async function getJson(url) {
    const response = await fetch(url);
    if (!response.ok) throw new Error(`Could not load ${url}`);
    return response.json();
}

// Year filter: decides which year the page is showing
async function loadYears() {
    const years = await getJson("/flights/years");

    // The last flight of the selected year may have just been deleted
    if (selectedYear !== null && !years.includes(selectedYear)) {
        selectedYear = null;
    }
    renderYearFilter(years);
}

async function loadStats() {
    const year = selectedYear;
    const stats = await getJson(withYear("/stats"));
    if (year === selectedYear) renderStats(stats);
}

async function loadList() {
    const year = selectedYear;
    const flights = await getJson(withYear("/flights"));
    if (year !== selectedYear) return; // the filter changed while loading

    flights.sort((a, b) =>
        b.departureDate.localeCompare(a.departureDate) || b.id - a.id
    );

    mainMap.show(flights);
    tableBody.replaceChildren();

    for (const flight of flights) {
        const row = tableBody.insertRow();
        row.addEventListener("click", () => showDetails(flight));

        // A real button so the row also works from the keyboard
        const button = document.createElement("button");
        button.type = "button";
        button.className = "link";
        button.textContent = flight.flightNumber;
        row.insertCell().append(button);

        const values = [
            flight.originIata,
            flight.destinationIata,
            flight.airlineIcao,
            flight.departureDate,
            formatDuration(flight.durationMinutes)
        ];

        for (const value of values) {
            row.insertCell().textContent = value;
        }
    }

    document.querySelector(".table-wrap").hidden = flights.length === 0;
    listStatus.textContent = flights.length === 0
        ? "No flights recorded. Add your first flight to get started."
        : "";
}

async function loadFlights() {
    try {
        await loadYears();
        await Promise.all([loadStats(), loadList()]);
    } catch {
        listStatus.textContent = "Could not load flights. Refresh the page to try again.";
    }
}

form.addEventListener("submit", async (event) => {
    event.preventDefault();

    const fields = new FormData(form);
    const hours = Number(fields.get("hours"));
    const minutes = Number(fields.get("minutes"));
    const durationMinutes = hours * 60 + minutes;

    if (durationMinutes <= 0) {
        formStatus.textContent = "Enter a duration greater than zero.";
        return;
    }

    const flight = {
        flightNumber: fields.get("flightNumber").trim().toUpperCase(),
        originIata: form.elements.originIata.dataset.code,
        destinationIata: form.elements.destinationIata.dataset.code,
        airlineIcao: form.elements.airlineIcao.dataset.code,
        aircraftType: form.elements.aircraftType.dataset.code,
        departureDate: fields.get("departureDate"),
        durationMinutes
    };

    saveButton.disabled = true;
    formStatus.textContent = "Saving…";

    try {
        const url = editingId === null ? "/flights" : `/flights/${editingId}`;
        const response = await fetch(url, {
            method: editingId === null ? "POST" : "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(flight)
        });

        if (!response.ok) {
            const error = await response.json().catch(() => ({}));
            formStatus.textContent = error.message ?? "Could not save the flight.";
            return;
        }

        // Don't let the year filter hide the flight that was just saved
        if (selectedYear !== null && Number(flight.departureDate.slice(0, 4)) !== selectedYear) {
            selectedYear = null;
        }

        dialog.close();
        await loadFlights();
    } catch {
        formStatus.textContent = "Could not reach the server.";
    } finally {
        saveButton.disabled = false;
    }
});

loadFlights();