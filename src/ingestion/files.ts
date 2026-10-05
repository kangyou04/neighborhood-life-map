import { readFile } from "node:fs/promises";
import ExcelJS from "exceljs";
export type RawRecord = Record<string, unknown>;
export function parseCsv(text: string): RawRecord[] {
  const rows: string[][] = []; let row: string[] = [], cell = "", quoted = false;
  text = text.replace(/^\uFEFF/, "");
  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    if (char === '"') {
      if (quoted && text[i+1] === '"') { cell += '"'; i++; } else quoted = !quoted;
    } else if (char === "," && !quoted) { row.push(cell); cell = ""; }
    else if ((char === "\n" || char === "\r") && !quoted) {
      if (char === "\r" && text[i+1] === "\n") i++;
      row.push(cell); if (row.some(v => v.trim())) rows.push(row); row = []; cell = "";
    } else cell += char;
  }
  if (quoted) throw new Error("CSV has an unterminated quoted field");
  row.push(cell); if (row.some(v => v.trim())) rows.push(row);
  const headers = rows.shift()?.map(h => h.trim()) ?? [];
  if (!headers.length || headers.some(h => !h) || new Set(headers).size !== headers.length) throw new Error("CSV headers are missing or duplicated");
  return rows.map(values => {
    if (values.length !== headers.length) throw new Error("CSV column count differs from its header");
    return Object.fromEntries(headers.map((h,i) => [h, values[i]]));
  });
}
export async function readRecords(file: string): Promise<RawRecord[]> {
  const bytes = await readFile(file);
  if (file.toLowerCase().endsWith(".json")) {
    const value: unknown = JSON.parse(bytes.toString("utf8"));
    if (Array.isArray(value)) return value;
    if (value && typeof value === "object" && "DESCRIPTION" in value && "DATA" in value && Array.isArray(value.DATA)) return value.DATA;
    throw new Error("JSON must contain source records or an official Seoul DESCRIPTION/DATA export");
  }
  if (file.toLowerCase().endsWith(".xlsx")) {
    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.readFile(file);
    const sheet = workbook.worksheets[0];
    if (!sheet) throw new Error("XLSX workbook has no worksheet");
    let headerRow = 0;
    sheet.eachRow((row, number) => {
      if (!headerRow && row.values && [...Object.values(row.values)].some(v => String(v).includes("설치장소명"))) headerRow = number;
    });
    if (!headerRow) throw new Error("XLSX schema changed: 설치장소명 header was not found");
    const headers: string[] = [];
    const base = sheet.getRow(headerRow);
    for (let col = 1; col <= sheet.columnCount; col++) {
      const values = [0,1,2].map(n => sheet.getRow(headerRow+n).getCell(col).text.trim());
      const address = values.find(v => ["도로명주소", "지번주소"].includes(v));
      headers.push(address || (values.some(v => v === "읍면동") ? "읍면동(행정동)" : base.getCell(col).text.trim()));
    }
    if (!headers.includes("관리번호")) throw new Error("XLSX schema changed: 관리번호 missing");
    const records: RawRecord[] = [];
    sheet.eachRow((row, number) => {
      if (number <= headerRow || !/^\d+$/.test(row.getCell(1).text.trim())) return;
      const record: RawRecord = {};
      headers.forEach((h,i) => { if (h) record[h] = row.getCell(i+1).text.trim(); });
      records.push(record);
    });
    return records;
  }
  if (bytes[0] === 0x50 && bytes[1] === 0x4b) throw new Error("Downloaded CSV is a ZIP: extract its CSV before importing");
  let text: string;
  try { text = new TextDecoder("utf-8", { fatal: true }).decode(bytes); }
  catch { text = new TextDecoder("euc-kr", { fatal: true }).decode(bytes); }
  return parseCsv(text);
}
