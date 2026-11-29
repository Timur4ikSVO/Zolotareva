const categories = {
  income: ["Зарплата", "Стипендия", "Подарок", "Другое"],
  expense: ["Продукты", "Транспорт", "Учёба", "Развлечения", "Здоровье", "Другое"]
};

let operations = [];
try {
  const saved = JSON.parse(localStorage.getItem("operations") || "[]");
  operations = Array.isArray(saved) ? saved : [];
} catch (error) {
  operations = [];
}

const form = document.getElementById("operationForm");
const type = document.getElementById("type");
const category = document.getElementById("category");
const date = document.getElementById("date");
const amount = document.getElementById("amount");
const comment = document.getElementById("comment");
const editId = document.getElementById("editId");
const message = document.getElementById("message");

function money(value) {
  return Number(value).toLocaleString("ru-RU", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2
  }) + " ₽";
}

function saveData() {
  localStorage.setItem("operations", JSON.stringify(operations));
}

function fillCategories() {
  category.innerHTML = "";
  categories[type.value].forEach(item => {
    const option = document.createElement("option");
    option.value = item;
    option.textContent = item;
    category.appendChild(option);
  });
}

function updateFilterCategories() {
  const select = document.getElementById("filterCategory");
  const current = select.value;
  const all = [...new Set([...categories.income, ...categories.expense])];
  select.innerHTML = '<option value="all">Все категории</option>';
  all.forEach(item => {
    const option = document.createElement("option");
    option.value = item;
    option.textContent = item;
    select.appendChild(option);
  });
  select.value = current;
}

function getMonthOperations() {
  const month = document.getElementById("filterMonth").value;
  return operations.filter(item => !month || item.date.startsWith(month));
}

function showSummary() {
  const income = getMonthOperations()
    .filter(item => item.type === "income")
    .reduce((sum, item) => sum + item.amount, 0);
  const expense = getMonthOperations()
    .filter(item => item.type === "expense")
    .reduce((sum, item) => sum + item.amount, 0);
  const balance = operations.reduce((sum, item) => {
    return sum + (item.type === "income" ? item.amount : -item.amount);
  }, 0);

  document.getElementById("balance").textContent = money(balance);
  document.getElementById("monthIncome").textContent = money(income);
  document.getElementById("monthExpense").textContent = money(expense);
  document.getElementById("monthDifference").textContent = money(income - expense);
}

function showOperations() {
  const filterType = document.getElementById("filterType").value;
  const filterCategory = document.getElementById("filterCategory").value;
  const month = document.getElementById("filterMonth").value;
  const list = document.getElementById("operations");

  const result = operations.filter(item => {
    return (filterType === "all" || item.type === filterType) &&
      (filterCategory === "all" || item.category === filterCategory) &&
      (!month || item.date.startsWith(month));
  }).sort((a, b) => b.date.localeCompare(a.date));

  list.innerHTML = "";
  if (result.length === 0) {
    list.innerHTML = '<div class="empty">Операций нет</div>';
    return;
  }

  result.forEach(item => {
    const row = document.createElement("div");
    row.className = "operation";

    const info = document.createElement("div");
    info.className = "operation-info";
    const title = document.createElement("strong");
    title.textContent = item.category;
    const details = document.createElement("span");
    details.textContent = item.date + (item.comment ? " · " + item.comment : "");
    info.append(title, details);

    const right = document.createElement("div");
    right.className = "operation-right";
    const sum = document.createElement("strong");
    sum.className = item.type;
    sum.textContent = (item.type === "income" ? "+" : "−") + money(item.amount);
    const actions = document.createElement("div");
    actions.className = "operation-actions";

    const edit = document.createElement("button");
    edit.className = "secondary";
    edit.textContent = "Изменить";
    edit.addEventListener("click", () => editOperation(item.id));

    const remove = document.createElement("button");
    remove.className = "secondary";
    remove.textContent = "Удалить";
    remove.addEventListener("click", () => deleteOperation(item.id));

    actions.append(edit, remove);
    right.append(sum, actions);
    row.append(info, right);
    list.appendChild(row);
  });
}

