const form = document.getElementById("converter-form");
const fromSelect = document.getElementById("from-currency");
const toSelect = document.getElementById("to-currency");
const amountInput = document.getElementById("amount");
const convertedValue = document.getElementById("converted-value");
const rateValue = document.getElementById("rate-value");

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

    if (from === to) {
        convertedValue.textContent = `${amount.toFixed(2)} ${to}`;
        rateValue.textContent = `1 ${from} = 1 ${to}`;
        saveConversionHistory(amount, from, to, amount, 1);
        return;
    }

    try {
        convertedValue.textContent = "Loading...";
        rateValue.textContent = "";

        const url = `https://open.er-api.com/v6/latest/${from}`;
        const response = await fetch(url);

        if (!response.ok) {
            throw new Error("Failed to fetch exchange rates");
        }

        const data = await response.json();
        const rate = data.rates[to];

        if (!rate) {
            throw new Error("Rate not found");
        }

        const result = amount * rate;

        convertedValue.textContent = `${result.toFixed(2)} ${to}`;
        rateValue.textContent = `1 ${from} = ${rate.toFixed(4)} ${to}`;
        saveConversionHistory(amount, from, to, result, rate);
    } catch (error) {
        convertedValue.textContent = "Error loading rate";
        rateValue.textContent = "";
        console.error(error);
    }
});

const qrElement = document.getElementById("qrcode");

if (qrElement && typeof QRCode !== "undefined") {
    new QRCode(qrElement, {
        text: window.location.href,
        width: 150,
        height: 150,
        colorDark: "#1f2937",
        colorLight: "#ffffff",
        correctLevel: QRCode.CorrectLevel.H
    });
}

// Theme switcher
const themeButton = document.createElement("button");

themeButton.textContent = "🌙 Dark theme";
themeButton.id = "theme-toggle";
themeButton.type = "button";

document.body.appendChild(themeButton);

// Load saved theme
if (localStorage.getItem("theme") === "dark") {
    document.body.classList.add("dark-theme");
}

function updateThemeButton() {
    if (document.body.classList.contains("dark-theme")) {
        themeButton.textContent = "☀️ Light theme";
    } else {
        themeButton.textContent = "🌙 Dark theme";
    }
}

updateThemeButton();

themeButton.addEventListener("click", function() {
    document.body.classList.toggle("dark-theme");

    if (document.body.classList.contains("dark-theme")) {
        localStorage.setItem("theme", "dark");
    } else {
        localStorage.setItem("theme", "light");
    }

    updateThemeButton();
});


// ==========================================
// 1.История валют
// ==========================================

let conversionHistory =
    JSON.parse(localStorage.getItem("conversion-history")) || [];

function saveConversionHistory(amount, from, to, result, rate) {
    const operation = {
        amount: amount,
        from: from,
        to: to,
        result: result,
        rate: rate,
        date: new Date().toLocaleString()
    };

    conversionHistory.unshift(operation);

    localStorage.setItem(
        "conversion-history",
        JSON.stringify(conversionHistory)
    );

    renderConversionHistory();
}

function renderConversionHistory() {
    const historyList = document.getElementById("conversion-history-list");

    historyList.innerHTML = "";

    if (conversionHistory.length === 0) {
        historyList.textContent = "No conversions yet.";
        return;
    }

    conversionHistory.forEach(function(operation, index) {
        const item = document.createElement("div");
        item.className = "converter-history-item";

        const text = document.createElement("p");

        text.textContent =
            `${operation.amount} ${operation.from} = ` +
            `${operation.result.toFixed(2)} ${operation.to}`;

        const date = document.createElement("small");
        date.textContent = operation.date;

        const deleteButton = document.createElement("button");
        deleteButton.textContent = "Delete";

        deleteButton.addEventListener("click", function() {
            conversionHistory.splice(index, 1);

            localStorage.setItem(
                "conversion-history",
                JSON.stringify(conversionHistory)
            );

            renderConversionHistory();
        });

        item.appendChild(text);
        item.appendChild(date);
        item.appendChild(deleteButton);

        historyList.appendChild(item);
    });
}

document.getElementById("clear-conversion-history")
    .addEventListener("click", function() {
        conversionHistory = [];

        localStorage.setItem(
            "conversion-history",
            JSON.stringify(conversionHistory)
        );

        renderConversionHistory();
    });

renderConversionHistory();


// ==========================================
// 2. Любимые валюты
// ==========================================

let favoriteCurrencies =
    JSON.parse(localStorage.getItem("favorite-currencies")) || [];

function renderFavoriteCurrencies() {
    const favoritesList = document.getElementById("favorite-currencies-list");

    favoritesList.innerHTML = "";

    if (favoriteCurrencies.length === 0) {
        favoritesList.textContent = "No favorite currencies yet.";
        return;
    }

    favoriteCurrencies.forEach(function(currency) {
        const item = document.createElement("div");
        item.className = "converter-favorite-item";

        const selectButton = document.createElement("button");
        selectButton.textContent = currency;

        // Use favorite currency as the source currency
        selectButton.addEventListener("click", function() {
            fromSelect.value = currency;
        });

        const deleteButton = document.createElement("button");
        deleteButton.textContent = "×";

        deleteButton.addEventListener("click", function() {
            favoriteCurrencies = favoriteCurrencies.filter(
                function(item) {
                    return item !== currency;
                }
            );

            localStorage.setItem(
                "favorite-currencies",
                JSON.stringify(favoriteCurrencies)
            );

            renderFavoriteCurrencies();
        });

        item.appendChild(selectButton);
        item.appendChild(deleteButton);

        favoritesList.appendChild(item);
    });
}

