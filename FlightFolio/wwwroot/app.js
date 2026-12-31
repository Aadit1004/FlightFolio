const dialog = document.querySelector("#add-dialog");
const form = document.querySelector("#flight-form");
const saveButton = document.querySelector("#save");
const formStatus = document.querySelector("#form-status");
const listStatus = document.querySelector("#list-status");
const tableBody = document.querySelector("#flights");

document.querySelector("#open-form").addEventListener("click", () => {
    formStatus.textContent = "";
    dialog.showModal();
});

document.querySelector("#cancel").addEventListener("click", () => {
    dialog.close();
});

function formatDuration(totalMinutes) {
    if (totalMinutes == null) return "Unknown";

    const hours = Math.floor(totalMinutes / 60);
    const minutes = totalMinutes % 60;

    return hours === 0 ? `${minutes} min` : `${hours} h ${minutes} min`;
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

async function loadFlights() {
    try {
        const response = await fetch("/flights");
        if (!response.ok) throw new Error("Could not load flights.");

        const flights = await response.json();
        flights.sort((a, b) =>
            b.departureDate.localeCompare(a.departureDate) || b.id - a.id
        );

        tableBody.replaceChildren();

        for (const flight of flights) {
            const row = tableBody.insertRow();
            const values = [
                flight.flightNumber,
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

        listStatus.textContent = flights.length === 0 ? "No flights logged yet." : "";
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
        const response = await fetch("/flights", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(flight)
        });

        if (!response.ok) {
            const error = await response.json().catch(() => ({}));
            formStatus.textContent = error.message ?? "Could not save the flight.";
            return;
        }

        form.reset();
        dialog.close();
        await loadFlights();
    } catch {
        formStatus.textContent = "Could not reach the server.";
    } finally {
        saveButton.disabled = false;
    }
});

loadFlights();