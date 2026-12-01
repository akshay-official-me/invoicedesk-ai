// Synthetic data for "Hartwell & Pryce LLP", a made-up accounting firm. Vendors, tax IDs and amounts are invented.
export const FIRM = "Hartwell & Pryce LLP";
export const CLIENT = "Oakmoor Dental Group";
export type Doc = { id: string; name: string; kind: "text" | "csv"; body: string };

/** Purchase orders on file for the client (net amounts). */
export const POS: Record<string, { vendor: string; net: number }> = {
  "PO-7781": { vendor: "Halden Software GmbH", net: 4200 },
  "PO-7790": { vendor: "Brightline Office Supply Ltd", net: 312.5 },
  "PO-7802": { vendor: "Northgate Freight Co", net: 1180 },
};
/** Invoices already booked in the ledger (vendor + number), used for duplicate detection. */
export const LEDGER = [
  { vendor: "Cobalt Cloud Hosting Inc", number: "CC-90417" },
  { vendor: "Brightline Office Supply Ltd", number: "BL-20388" },
];

export const DOCS: Doc[] = [
  { id: "D-01", name: "brightline-BL-20391.txt", kind: "text", body: `BRIGHTLINE OFFICE SUPPLY LTD
Tax ID: GB402118733
Invoice No: BL-20391
Invoice Date: 2026-11-26
Due Date: 2026-12-26
PO Number: PO-7790
Currency: GBP
Items:
Ergonomic chair mat | 5 | 42.50
Toner cartridge, black | 2 | 50.00
Subtotal: 312.50
VAT 20%: 62.50
Total: 375.00` },
  { id: "D-02", name: "northgate-NF-5521.txt", kind: "text", body: `NORTHGATE FREIGHT CO
Tax ID: US-EIN 84-2201937
Invoice No: NF-5521
Invoice Date: 2026-11-20
Due Date: 2026-12-20
PO Number: PO-7802
Currency: USD
Items:
Pallet freight, Leeds to Bristol | 4 | 245.00
Fuel surcharge | 1 | 200.00
Subtotal: 1180.00
Tax 0%: 0.00
Total: 1220.00` },
  { id: "D-03", name: "cobalt-CC-90417.txt", kind: "text", body: `COBALT CLOUD HOSTING INC
Tax ID: US-EIN 47-1098265
Invoice No: CC-90417
Invoice Date: 2026-11-18
Due Date: 2026-12-18
Currency: USD
Items:
Managed hosting, November | 1 | 689.00
Backup storage 2 TB | 1 | 58.00
Subtotal: 747.00
Tax 0%: 0.00
Total: 747.00` },
  { id: "D-04", name: "meridian-MP-1180.txt", kind: "text", body: `MERIDIAN PRINT WORKS LTD
Invoice No: MP-1180
Invoice Date: 2026-11-22
Due Date: 2026-12-22
Currency: GBP
Items:
Patient leaflets, 5000 pcs | 1 | 640.00
Subtotal: 640.00
VAT 20%: 128.00
Total: 768.00` },
  { id: "D-05", name: "halden-HS-2045.txt", kind: "text", body: `HALDEN SOFTWARE GMBH
Tax ID: DE811223344
Invoice No: HS-2045
Invoice Date: 2026-11-24
Due Date: 2026-12-24
PO Number: PO-7781
Currency: EUR
Items:
Annual licence | 1 | 4200.00
Implementation workshop | 3 | 220.00
Subtotal: 4860.00
VAT 19%: 923.40
Total: 5783.40` },
  { id: "D-06", name: "lumen-lighting-batch.csv", kind: "csv", body: `invoice_number,vendor,tax_id,date,due,po,currency,description,qty,unit_price,tax_rate
LL-3301,Lumen Lighting Ltd,GB551870042,2026-11-27,2026-12-27,,GBP,LED panel 60x60,12,38.00,20
LL-3301,Lumen Lighting Ltd,GB551870042,2026-11-27,2026-12-27,,GBP,Install labour,2,95.00,20
LL-3302,Lumen Lighting Ltd,GB551870042,2026-11-28,2026-12-28,,GBP,Emergency light test,1,120.00,20` },
  { id: "D-07", name: "scan_0093.txt", kind: "text", body: `Th4nk y0u f0r y0ur custom
~~ 0rd3r ~~ pl3ase pay s00n
Ref ####` },
  { id: "D-08", name: "pinecrest-PC-778.txt", kind: "text", body: `PINECREST CLEANING SERVICES LLC
Tax ID: US-EIN 61-3340178
Invoice No: PC-778
Invoice Date: 2026-11-30
Due Date: 2026-12-30
Currency: USD
Items:
Monthly clinic cleaning | 1 | 950.00
Subtotal: 950.00
Tax 8%: 76.00
Total: 1026.00` },
];
