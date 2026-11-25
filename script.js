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
        return;
    }

    try {
        convertedValue.textContent = "Loading...";
        rateValue.textContent = "";

        const url = `https://api.frankfurter.app/latest?amount=${amount}&from=${from}&to=${to}`;
        const response = await fetch(url);

        if (!response.ok) {
            throw new Error("Failed to fetch exchange rates");
        }

        const data = await response.json();
        const result = data.rates[to];
        const unitRate = result / amount;

        convertedValue.textContent = `${result.toFixed(2)} ${to}`;
        rateValue.textContent = `1 ${from} = ${unitRate.toFixed(4)} ${to}`;
    } catch (error) {
        convertedValue.textContent = "Error loading rate";
        rateValue.textContent = "";
        console.error(error);
    }
});