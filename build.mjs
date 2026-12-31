import { cp, mkdir, rm } from "node:fs/promises";

const outputDirectory = "dist";
const files = ["index.html", "products.html", "product-data.js", "products.json", "services.html", "styles.css", "images"];

await rm(outputDirectory, { recursive: true, force: true });
await mkdir(outputDirectory, { recursive: true });

for (const file of files) {
  await cp(file, `${outputDirectory}/${file}`, { recursive: true });
}
