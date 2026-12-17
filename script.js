const CURRENCIES = {
    USD: "US Dollar", EUR: "Euro", CNY: "Chinese Yuan", JPY: "Japanese Yen",
    GBP: "British Pound", CHF: "Swiss Franc", RUB: "Russian Ruble",
    KGS: "Kyrgyz Som", KZT: "Kazakh Tenge", TRY: "Turkish Lira"
};

const byId = (id) => document.getElementById(id);
const form = byId("converter-form");
const fromSelect = byId("from-currency");
const toSelect = byId("to-currency");
const amountInput = byId("amount");
const convertedValue = byId("converted-value");
const rateValue = byId("rate-value");

// Локальное хранилище
function load(key) {
    try {
        const value = JSON.parse(localStorage.getItem(key));
        return Array.isArray(value) ? value : [];
    } catch {
        return [];
    }
}

function save(key, value) {
    try {
        localStorage.setItem(key, JSON.stringify(value));
    } catch (error) {
        console.error(error);
    }
}

let conversions = load("conversions");
let favorites = load("favorites");

// ---------- API ----------
async function getRates(base) {
    const response = await fetch(`https://open.er-api.com/v6/latest/${base}`);
    if (!response.ok) throw new Error("Failed to fetch exchange rates");
    const data = await response.json();
    if (data.result !== "success") throw new Error("Rates unavailable");
    return data.rates;
}

// ---------- Favorites ----------
function renderCurrencies() {
    // favorite currencies go to the top of both lists
    const codes = Object.keys(CURRENCIES)
        .sort((a, b) => favorites.includes(b) - favorites.includes(a));

    [fromSelect, toSelect].forEach((select) => {
        const current = select.value;
        select.innerHTML = codes.map((code) =>
            `<option value="${code}">${favorites.includes(code) ? "★ " : ""}${code} - ${CURRENCIES[code]}</option>`
        ).join("");
        if (current) select.value = current;
    });

    byId("favorites").innerHTML = favorites.length
        ? "Favorites: " + favorites.map((code) =>
            `<button type="button" class="chip" data-code="${code}">${code}</button>`).join("")
        : "Press ★ to add a currency to favorites";
    updateStars();
}

function updateStars() {
    document.querySelectorAll(".fav-btn").forEach((button) => {
        button.setAttribute("aria-pressed", favorites.includes(byId(button.dataset.for).value));
    });
}

document.querySelectorAll(".fav-btn").forEach((button) => {
    button.addEventListener("click", () => {
        const code = byId(button.dataset.for).value;
        favorites = favorites.includes(code)
            ? favorites.filter((item) => item !== code)
            : [...favorites, code];
        save("favorites", favorites);
        renderCurrencies();
    });
});

// click on a favorite selects it as the target currency
byId("favorites").addEventListener("click", (event) => {
    const code = event.target.dataset.code;
    if (!code) return;
    toSelect.value = code;
    updateStars();
    loadChart();
});

[fromSelect, toSelect].forEach((select) => select.addEventListener("change", () => {
    updateStars();
    loadChart();
}));

// Конвертация валют
form.addEventListener("submit", async (event) => {
    event.preventDefault();

    const from = fromSelect.value;
    const to = toSelect.value;
    const amount = parseFloat(amountInput.value);

    if (isNaN(amount) || amount <= 0) {
        convertedValue.textContent = "Enter a valid amount";
        rateValue.textContent = "";
        return;
    }

    try {
        convertedValue.textContent = "Loading...";
        rateValue.textContent = "";

        const rate = from === to ? 1 : (await getRates(from))[to];
        if (!rate) throw new Error("Rate not found");

        const result = `${(amount * rate).toFixed(2)} ${to}`;
        convertedValue.textContent = result;
        rateValue.textContent = `1 ${from} = ${rate.toFixed(4)} ${to}`;

        conversions.unshift({
            id: Date.now(),
            text: `${amount.toFixed(2)} ${from} = ${result}`,
            date: new Date().toLocaleString()
        });
        conversions = conversions.slice(0, 50);
        save("conversions", conversions);
        renderHistory();
    } catch (error) {
        convertedValue.textContent = "Error loading rate";
        console.error(error);
    }
});