document.getElementById("add-favorite-currencies")
    .addEventListener("click", function() {
        const currencies = [fromSelect.value, toSelect.value];

        currencies.forEach(function(currency) {
            if (!favoriteCurrencies.includes(currency)) {
                favoriteCurrencies.push(currency);
            }
        });

        localStorage.setItem(
            "favorite-currencies",
            JSON.stringify(favoriteCurrencies)
        );

        renderFavoriteCurrencies();
    });

renderFavoriteCurrencies();


// ==========================================
// 3. Сравнение валют
// ==========================================

const compareOptions = document.getElementById("compare-currency-options");
// Create checkboxes for available currencies
Array.from(toSelect.options).forEach(function(option) {
    if (!option.value) {
        return;
    }
    const label = document.createElement("label");
    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.value = option.value;
    label.appendChild(checkbox);
    label.appendChild(document.createTextNode(" " + option.value));
    compareOptions.appendChild(label);
});
document.getElementById("compare-currencies-button")
    .addEventListener("click", async function() {
        const base = fromSelect.value;
        const amount = parseFloat(amountInput.value);
        const selected = compareOptions.querySelectorAll("input:checked");
        const currencies = Array.from(selected).map(function(item) {
            return item.value;
        }).filter(function(currency) {
            return currency !== base;
        });
        const results = document.getElementById("comparison-results");
        results.innerHTML = "";
        if (isNaN(amount) || amount <= 0) {
            results.textContent = "Enter a valid amount.";
            return;
        }
        if (currencies.length === 0) {
            results.textContent = "Select at least one different currency.";
            return;
        }
        try {
            results.textContent = "Loading comparison...";
            const response = await fetch(
                `https://open.er-api.com/v6/latest/${base}`
            );
            if (!response.ok) {
                throw new Error("Failed to load rates");
            }
            const data = await response.json();
            if (data.result !== "success") {
                throw new Error("API error");
            }
            results.innerHTML = "";
            currencies.forEach(function(currency) {
                const rate = data.rates[currency];
                if (!rate) {
                    return;
                }
                const result = document.createElement("p");
                result.textContent =
                    `${amount} ${base} = ${(amount * rate).toFixed(2)} ${currency}`;

                results.appendChild(result);
            });

        } catch (error) {
            console.error(error);
            results.textContent = "Unable to compare currencies.";
        }
    });


// ==========================================
// 4. Курс валют
// ==========================================

const chartCanvas = document.getElementById("exchange-chart");
const chartContext = chartCanvas.getContext("2d");
const chartMessage = document.getElementById("chart-message");
async function loadExchangeChart(days) {
    const base = fromSelect.value;
    const quote = toSelect.value;
    if (base === quote) {
        chartMessage.textContent = "Choose two different currencies.";
        chartContext.clearRect(0, 0, chartCanvas.width, chartCanvas.height);
        return;
    }
    const endDate = new Date();
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);
    function formatDate(date) {
        return date.getFullYear() + "-" +
            String(date.getMonth() + 1).padStart(2, "0") + "-" +
            String(date.getDate()).padStart(2, "0");
    }
    const url =
        `https://api.frankfurter.dev/v2/rates?` +
        `base=${base}&quotes=${quote}` +
        `&from=${formatDate(startDate)}` +
        `&to=${formatDate(endDate)}`;
    try {
        chartMessage.textContent = "Loading chart...";
        const response = await fetch(url);
        if (!response.ok) {
            throw new Error("Historical rates are unavailable");
        }
        const data = await response.json();

        if (!Array.isArray(data) || data.length === 0) {
            throw new Error("No historical data found");
        }
        drawExchangeChart(data);

        chartMessage.textContent =
            `Exchange rate: ${base} to ${quote} (${days} days)`;
    } catch (error) {
        console.error(error);
        chartMessage.textContent =
            "Historical data is unavailable for this currency pair.";
        chartContext.clearRect(
            0, 0, chartCanvas.width, chartCanvas.height
        );
    }
}
function drawExchangeChart(data) {
    const ctx = chartContext;
    const width = chartCanvas.width;
    const height = chartCanvas.height;
    ctx.clearRect(0, 0, width, height);
    const rates = data.map(function(item) {
        return item.rate;
    });
    const minRate = Math.min(...rates);
    const maxRate = Math.max(...rates);
    const padding = 40;
    const chartWidth = width - padding * 2;
    const chartHeight = height - padding * 2;
    const difference = maxRate - minRate || 1;
    ctx.beginPath();
    ctx.strokeStyle = "#2563eb";
    ctx.lineWidth = 3;
    rates.forEach(function(rate, index) {
        const x = padding +
            index * chartWidth / Math.max(rates.length - 1, 1);
        const y = height - padding -
            ((rate - minRate) / difference) * chartHeight;
        if (index === 0) {
            ctx.moveTo(x, y);
        } else {
            ctx.lineTo(x, y);
        }
    });
}
// Кнопки для отслеживания 7 дней
document.getElementById("chart-7-days")
    .addEventListener("click", function() {
        loadExchangeChart(7);
    });

document.getElementById("chart-30-days")
    .addEventListener("click", function() {
        loadExchangeChart(30);
    });
loadExchangeChart(7);
