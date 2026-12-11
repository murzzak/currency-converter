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
