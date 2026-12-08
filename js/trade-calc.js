// Trade-in estimate calculator. Anyone can use it, logged in or not.
// Prices come from CONFIG.TRADE_VALUES (js/config.js). The estimate is a guide:
// staff set the real credit when they review the game.
// Wrapped in a function so its names can't clash with trade-in.js.
(function () {
  const consoleSelect = document.getElementById("calc-console");
  const conditionSelect = document.getElementById("calc-condition");
  const result = document.getElementById("calc-result");
  const useButton = document.getElementById("calc-use");
  if (!consoleSelect) return;

  function fill(select, placeholder, options) {
    const first = document.createElement("option");
    first.value = "";
    first.textContent = placeholder;
    select.append(first);
    options.forEach((name) => {
      const item = document.createElement("option");
      item.value = name;
      item.textContent = name;
      select.append(item);
    });
  }
  fill(consoleSelect, "Choose a console", CONFIG.TRADE_CONSOLES);
  fill(conditionSelect, "Choose a condition", CONFIG.TRADE_CONDITIONS);

  function update() {
    const chosen = consoleSelect.value && conditionSelect.value;
    const estimate = chosen
      ? tradeEstimate(consoleSelect.value, conditionSelect.value)
      : null;

    if (!chosen) {
      result.textContent = "Choose a console and condition";
    } else if (estimate === null) {
      result.textContent =
        "No estimate yet. Submit a request and we'll review it.";
    } else {
      result.textContent = money(estimate);
    }
    result.classList.toggle("is-ready", estimate !== null);
    useButton.disabled = !chosen;
  }

  consoleSelect.addEventListener("change", update);
  conditionSelect.addEventListener("change", update);

  // Copies the choices into the request form, then jumps to it
  useButton.addEventListener("click", () => {
    const formConsole = document.getElementById("game-console");
    const formCondition = document.getElementById("game-condition");
    if (!formConsole || !formCondition) return;

    formConsole.value = consoleSelect.value;
    formCondition.value = conditionSelect.value;
    document.getElementById("tradein-form").scrollIntoView({ block: "start" });
    document.getElementById("game-title").focus({ preventScroll: true });
  });

  // The "use these details" button only makes sense for logged-in customers
  getSession()
    .then((session) => useButton.classList.toggle("is-hidden", !session))
    .catch((error) => console.error(error));

  update();
})();
