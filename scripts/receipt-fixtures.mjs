// Synthetic receipt images for testing the manual-payment flow. No real bank, card or person.
// Run: node scripts/receipt-fixtures.mjs   (uses sharp, which ships with Next.js)
import { mkdir } from "node:fs/promises";
import sharp from "sharp";

const out = "docs/operations/fixtures";
const receipt = (rows) => Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="600" height="760" font-family="Helvetica, Arial, sans-serif">
<rect width="600" height="760" fill="#fff"/><rect width="600" height="120" fill="#14532d"/>
<text x="40" y="74" font-size="32" fill="#fff">TEST BANK · FIXTURE</text>
${rows.map(([label, value], i) => `<text x="40" y="${185 + i * 95}" font-size="22" fill="#6b7280">${label}</text><text x="40" y="${220 + i * 95}" font-size="30" fill="#111827">${value}</text>`).join("")}
<text x="40" y="730" font-size="20" fill="#b91c1c">SAMPLE — not a real payment</text></svg>`);

const base = (amount, card, id) => [["Status", "Successful"], ["Amount", `${amount} UZS`], ["Recipient card", `0000 **** **** ${card}`], ["Recipient", "TEST HOLDER"], ["Date", "2027-01-15 14:32"], ["Transaction ID", id]];

await mkdir(out, { recursive: true });
await sharp(receipt(base("49 000", "4242", "FIXTURE-0001"))).png().toFile(`${out}/receipt-correct.png`);
await sharp(receipt(base("4 900", "4242", "FIXTURE-0002"))).jpeg({ quality: 80 }).toFile(`${out}/receipt-wrong-amount.jpg`);
await sharp(receipt(base("49 000", "1111", "FIXTURE-0003"))).blur(1.2).webp({ quality: 70 }).toFile(`${out}/receipt-wrong-card-blurred.webp`);
console.log(`Fixtures written to ${out}`);
