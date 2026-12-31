const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const test = require("node:test");
const vm = require("node:vm");

const context = vm.createContext({});
vm.runInContext(readFileSync("product-data.js", "utf8"), context);
const { productsFromSheet } = context;
const catalog = [
  { category: "Avene", name: "Thermal spray", use: "face" }
];

test("uses updated sheet prices while preserving matching product use", () => {
  const csv = 'Avene,Public Price$\r\nThermal spray,"$1,234.50"\r\n';
  const product = productsFromSheet(csv, catalog)[0];
  assert.equal(product.price, 1234.5);
  assert.equal(product.use, "face");
  assert.equal(productsFromSheet(csv.replace("1,234.50", "15.25"), catalog)[0].price, 15.25);
});

test("handles quoted names and category changes without assigning unrelated uses", () => {
  const csv = 'Avene,Public Price$\n"Spray, ""fresh""",10\nOther,Public Price $\nThermal spray,20';
  const products = productsFromSheet(csv, catalog);
  assert.equal(products[0].name, 'Spray, "fresh"');
  assert.equal(products[1].category, "Other");
  assert.equal(products[1].use, "other");
});

test("rejects malformed, empty, missing, and invalid prices", () => {
  for (const csv of [
    "",
    "Avene,Public Price$\nItem,",
    "Avene,Public Price$\nItem,-12",
    "Avene,Public Price$\nItem,$1.2.3",
    'Avene,Public Price$\n"Unclosed,12',
    "Item,12"
  ]) {
    assert.throws(() => productsFromSheet(csv, catalog));
  }
});

test("classifies catalog entries by use, not brand", () => {
  const products = JSON.parse(readFileSync("products.json", "utf8"));
  const find = (name) => products.find((product) => product.name === name).use;
  assert.equal(find("Avene protection sans parfume spf50"), "sun");
  assert.equal(find("Avene cleanance aqua gel matifiant"), "face");
  assert.equal(find("Ducray Anaphase shampoo"), "hair");
  assert.equal(find("Ducray Ict body lotion"), "body");
  assert.equal(find("Latafa asad"), "perfume");
});
