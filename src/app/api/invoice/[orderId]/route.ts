// src/app/api/invoice/[orderId]/route.ts
// ---------------------------------------------------------------
// API route that returns a PDF invoice for a given order.
// ---------------------------------------------------------------
import { NextResponse } from "next/server";
import { generateInvoicePdf } from "@/lib/invoice";

export async function GET(request: Request, context: { params: Promise<{ orderId: string }> }) {
  try {
    const { orderId } = await context.params;
    const arrayBuffer = await generateInvoicePdf(orderId);
    
    return new NextResponse(arrayBuffer, {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="invoice-${orderId}.pdf"`,
      },
    });
  } catch (err: any) {
    console.error(err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
