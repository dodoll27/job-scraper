const dbForm = document.getElementById("databaseForm");
const dbResponseEl = document.getElementById("dbResponse");
const columnsContainer = document.getElementById("columnsContainer");
const addColumnBtn = document.getElementById("addColumnBtn");

addColumnBtn.onclick = function () {
  const columnRow = document.createElement("div");
  columnRow.className = "column-row";
  columnRow.innerHTML = `
    <input type="text" name="columnName" placeholder="Column name" />
    <select name="columnType">
      <option value="rich_text">Text</option>
      <option value="number">Number</option>
      <option value="select">Select</option>
      <option value="multi_select">Multi-select</option>
      <option value="date">Date</option>
      <option value="checkbox">Checkbox</option>
      <option value="url">URL</option>
      <option value="email">Email</option>
    </select>
    <button type="button" class="removeColumnBtn">×</button>
  `;
  columnsContainer.appendChild(columnRow);

  columnRow.querySelector(".removeColumnBtn").onclick = function () {
    columnRow.remove();
  };
};

dbForm.onsubmit = async function (event) {
  event.preventDefault()

  const dbId = event.target.dbId.value.trim()
  const dbName = event.target.dbName.value

  const columnNames = document.querySelectorAll('input[name="columnName"]');
  const columnTypes = document.querySelectorAll('select[name="columnType"]');

  const columns = [];
  columnNames.forEach((input, i) => {
    if (input.value.trim()) {
      columns.push({
        name: input.value.trim(),
        type: columnTypes[i].value
      });
    }
  });

  const body = JSON.stringify({ dbId, dbName, columns })

  const newDBResponse = await fetch("/databases", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body,
  })
  const newDBData = await newDBResponse.json()

  dbResponseEl.textContent = JSON.stringify(newDBData, null, 2)

  // Auto-fill database ID for future updates
  if (newDBData.data?.id) {
    document.getElementById("dbId").value = newDBData.data.id
  }
}

const scrapeForm = document.getElementById("scrapeForm");
const scrapeResponseEl = document.getElementById("scrapeResponse");

scrapeForm.onsubmit = async function (event) {
  event.preventDefault()

  const jobTitle = event.target.jobTitle.value
  const body = JSON.stringify({ jobTitle })

  scrapeResponseEl.textContent = "Scraping jobs..."

  const scrapeResponse = await fetch("/scrape", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body,
  })
  const scrapeData = await scrapeResponse.json()

  scrapeResponseEl.textContent = JSON.stringify(scrapeData, null, 2)
}