// История сохханенных конвертаций
function renderHistory() {
    byId("history-list").innerHTML = conversions.length
        ? conversions.map((item) =>
            `<li><span>${item.text}<small>${item.date}</small></span>
             <button type="button" class="delete-btn" data-id="${item.id}">Delete</button></li>`).join("")
        : "<li>No conversions yet</li>";
    byId("clear-history").hidden = !conversions.length;
}

byId("history-list").addEventListener("click", (event) => {
    const id = Number(event.target.dataset.id);
    if (!id) return;
    conversions = conversions.filter((item) => item.id !== id);
    save("conversions", conversions);
    renderHistory();
});

byId("clear-history").addEventListener("click", () => {
    conversions = [];
    save("conversions", conversions);
    renderHistory();
});

// Сравнение валют
byId("compare-options").innerHTML = Object.keys(CURRENCIES).map((code) =>
    `<label><input type="checkbox" value="${code}" ${["USD", "EUR", "KGS"].includes(code) ? "checked" : ""}> ${code}</label>`
).join("");

byId("compare-btn").addEventListener("click", async () => {
    const list = byId("compare-results");
    const from = fromSelect.value;
    const amount = parseFloat(amountInput.value);
    const codes = [...document.querySelectorAll("#compare-options input:checked")]
        .map((input) => input.value)
        .filter((code) => code !== from);

    if (!(amount > 0) || !codes.length) {
        list.innerHTML = "<li>Enter an amount and choose at least one other currency</li>";
        return;
    }

    try {
        list.innerHTML = "<li>Loading...</li>";
        const rates = await getRates(from);
        list.innerHTML = codes.map((code) =>
            `<li><span>${amount.toFixed(2)} ${from}</span><strong>${(amount * rates[code]).toFixed(2)} ${code}</strong></li>`
        ).join("");
    } catch (error) {
        list.innerHTML = "<li>Error loading rates</li>";
        console.error(error);
    }
});

// График изменения курса
let chart;
let days = 7;
let chartRequest = 0;

async function loadChart() {
    const request = ++chartRequest; // ignore outdated responses
    const from = fromSelect.value;
    const to = toSelect.value;
    const message = byId("chart-message");

    if (chart) chart.destroy();
    chart = null;

    if (from === to) {
        message.textContent = "Choose two different currencies";
        return;
    }

    try {
        message.textContent = "Loading...";
        const start = new Date(Date.now() - days * 86400000).toISOString().slice(0, 10);
        const response = await fetch(
            `https://api.frankfurter.dev/v2/rates?from=${start}&base=${from}&quotes=${to}`);
        if (!response.ok) throw new Error("Failed to fetch history");
        const data = await response.json();
        if (request !== chartRequest) return;
        if (!data.length) throw new Error("No data");

        message.textContent = `1 ${from} in ${to}`;
        chart = new Chart(byId("rate-chart"), {
            type: "line",
            data: {
                labels: data.map((day) => day.date.slice(5)),
                datasets: [{
                    data: data.map((day) => day.rate),
                    borderColor: "#2563eb",
                    pointRadius: 2
                }]
            },
            options: {
                maintainAspectRatio: false,
                plugins: { legend: { display: false } }
            }
        });
    } catch (error) {
        if (request !== chartRequest) return;
        message.textContent = "Chart is unavailable, try again later";
        console.error(error);
    }
}

document.querySelectorAll("[data-days]").forEach((button) => {
    button.addEventListener("click", () => {
        days = Number(button.dataset.days);
        document.querySelectorAll("[data-days]").forEach((item) =>
            item.classList.toggle("active", item === button));
        loadChart();
    });
});

// Стартовые значения
renderCurrencies();
fromSelect.value = "CNY";
toSelect.value = "USD";
updateStars();
renderHistory();
loadChart();

// Кюар код
const qrElement = byId("qrcode");

if (qrElement && typeof QRCode !== "undefined") {
    try {
        new QRCode(qrElement, {
            text: window.location.href,
            width: 150,
            height: 150,
            colorDark: "#1f2937",
            colorLight: "#ffffff",
            correctLevel: QRCode.CorrectLevel.M
        });
    } catch (error) {
        console.error(error);
    }
}
