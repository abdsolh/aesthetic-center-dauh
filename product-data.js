function parseProductCsv(csv) {
  const rows = [];
  let row = [];
  let field = "";
  let quoted = false;
  let afterQuote = false;
  const input = csv.replace(/^\uFEFF/, "");

  for (let i = 0; i < input.length; i++) {
    const character = input[i];
    if (quoted) {
      if (character === '"') {
        if (input[i + 1] === '"') {
          field += '"';
          i++;
        } else {
          quoted = false;
          afterQuote = true;
        }
      } else {
        field += character;
      }
    } else if (character === "," || character === "\n" || character === "\r") {
      row.push(field);
      field = "";
      afterQuote = false;
      if (character !== ",") {
        rows.push(row);
        row = [];
        if (character === "\r" && input[i + 1] === "\n") i++;
      }
    } else if (character === '"' && !afterQuote && field === "") {
      quoted = true;
    } else {
      if (afterQuote || character === '"') throw new Error("Invalid CSV quoting");
      field += character;
    }
  }
  if (quoted) throw new Error("Unterminated CSV field");
  if (field !== "" || row.length || afterQuote) {
    row.push(field);
    rows.push(row);
  }
  return rows;
}

function productsFromSheet(csv, catalog) {
  const key = (category, name) =>
    JSON.stringify([category, name].map((value) => value.trim().replace(/\s+/g, " ").toLowerCase()));
  const usageByProduct = new Map(
    catalog.map((product) => [key(product.category, product.name), product.use])
  );
  const products = [];
  let category = "";

  for (const [index, row] of parseProductCsv(csv).entries()) {
    const name = (row[0] || "").trim();
    const amount = (row[1] || "").trim();
    if (!name && !amount) continue;
    if (name && /^public\s*price\b/i.test(amount)) {
      category = name;
      continue;
    }
    if (!category || !name || !/^\$?\s*(?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d{1,2})?\s*$/.test(amount)) {
      throw new Error(`Invalid product or price on row ${index + 1}`);
    }
    const product = {
      category,
      name,
      price: Number(amount.replace(/[$,\s]/g, "")),
      use: usageByProduct.get(key(category, name)) || "other"
    };
    products.push(product);
  }
  if (!products.length) throw new Error("The product sheet is empty");
  return products;
}
