
// =====================================
// FINTRACK - PERSONAL FINANCE TRACKER
// =====================================

// Get HTML elements
const transactionForm = document.getElementById("transactionForm");
const typeInput = document.getElementById("type");
const amountInput = document.getElementById("amount");
const descriptionInput = document.getElementById("description");
const dateInput = document.getElementById("date");

const totalCredit = document.getElementById("totalCredit");
const totalDebit = document.getElementById("totalDebit");
const balanceElement = document.getElementById("balance");

const transactionList = document.getElementById("transactionList");
const searchInput = document.getElementById("search");
const filterInput = document.getElementById("filter");

const submitBtn = document.getElementById("submitBtn");
const cancelEdit = document.getElementById("cancelEdit");
const emptyMessage = document.getElementById("emptyMessage");


// Store transactions
let transactions = [];

try {
    const savedData = JSON.parse(
        localStorage.getItem("fintrackTransactions")
    );

    if (Array.isArray(savedData)) {
        transactions = savedData.filter(item =>
            item &&
            Number.isFinite(item.id) &&
            ["Credit", "Debit"].includes(item.type) &&
            Number.isFinite(item.amount) &&
            item.amount > 0 &&
            typeof item.description === "string" &&
            /^\d{4}-\d{2}-\d{2}$/.test(item.date)
        );
    }
} catch (error) {
    transactions = [];
}


// Edit mode
let editingId = null;


// Currency format
function formatMoney(amount) {
    return "₹" + amount.toLocaleString("en-IN", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    });
}


// Save transactions
function saveTransactions() {
    localStorage.setItem(
        "fintrackTransactions",
        JSON.stringify(transactions)
    );
}


// Calculate totals
function calculateBalance() {

    let credit = 0;
    let debit = 0;

    transactions.forEach(transaction => {

        if (transaction.type === "Credit") {
            credit += transaction.amount;
        } else {
            debit += transaction.amount;
        }

    });

    const balance = credit - debit;

    totalCredit.textContent = formatMoney(credit);
    totalDebit.textContent = formatMoney(debit);
    balanceElement.textContent = formatMoney(balance);

    balanceElement.style.color =
        balance >= 0 ? "#16875a" : "#dc5555";
}


// Display transactions
function displayTransactions() {

    transactionList.replaceChildren();

    const searchText = searchInput.value.toLowerCase();
    const filterType = filterInput.value;

    // Sort by date, oldest first, for running balance
    const sortedTransactions = [...transactions].sort((a, b) =>
        a.date.localeCompare(b.date) || a.id - b.id
    );

    let runningBalance = 0;
    let visibleCount = 0;

    sortedTransactions.forEach(transaction => {

        if (transaction.type === "Credit") {
            runningBalance += transaction.amount;
        } else {
            runningBalance -= transaction.amount;
        }

        const matchesSearch =
            transaction.description.toLowerCase().includes(searchText);

        const matchesFilter =
            filterType === "All" ||
            transaction.type === filterType;

        if (!matchesSearch || !matchesFilter) {
            return;
        }

        visibleCount++;

        const row = document.createElement("tr");

        // Date
        const dateCell = document.createElement("td");
        dateCell.textContent = transaction.date;

        // Description
        const descriptionCell = document.createElement("td");
        descriptionCell.textContent = transaction.description;

        // Credit
        const creditCell = document.createElement("td");
        creditCell.className = "credit-text";
        creditCell.textContent =
            transaction.type === "Credit"
                ? formatMoney(transaction.amount)
                : "-";

        // Debit
        const debitCell = document.createElement("td");
        debitCell.className = "debit-text";
        debitCell.textContent =
            transaction.type === "Debit"
                ? formatMoney(transaction.amount)
                : "-";

        // Available balance after this transaction
        const balanceCell = document.createElement("td");
        balanceCell.textContent = formatMoney(runningBalance);

        // Action buttons
        const actionCell = document.createElement("td");

        const editButton = document.createElement("button");
        editButton.textContent = "Edit";
        editButton.className = "action-btn edit-btn";
        editButton.addEventListener("click", () => {
            editTransaction(transaction.id);
        });

        const deleteButton = document.createElement("button");
        deleteButton.textContent = "Delete";
        deleteButton.className = "action-btn delete-btn";
        deleteButton.addEventListener("click", () => {
            deleteTransaction(transaction.id);
        });

        actionCell.append(editButton, deleteButton);

        row.append(
            dateCell,
            descriptionCell,
            creditCell,
            debitCell,
            balanceCell,
            actionCell
        );

        transactionList.appendChild(row);

    });

    emptyMessage.hidden = visibleCount !== 0;
}


// Add or update transaction
transactionForm.addEventListener("submit", function(event) {

    event.preventDefault();

    const amount = Number(amountInput.value);
    const description = descriptionInput.value.trim();
    const date = dateInput.value;
    const type = typeInput.value;

    if (
        !Number.isFinite(amount) ||
        amount <= 0 ||
        !description ||
        !date ||
        !["Credit", "Debit"].includes(type)
    ) {
        alert("Please enter valid transaction details.");
        return;
    }

    if (editingId !== null) {

        // Update existing transaction
        const transaction = transactions.find(
            item => item.id === editingId
        );

        if (transaction) {
            transaction.type = type;
            transaction.amount = amount;
            transaction.description = description;
            transaction.date = date;
        }

        editingId = null;

    } else {

        // Add new transaction
        const newTransaction = {
            id: Date.now(),
            type: type,
            amount: amount,
            description: description,
            date: date
        };

        transactions.push(newTransaction);
    }

    saveTransactions();
    resetForm();
    updateDashboard();

});


// Edit transaction
function editTransaction(id) {

    const transaction = transactions.find(
        item => item.id === id
    );

    if (!transaction) return;

    editingId = id;

    typeInput.value = transaction.type;
    amountInput.value = transaction.amount;
    descriptionInput.value = transaction.description;
    dateInput.value = transaction.date;

    submitBtn.textContent = "Update Transaction";
    cancelEdit.hidden = false;

    transactionForm.scrollIntoView({
        behavior: "smooth"
    });
}


// Delete transaction
function deleteTransaction(id) {

    const confirmed = confirm(
        "Are you sure you want to delete this transaction?"
    );

    if (!confirmed) return;

    transactions = transactions.filter(
        item => item.id !== id
    );

    if (editingId === id) {
        resetForm();
    }

    saveTransactions();
    updateDashboard();
}


// Reset form
function resetForm() {

    transactionForm.reset();

    editingId = null;

    submitBtn.textContent = "+ Add Transaction";
    cancelEdit.hidden = true;

    dateInput.value = getToday();
}


// Today's date in local timezone
function getToday() {

    const now = new Date();

    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, "0");
    const day = String(now.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
}


// Update everything
function updateDashboard() {

    calculateBalance();
    displayTransactions();

}


// Search transactions
searchInput.addEventListener("input", displayTransactions);


// Filter transactions
filterInput.addEventListener("change", displayTransactions);


// Cancel edit
cancelEdit.addEventListener("click", resetForm);


// Display current date
document.getElementById("today").textContent =
    new Date().toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric"
    });


// Initialize website
dateInput.value = getToday();

updateDashboard();
