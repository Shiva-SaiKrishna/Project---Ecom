import { NextResponse } from "next/server";
import { Resend } from "resend";
import { generateInvoicePdf } from "@/lib/invoice";

// Initialize Resend with API Key from env
const resend = new Resend(process.env.RESEND_API_KEY || "re_mock_key");

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { email, orderId, amount, items, customerName } = body;

    if (!email || !orderId) {
      return NextResponse.json(
        { error: "Missing required fields" },
        { status: 400 }
      );
    }

    // Since we don't have a verified domain yet, if the user doesn't have one,
    // Resend only allows sending to the registered email address (sandbox mode)
    // We'll use a placeholder "from" address that they must replace once they verify a domain on Resend.
    const fromEmail = process.env.RESEND_FROM_EMAIL || "onboarding@resend.dev";

    // Format the items for the email body
    const itemsHtml = items.map((item: any) => `
      <tr>
        <td style="padding: 12px; border-bottom: 1px solid #eee;">${item.name || "Item"}</td>
        <td style="padding: 12px; border-bottom: 1px solid #eee; text-align: center;">${item.quantity}</td>
        <td style="padding: 12px; border-bottom: 1px solid #eee; text-align: right;">₹${item.price}</td>
      </tr>
    `).join("");

    // Generate the PDF Invoice
    const invoiceBuffer = await generateInvoicePdf(orderId);

    const data = await resend.emails.send({
      from: `Srinivasa Computers <${fromEmail}>`,
      to: [email],
      subject: `Order Receipt #${orderId.substring(0, 8)} - Srinivasa Computers`,
      html: `
        <div style="font-family: Arial, sans-serif; max-w: 600px; margin: 0 auto; border: 1px solid #eaeaea; border-radius: 8px; overflow: hidden;">
          <div style="background-color: #0050d1; padding: 24px; text-align: center; color: white;">
            <h1 style="margin: 0; font-size: 24px; text-transform: uppercase; letter-spacing: 2px;">Srinivasa Computers</h1>
            <p style="margin: 8px 0 0; opacity: 0.9;">Thank you for your purchase, ${customerName}!</p>
          </div>
          
          <div style="padding: 32px;">
            <h2 style="font-size: 20px; color: #1a1a1a; margin-top: 0;">Order Receipt</h2>
            <p style="color: #666; font-size: 14px;">Order ID: <strong>#${orderId}</strong></p>
            <p style="color: #666; font-size: 14px;">We have attached your official PDF invoice to this email.</p>
            
            <table style="width: 100%; border-collapse: collapse; margin-top: 24px;">
              <thead>
                <tr style="background-color: #f9f9f9; color: #666; font-size: 12px; text-transform: uppercase;">
                  <th style="padding: 12px; text-align: left;">Product</th>
                  <th style="padding: 12px; text-align: center;">Qty</th>
                  <th style="padding: 12px; text-align: right;">Price</th>
                </tr>
              </thead>
              <tbody>
                ${itemsHtml}
              </tbody>
              <tfoot>
                <tr>
                  <td colspan="2" style="padding: 16px 12px; text-align: right; font-weight: bold; font-size: 16px;">Total Amount:</td>
                  <td style="padding: 16px 12px; text-align: right; font-weight: bold; font-size: 16px; color: #0050d1;">₹${amount}</td>
                </tr>
              </tfoot>
            </table>

            <div style="margin-top: 32px; padding-top: 24px; border-top: 1px solid #eee; text-align: center; color: #888; font-size: 12px;">
              <p>Srinivasa Computers | Pragati Nagar, Nizamabad</p>
              <p>For support, call us at +91 9440502488</p>
            </div>
          </div>
        </div>
      `,
      attachments: [
        {
          filename: `Invoice-${orderId.substring(0, 8)}.pdf`,
          content: Buffer.from(invoiceBuffer),
        }
      ]
    });

    return NextResponse.json({ success: true, data });
  } catch (error: any) {
    console.error("Error sending email:", error);
    return NextResponse.json(
      { error: error.message || "Failed to send email" },
      { status: 500 }
    );
  }
}
