(function () {
  "use strict";

  var root = document.getElementById("app");
  var storageKey = "homeledger-household-v2";
  var expenseCategories = [
    "Groceries",
    "Home",
    "Transport",
    "Bills",
    "Eating out",
    "Health",
    "Family",
    "Fun",
    "Other"
  ];
  var incomeCategories = ["Salary", "Side work", "Refund", "Gift", "Other income"];
  var monthlyLimits = {
    Groceries: 520,
    Home: 980,
    Transport: 210,
    Bills: 240,
    "Eating out": 160,
    Health: 140,
    Family: 180,
    Fun: 120,
    Other: 100
  };
  var startingEntries = [
    { id: 1, date: "2026-11-01", kind: "income", category: "Salary", amount: 3450, note: "November salary" },
    { id: 2, date: "2026-11-02", kind: "expense", category: "Home", amount: 920, note: "Rent" },
    { id: 3, date: "2026-11-03", kind: "expense", category: "Groceries", amount: 118, note: "Market and pantry staples" },
    { id: 4, date: "2026-11-05", kind: "expense", category: "Bills", amount: 86, note: "Electricity" },
    { id: 5, date: "2026-11-07", kind: "expense", category: "Transport", amount: 54, note: "Monthly travel pass" },
    { id: 6, date: "2026-11-09", kind: "expense", category: "Groceries", amount: 132, note: "Weekly groceries" },
    { id: 7, date: "2026-11-11", kind: "expense", category: "Eating out", amount: 46, note: "Dinner with friends" },
    { id: 8, date: "2026-11-13", kind: "expense", category: "Health", amount: 32, note: "Pharmacy" },
    { id: 9, date: "2026-11-15", kind: "income", category: "Side work", amount: 260, note: "Weekend project" },
    { id: 10, date: "2026-11-17", kind: "expense", category: "Groceries", amount: 104, note: "Fresh food shop" },
    { id: 11, date: "2026-11-19", kind: "expense", category: "Family", amount: 58, note: "School supplies" },
    { id: 12, date: "2026-11-21", kind: "expense", category: "Bills", amount: 63, note: "Water and broadband" },
    { id: 13, date: "2026-11-23", kind: "expense", category: "Fun", amount: 38, note: "Cinema tickets" },
    { id: 14, date: "2026-11-25", kind: "expense", category: "Transport", amount: 27, note: "Fuel" }
  ];
  var activeFilter = "all";

  function initialState() {
    return {
      entries: startingEntries.slice(),
      goal: {
        name: "Emergency cushion",
        target: 3600,
        saved: 1480,
        monthlyPlan: 220
      }
    };
  }

  function loadState() {
    try {
      var saved = window.localStorage.getItem(storageKey);
      if (saved) {
        var parsed = JSON.parse(saved);
        if (parsed && Array.isArray(parsed.entries) && parsed.goal) return parsed;
      }
    } catch (error) {
      return initialState();
    }
    return initialState();
  }

  var state = loadState();

  function persist() {
    try {
      window.localStorage.setItem(storageKey, JSON.stringify(state));
    } catch (error) {
      // The planner still works for the current visit if storage is unavailable.
    }
  }

  function escapeHtml(value) {
    return String(value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function formatMoney(value) {
    var rounded = Math.round(value);
    return "$" + rounded.toLocaleString("en-US");
  }

  function summarize() {
    var income = 0;
    var spending = 0;
    state.entries.forEach(function (entry) {
      if (entry.kind === "income") income += Number(entry.amount) || 0;
      if (entry.kind === "expense") spending += Number(entry.amount) || 0;
    });
    return {
      income: income,
      spending: spending,
      remaining: income - spending,
      keptRate: income > 0 ? Math.round(((income - spending) / income) * 100) : 0
    };
  }

  function spendingByCategory() {
    var totals = {};
    expenseCategories.forEach(function (category) { totals[category] = 0; });
    state.entries.forEach(function (entry) {
      if (entry.kind === "expense") {
        totals[entry.category] = (totals[entry.category] || 0) + (Number(entry.amount) || 0);
      }
    });
    return totals;
  }

  function sortedEntries() {
    return state.entries.slice().sort(function (a, b) {
      if (a.date === b.date) return b.id - a.id;
      return a.date < b.date ? 1 : -1;
    });
  }

  function categoryStatus(spent, limit) {
    if (spent > limit) return { label: "Over limit", className: "is-over" };
    if (spent >= limit * 0.8) return { label: "Watch closely", className: "is-close" };
    return { label: "On track", className: "is-ok" };
  }

  function nextStepText(category, spent) {
    var limit = monthlyLimits[category];
    if (spent > limit) return "Pause new " + category.toLowerCase() + " spending";
    if (spent >= limit * 0.8) return "Keep " + category.toLowerCase() + " under " + formatMoney(limit);
    return "Move spare cash to the cushion";
  }

  function renderOverview() {
    var summary = summarize();
    var categories = spendingByCategory();
    var categoryCards = expenseCategories.map(function (category) {
      var spent = categories[category] || 0;
      var limit = monthlyLimits[category];
      var percent = Math.min(100, Math.round((spent / limit) * 100));
      var status = categoryStatus(spent, limit);
      var left = limit - spent;
      return [
        '<article class="budget-card">',
        '  <div class="budget-card-head"><h3>' + escapeHtml(category) + '</h3><span class="status ' + status.className + '">' + status.label + "</span></div>",
        '  <p class="budget-amount"><strong>' + formatMoney(spent) + "</strong> of " + formatMoney(limit) + "</p>",
        '  <div class="meter" aria-label="' + escapeHtml(category) + " budget " + percent + '% used"><span class="' + status.className + '" style="width:' + percent + '%"></span></div>',
        '  <p class="budget-note">' + (left >= 0 ? formatMoney(left) + " still available" : formatMoney(Math.abs(left)) + " above the plan") + "</p>",
        "</article>"
      ].join("");
    }).join("");

    var visibleEntries = sortedEntries().filter(function (entry) {
      return activeFilter === "all" || entry.kind === activeFilter;
    });
    var entryRows = visibleEntries.map(function (entry) {
      var sign = entry.kind === "income" ? "+" : "−";
      var amountClass = entry.kind === "income" ? "amount-in" : "amount-out";
      return [
        "<tr>",
        "<td>" + escapeHtml(entry.date) + "</td>",
        "<td><span class=\"entry-kind " + entry.kind + '">' + (entry.kind === "income" ? "Income" : "Expense") + "</span></td>",
        "<td>" + escapeHtml(entry.category) + "</td>",
        "<td>" + escapeHtml(entry.note) + "</td>",
        '<td class="' + amountClass + '">' + sign + formatMoney(entry.amount) + "</td>",
        '<td><button type="button" class="text-button danger" data-delete-entry="' + entry.id + '">Remove</button></td>',
        "</tr>"
      ].join("");
    }).join("");

    var goal = state.goal;
    var goalPercent = Math.min(100, Math.round((goal.saved / goal.target) * 100));
    var largestCategory = expenseCategories.slice().sort(function (a, b) {
      return (categories[b] || 0) - (categories[a] || 0);
    })[0];

    root.innerHTML = [
      '<section class="intro">',
      '  <p class="eyebrow">November household plan</p>',
      "  <h1>See the month clearly, then adjust one choice at a time.</h1>",
      "  <p>HomeLedger brings income, everyday spending, category limits, and your emergency cushion into one calm view. The figures below update as soon as an entry changes.</p>",
      '  <div class="intro-actions"><a class="button" href="#/add">Add an entry</a><a class="button secondary" href="#/goal">Review savings goal</a></div>',
      "</section>",
      '<section class="summary-grid" aria-label="Monthly summary">',
      '  <article class="summary-card income"><span>Money in</span><strong>' + formatMoney(summary.income) + "</strong><small>Salary and other income</small></article>",
      '  <article class="summary-card spending"><span>Money out</span><strong>' + formatMoney(summary.spending) + "</strong><small>All recorded expenses</small></article>",
      '  <article class="summary-card remaining"><span>Still available</span><strong>' + formatMoney(summary.remaining) + "</strong><small>Before extra saving</small></article>",
      '  <article class="summary-card rate"><span>Income kept</span><strong>' + summary.keptRate + "%</strong><small>Share not yet spent</small></article>",
      "</section>",
      '<section class="insight-strip">',
      "  <div><span>Largest spending area</span><strong>" + escapeHtml(largestCategory) + " · " + formatMoney(categories[largestCategory] || 0) + "</strong></div>",
      "  <div><span>Emergency cushion</span><strong>" + formatMoney(goal.saved) + " saved · " + goalPercent + "%</strong></div>",
      "  <div><span>Suggested next step</span><strong>" + escapeHtml(nextStepText(largestCategory, categories[largestCategory] || 0)) + "</strong></div>",
      "</section>",
      '<section class="section-block">',
      '  <div class="section-heading"><div><p class="eyebrow">Category plan</p><h2>Where the money is going</h2></div><p>Each bar compares spending with the household limit for November.</p></div>',
      '  <div class="budget-grid">' + categoryCards + "</div>",
      "</section>",
      '<section class="section-block">',
      '  <div class="section-heading"><div><p class="eyebrow">Ledger</p><h2>Recent entries</h2></div><div class="filter-group" role="group" aria-label="Filter entries">',
      '    <button type="button" data-filter="all" class="' + (activeFilter === "all" ? "active" : "") + '">All</button>',
      '    <button type="button" data-filter="income" class="' + (activeFilter === "income" ? "active" : "") + '">Income</button>',
      '    <button type="button" data-filter="expense" class="' + (activeFilter === "expense" ? "active" : "") + '">Expenses</button>',
      "  </div></div>",
      '  <div class="table-wrap"><table><thead><tr><th>Date</th><th>Type</th><th>Category</th><th>Note</th><th>Amount</th><th><span class="visually-hidden">Action</span></th></tr></thead><tbody>' + entryRows + "</tbody></table></div>",
      '  <p class="ledger-note">Removing an entry immediately recalculates the summary and every category bar.</p>',
      "</section>"
    ].join("");

    Array.prototype.forEach.call(root.querySelectorAll("[data-filter]"), function (button) {
      button.addEventListener("click", function () {
        activeFilter = button.getAttribute("data-filter");
        renderOverview();
      });
    });
    Array.prototype.forEach.call(root.querySelectorAll("[data-delete-entry]"), function (button) {
      button.addEventListener("click", function () {
        var id = Number(button.getAttribute("data-delete-entry"));
        state.entries = state.entries.filter(function (entry) { return entry.id !== id; });
        persist();
        renderOverview();
      });
    });
  }

  function categoryOptions(kind, selected) {
    var list = kind === "income" ? incomeCategories : expenseCategories;
    return list.map(function (category) {
      return '<option value="' + escapeHtml(category) + '"' + (category === selected ? " selected" : "") + ">" + escapeHtml(category) + "</option>";
    }).join("");
  }

  function renderAddEntry() {
    root.innerHTML = [
      '<section class="intro compact">',
      '  <p class="eyebrow">New ledger entry</p>',
      "  <h1>Add money in or money out.</h1>",
      "  <p>Record the amount once and HomeLedger will refresh the overview, category plan, and savings outlook.</p>",
      "</section>",
      '<section class="form-panel">',
      '  <form id="entry-form" novalidate>',
      '    <div class="form-grid">',
      '      <label>Entry type<select id="entry-kind" name="kind"><option value="expense">Expense</option><option value="income">Income</option></select></label>',
      '      <label>Category<select id="entry-category" name="category">' + categoryOptions("expense") + "</select></label>",
      '      <label>Amount<input id="entry-amount" name="amount" type="number" min="0.01" step="0.01" inputmode="decimal" placeholder="e.g. 64"></label>',
      '      <label>Date<input id="entry-date" name="date" type="date" value="2026-11-26"></label>',
      '      <label class="wide">Note<input id="entry-note" name="note" type="text" maxlength="80" placeholder="What was this for?"></label>',
      "    </div>",
      '    <p id="entry-message" class="form-message" aria-live="polite"></p>',
      '    <div class="form-actions"><button class="button" type="submit">Save entry</button><a class="button secondary" href="#/">Return to overview</a></div>',
      "  </form>",
      '  <aside class="form-help"><h2>Helpful habits</h2><ul><li>Use the category that best matches the purpose, not the shop name.</li><li>Add small cash purchases on the same day.</li><li>Review any category marked “Watch closely” before the next shop.</li></ul></aside>',
      "</section>"
    ].join("");

    var kindSelect = document.getElementById("entry-kind");
    var categorySelect = document.getElementById("entry-category");
    kindSelect.addEventListener("change", function () {
      categorySelect.innerHTML = categoryOptions(kindSelect.value);
    });

    document.getElementById("entry-form").addEventListener("submit", function (event) {
      event.preventDefault();
      var amount = Number(document.getElementById("entry-amount").value);
      var message = document.getElementById("entry-message");
      if (!Number.isFinite(amount) || amount <= 0) {
        message.textContent = "Enter an amount greater than zero.";
        message.className = "form-message error";
        document.getElementById("entry-amount").focus();
        return;
      }
      var nextId = state.entries.reduce(function (max, entry) { return Math.max(max, entry.id); }, 0) + 1;
      state.entries.push({
        id: nextId,
        date: document.getElementById("entry-date").value || "2026-11-26",
        kind: kindSelect.value,
        category: categorySelect.value,
        amount: Math.round(amount * 100) / 100,
        note: document.getElementById("entry-note").value.trim() || "Household entry"
      });
      persist();
      message.innerHTML = 'Saved. <a href="#/">See the updated overview</a>.';
      message.className = "form-message success";
      document.getElementById("entry-amount").value = "";
      document.getElementById("entry-note").value = "";
    });
  }

  function renderGoal() {
    var goal = state.goal;
    var summary = summarize();
    var percent = Math.min(100, Math.round((goal.saved / goal.target) * 100));
    var remaining = Math.max(0, goal.target - goal.saved);
    var monthsAtPlan = goal.monthlyPlan > 0 ? Math.ceil(remaining / goal.monthlyPlan) : 0;
    var milestones = [25, 50, 75, 100].map(function (mark) {
      var reached = percent >= mark;
      return '<li class="' + (reached ? "reached" : "") + '"><span>' + mark + "%</span><strong>" + formatMoney((goal.target * mark) / 100) + "</strong><small>" + (reached ? "Reached" : "Ahead") + "</small></li>";
    }).join("");

    root.innerHTML = [
      '<section class="intro compact">',
      '  <p class="eyebrow">Savings goal</p>',
      "  <h1>Build the emergency cushion steadily.</h1>",
      "  <p>A reserve for repairs, medical costs, or a quieter month at work. Small regular transfers matter more than one perfect month.</p>",
      "</section>",
      '<section class="goal-layout">',
      '  <article class="goal-card">',
      '    <div class="goal-head"><div><span>Current balance</span><strong>' + formatMoney(goal.saved) + '</strong></div><div><span>Target</span><strong>' + formatMoney(goal.target) + "</strong></div></div>",
      '    <div class="goal-meter" aria-label="Savings goal ' + percent + '% complete"><span style="width:' + percent + '%"></span></div>',
      '    <p class="goal-status">' + percent + "% complete · " + formatMoney(remaining) + " remaining</p>",
      '    <ul class="milestones">' + milestones + "</ul>",
      "  </article>",
      '  <article class="form-panel goal-form-panel">',
      "    <h2>Add a contribution</h2>",
      "    <p>This month currently leaves <strong>" + formatMoney(summary.remaining) + "</strong> available before extra saving.</p>",
      '    <form id="goal-form" novalidate>',
      '      <label>Contribution amount<input id="goal-amount" type="number" min="0.01" step="0.01" inputmode="decimal" placeholder="e.g. 75"></label>',
      '      <label>Planned monthly amount<input id="goal-plan" type="number" min="1" step="1" inputmode="decimal" value="' + goal.monthlyPlan + '"></label>',
      '      <p id="goal-message" class="form-message" aria-live="polite"></p>',
      '      <button class="button" type="submit">Add to cushion</button>',
      "    </form>",
      '    <p class="pace-note">At ' + formatMoney(goal.monthlyPlan) + " per month, the remaining " + formatMoney(remaining) + " would take about " + monthsAtPlan + (monthsAtPlan === 1 ? " month" : " months") + ".</p>",
      "  </article>",
      "</section>",
      '<section class="section-block"><div class="section-heading"><div><p class="eyebrow">A practical sequence</p><h2>How to keep the goal moving</h2></div></div><div class="steps"><article><strong>1</strong><h3>Protect essentials</h3><p>Keep rent, food, transport, and bills covered first.</p></article><article><strong>2</strong><h3>Move money early</h3><p>Transfer a planned amount soon after income arrives.</p></article><article><strong>3</strong><h3>Review weekly</h3><p>Use the category bars to catch drift before month-end.</p></article></div></section>'
    ].join("");

    document.getElementById("goal-form").addEventListener("submit", function (event) {
      event.preventDefault();
      var amount = Number(document.getElementById("goal-amount").value);
      var plan = Number(document.getElementById("goal-plan").value);
      var message = document.getElementById("goal-message");
      if (!Number.isFinite(amount) || amount <= 0) {
        message.textContent = "Enter a contribution greater than zero.";
        message.className = "form-message error";
        document.getElementById("goal-amount").focus();
        return;
      }
      state.goal.saved = Math.min(state.goal.target, state.goal.saved + Math.round(amount * 100) / 100);
      if (Number.isFinite(plan) && plan > 0) state.goal.monthlyPlan = Math.round(plan);
      persist();
      renderGoal();
    });
  }

  function route() {
    var hash = window.location.hash || "#/";
    if (hash === "#/add") renderAddEntry();
    else if (hash === "#/goal") renderGoal();
    else renderOverview();
    root.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }

  window.addEventListener("hashchange", route);
  route();
})();