function showChart() {
  const monthData = getMonthOperations();
  const totalsBox = document.getElementById("categoryTotals");
  const chartBox = document.getElementById("categorySummary");
  const month = document.getElementById("filterMonth").value;

  document.getElementById("chartMonth").textContent =
    month ? "Выбранный месяц: " + month : "Все месяцы";
  totalsBox.innerHTML = "";
  chartBox.innerHTML = "";

  if (monthData.length === 0) {
    totalsBox.innerHTML = '<div class="empty">Нет данных</div>';
    chartBox.innerHTML = '<div class="empty">Нет данных</div>';
    return;
  }

  const totals = {};
  monthData.forEach(item => {
    if (!totals[item.category]) {
      totals[item.category] = { income: 0, expense: 0 };
    }
    totals[item.category][item.type] += item.amount;
  });

  Object.entries(totals).forEach(([name, value]) => {
    const row = document.createElement("div");
    row.className = "total-row";
    const title = document.createElement("strong");
    title.textContent = name;
    const sums = document.createElement("span");
    sums.textContent = "Доходы: " + money(value.income) +
      " · Расходы: " + money(value.expense);
    row.append(title, sums);
    totalsBox.appendChild(row);
  });

  const expenses = monthData.filter(item => item.type === "expense");
  if (expenses.length === 0) {
    chartBox.innerHTML = '<div class="empty">Нет данных по расходам</div>';
    return;
  }

  const expenseTotals = {};
  expenses.forEach(item => {
    expenseTotals[item.category] = (expenseTotals[item.category] || 0) + item.amount;
  });
  const totalExpenses = Object.values(expenseTotals).reduce((sum, value) => sum + value, 0);

  Object.entries(expenseTotals).forEach(([name, value]) => {
    const share = Math.round(value / totalExpenses * 100);
    const row = document.createElement("div");
    row.className = "category-row";
    const top = document.createElement("div");
    top.className = "category-top";
    const label = document.createElement("span");
    label.textContent = name;
    const sum = document.createElement("strong");
    sum.textContent = share + "% (" + money(value) + ")";
    top.append(label, sum);
    const bar = document.createElement("div");
    bar.className = "bar";
    const fill = document.createElement("span");
    fill.style.width = share + "%";
    bar.appendChild(fill);
    row.append(top, bar);
    chartBox.appendChild(row);
  });
}

function render() {
  showSummary();
  showOperations();
  showChart();
}

function editOperation(id) {
  const item = operations.find(operation => operation.id === id);
  if (!item) return;
  editId.value = item.id;
  date.value = item.date;
  type.value = item.type;
  fillCategories();
  category.value = item.category;
  amount.value = item.amount;
  comment.value = item.comment;
  document.getElementById("formTitle").textContent = "Изменить операцию";
  document.getElementById("saveButton").textContent = "Сохранить";
  document.getElementById("cancelButton").classList.remove("hidden");
  window.scrollTo(0, 0);
}

function resetForm() {
  form.reset();
  editId.value = "";
  date.value = new Date().toISOString().slice(0, 10);
  type.value = "expense";
  fillCategories();
  document.getElementById("formTitle").textContent = "Добавить операцию";
  document.getElementById("saveButton").textContent = "Добавить";
  document.getElementById("cancelButton").classList.add("hidden");
  message.textContent = "";
}

function deleteOperation(id) {
  if (!confirm("Удалить эту операцию?")) return;
  operations = operations.filter(item => item.id !== id);
  saveData();
  render();
}

form.addEventListener("submit", event => {
  event.preventDefault();
  const rawSum = amount.value.trim();
  const sum = Number(rawSum);

  if (!date.value || rawSum === "" || !Number.isFinite(sum) || sum <= 0) {
    message.textContent = "Введите сумму числом больше нуля.";
    return;
  }

  const item = {
    id: editId.value || String(Date.now()),
    date: date.value,
    type: type.value,
    category: category.value,
    amount: sum,
    comment: comment.value.trim()
  };

  if (editId.value) {
    operations = operations.map(old => old.id === editId.value ? item : old);
  } else {
    operations.push(item);
  }

  saveData();
  resetForm();
  render();
});

type.addEventListener("change", fillCategories);
document.getElementById("cancelButton").addEventListener("click", resetForm);
document.getElementById("filterType").addEventListener("change", showOperations);
document.getElementById("filterCategory").addEventListener("change", showOperations);
document.getElementById("filterMonth").addEventListener("change", render);
document.getElementById("resetFilters").addEventListener("click", () => {
  document.getElementById("filterType").value = "all";
  document.getElementById("filterCategory").value = "all";
  document.getElementById("filterMonth").value = "";
  render();
});

date.value = new Date().toISOString().slice(0, 10);
fillCategories();
updateFilterCategories();
render();
