const diceCountSelect = document.getElementById("diceCount");
const diceSidesSelect = document.getElementById("diceSides");
const rollButton = document.getElementById("rollButton");
const summary = document.getElementById("summary");
const diceList = document.getElementById("diceList");
const total = document.getElementById("total");

function populateSelect(selectElement, start, end, defaultValue) {
  for (let value = start; value <= end; value += 1) {
    const option = document.createElement("option");
    option.value = value;
    option.textContent = value;
    if (value === defaultValue) {
      option.selected = true;
    }
    selectElement.appendChild(option);
  }
}

function rollDie(sides) {
  if (!Number.isInteger(sides) || sides < 2) {
    throw new Error("面数は2以上の整数である必要があります。");
  }

  const maxUint32PlusOne = 0x100000000;
  const acceptableRange = Math.floor(maxUint32PlusOne / sides) * sides;
  const randomArray = new Uint32Array(1);

  let randomValue;
  do {
    crypto.getRandomValues(randomArray);
    randomValue = randomArray[0];
  } while (randomValue >= acceptableRange);

  return (randomValue % sides) + 1;
}

function rollDice(count, sides) {
  const results = [];

  for (let index = 0; index < count; index += 1) {
    results.push(rollDie(sides));
  }

  return results;
}

function renderResults(results, sides) {
  diceList.innerHTML = "";

  results.forEach((value, index) => {
    const item = document.createElement("li");
    item.className = "dice-item";

    const label = document.createElement("span");
    label.className = "dice-label";
    label.textContent = `${index + 1}個目`;

    const number = document.createElement("span");
    number.className = "dice-value";
    number.textContent = value;

    item.appendChild(label);
    item.appendChild(number);
    diceList.appendChild(item);
  });

  const sum = results.reduce((accumulator, current) => accumulator + current, 0);
  summary.textContent = `${results.length}個のd${sides}を振りました`;
  total.textContent = `合計: ${sum}`;
}

function handleRoll() {
  const count = Number(diceCountSelect.value);
  const sides = Number(diceSidesSelect.value);
  const results = rollDice(count, sides);
  renderResults(results, sides);
}

populateSelect(diceCountSelect, 1, 10, 1);
populateSelect(diceSidesSelect, 6, 12, 6);

rollButton.addEventListener("click", handleRoll);
