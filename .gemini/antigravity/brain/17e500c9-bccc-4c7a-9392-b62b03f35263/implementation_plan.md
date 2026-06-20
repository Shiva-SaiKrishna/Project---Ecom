# Implementation Plan - Redesign Invoice PDF to Match Physical Bill Book

We will update both the client-side and server-side PDF invoice generators so that the generated invoice PDFs closely match the physical bill book from the shop (**Srinivasa Computers SALES & SERVICE**).

## Proposed Changes

### 1. Unified Design Elements from Physical Bill Book
- **Header**:
  - **Company Title**: Red bold text `"Srinivasa Computers"`.
  - **Subtitle Badge**: Red background filled rectangle with white bold text `"SALES & SERVICE"`.
  - **Center Address**:
    ```
    S.R. Mallaiah Complex, Beside Kapila Hotel,
    Hyderabad Road, Nizamabad-503 001
    E-mail: srinivasacomputers@hotmail.com
    ```
  - **Right Contact**:
    ```
    Cell: 94405 02488
    GSTIN: 36AOJPB9456L1ZG
    ```
  - Centered box for `"INVOICE"` badge.
- **Top Row**:
  - `"M/s. [Customer Name]"` on the left.
  - `"No. [Order Number]"` in Red bold on the right.
  - `"Date: [Order Date]"` on the right.
- **Table Columns**:
  - `S.No.` | `Description of Item` | `Model No. / Sr. No.` | `Qty.` | `Rate` | `Amount`
  - Style matching the clean, white-header grid ledger style with black borders.
- **Brands Footer**:
  - Decorative text representations for `DELL`, `HP` (inside a circle), `lenovo`, and `COMPAQ`.
- **Terms & Conditions (Bottom Left)**:
  1. No returns or physical damages.
  2. Goods once sold cannot be taken back.
  3. Not responsible for software conflicts, installations & data loss.
  4. Requested to avail toll-free no.s of companies for service & warranty.
- **Signatures (Bottom Right/Center)**:
  - Centered `Signature of Customer` at the bottom.
  - Red bold `For: Srinivasa Computers` and signature space on the right.
- **Borders**:
  - A neat outer frame wrapping the entire invoice.

---

### Components to Modify

#### [MODIFY] [invoice.ts](file:///c:/Users/bansw/OneDrive/Desktop/srinivasa-computers-master/src/lib/invoice.ts)
We will rewrite `generateInvoicePdf` to implement the new layout using `jsPDF` and `jspdf-autotable`.

#### [MODIFY] [page.tsx](file:///c:/Users/bansw/OneDrive/Desktop/srinivasa-computers-master/src/app/cart/page.tsx)
We will update the client-side invoice generation (which runs when checkout completes) to use the exact same layout structure.

---

## Verification Plan

### Manual Verification
1. We will place a test order on the local site or use the existing "Download Invoice" buttons.
2. We will check the generated PDF locally to ensure the layout, fonts, colors, and borders match the user's photo.
