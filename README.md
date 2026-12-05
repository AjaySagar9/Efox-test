# Mini Quotation Management (MERN)

**Candidate:** Ajay Sagar  
**Date:** 05 December 2026  

A full-stack MERN (MongoDB, Express.js, React.js, Node.js) web application for creating, calculating, saving, listing, viewing, editing, deleting, and printing customer quotations.

## Features Implemented

### Mandatory Features
- **Create Quotation**: Customer Name, Quotation Date, and dynamic line items (at least one item required).
- **Dynamic Line Items**: Add and remove multiple line items with Product/Service Description, Quantity, and Unit Rate (INR).
- **Automatic Calculations**:
  - `Line Amount = Quantity × Unit Rate`
  - `Subtotal = Sum of (Quantity × Unit Rate)`
  - `Taxable Amount = Subtotal - Discount`
  - `GST Amount = Taxable Amount × GST Rate / 100` (GST Rates: `0%`, `5%`, `12%`, `18%`)
  - `Grand Total = Taxable Amount + GST Amount`
- **MongoDB Persistence via Express REST API**: Save quotations with line items and reload/reopen saved quotations even after a full browser refresh.
- **Input Validation (Client + Server)**:
  - Rejects empty customer name, invalid quotation date, and empty item list
  - Rejects empty item descriptions
  - Rejects `quantity <= 0`
  - Rejects negative unit rates (`unitRate < 0`)
  - Rejects invalid discounts (`discount < 0` or `discount > subtotal` or non-numeric)
  - Restricts GST rate to `0`, `5`, `12`, or `18`

### Optional Features Included
- **Edit Quotation**: Load any saved quotation into the form, update details/items, and save changes (`PUT /api/quotations/:id`).
- **Delete Quotation**: Remove saved quotations (`DELETE /api/quotations/:id`).
- **Print-Ready View**: Clean print layout via `@media print` and the **Print Quotation** button.

## Project Structure

```text
.
├── client/                 # React.js (Vite) frontend
│   ├── src/
│   │   ├── api/            # REST API client
│   │   ├── components/     # Form, List, and Detail components
│   │   └── utils/          # Calculation & validation helpers
└── server/                 # Node.js + Express + Mongoose backend
    ├── src/
    │   ├── config/         # MongoDB connection
    │   ├── models/         # Mongoose Quotation schema
    │   ├── routes/         # Express REST API endpoints
    │   └── utils/          # Server-side calculation & validation
    └── tests/              # Unit tests (node --test)
```

## Minimal Run Instructions

### Prerequisites
- **Node.js** (v18+ recommended; verified on v22)
- **MongoDB** running locally on `mongodb://127.0.0.1:27017` (or a MongoDB connection URI)

### 1. Backend Setup
```bash
cd server
npm install
cp .env.example .env   # On Windows PowerShell: Copy-Item .env.example .env
npm run dev
```
The API server starts on `http://localhost:5000`.

### 2. Frontend Setup
In a separate terminal:
```bash
cd client
npm install
npm run dev
```
Open `http://localhost:5173` in your browser.

### 3. Run Backend Calculation & Validation Tests
```bash
cd server
npm test
```

## API Endpoints

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/health` | Health check |
| `GET` | `/api/quotations` | List all saved quotations (newest first) |
| `GET` | `/api/quotations/:id` | Get full details of a single quotation |
| `POST` | `/api/quotations` | Validate, calculate totals, and save a new quotation |
| `PUT` | `/api/quotations/:id` | Validate, recalculate totals, and update an existing quotation |
| `DELETE` | `/api/quotations/:id` | Delete a quotation |

## Assessment Explanation Notes

- **Calculation Explained**: Each item's line amount is `round2(quantity * unitRate)`. The subtotal sums all line amounts. Discount is subtracted from the subtotal to get `taxableAmount = round2(subtotal - discount)`, then `gstAmount = round2(taxableAmount * gstRate / 100)`, and `grandTotal = round2(taxableAmount + gstAmount)`. Both the React UI (for instant live preview) and the Express backend (before saving to MongoDB) run the exact same calculation logic so stored totals cannot be tampered with.
- **Backend API Explained**: `POST /api/quotations` receives `{ customerName, quotationDate, items, discount, gstRate }`, runs `validateAndCalculateQuotation()` to reject invalid inputs with HTTP `400` and field-level error messages, computes authoritative totals on the server, generates a quotation reference number, and persists the document to MongoDB using Mongoose, returning HTTP `201`.
- **Verification of AI-Generated Code**: Verified using automated unit tests (`server/tests/calculations.test.js` covering valid GST tiers, rounding, zero/empty descriptions, `quantity <= 0`, negative rates, and `discount > subtotal`), live API CRUD round-trip testing, and browser UI verification including page refresh persistence.
