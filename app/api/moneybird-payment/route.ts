export const runtime = "edge";

interface LinkPaymentRequest {
  receipt_id: string;
  payment_date: string;
  price: string;
  financial_account_id: string;
  financial_mutation_id: string;
  payment_description: string;
}

export async function POST(request: Request): Promise<Response> {
  try {
    const apiToken = process.env.MONEYBIRD_API_TOKEN;
    const administrationId = process.env.MONEYBIRD_ADMINISTRATION_ID;

    if (!apiToken) {
      console.error("[moneybird-payment] Missing MONEYBIRD_API_TOKEN");
      return Response.json(
        { success: false, error: "MONEYBIRD_API_TOKEN environment variable is not set" },
        { status: 500 }
      );
    }

    if (!administrationId) {
      console.error("[moneybird-payment] Missing MONEYBIRD_ADMINISTRATION_ID");
      return Response.json(
        { success: false, error: "MONEYBIRD_ADMINISTRATION_ID environment variable is not set" },
        { status: 500 }
      );
    }

    const body = await request.json() as LinkPaymentRequest;
    const { receipt_id, payment_date, price, financial_account_id, financial_mutation_id, payment_description } = body;

    console.log("[moneybird-payment] Linking payment to receipt:", receipt_id);

    const url = `https://moneybird.com/api/v2/${administrationId}/documents/receipts/${receipt_id}/payments.json`;

    const payload = {
      payment: {
        payment_date,
        price,
        price_base: price, // Base price (before exchange rate) - use same as price for now
        financial_account_id,
        financial_mutation_id: financial_mutation_id || undefined,
        payment_description: payment_description || undefined,
      },
    };

    console.log("[moneybird-payment] API URL:", url);
    console.log("[moneybird-payment] Payload:", payload);

    const response = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiToken}`,
      },
      body: JSON.stringify(payload),
    });

    const responseText = await response.text();
    console.log("[moneybird-payment] Response status:", response.status);
    console.log("[moneybird-payment] Response body:", responseText);

    if (!response.ok) {
      let errorMessage = `Moneybird API error (${response.status})`;
      try {
        const errorData = JSON.parse(responseText);
        errorMessage = errorData.error || errorMessage;
      } catch {
        errorMessage = responseText || errorMessage;
      }

      console.error("[moneybird-payment] API error:", errorMessage);
      return Response.json(
        { success: false, error: errorMessage },
        { status: response.status }
      );
    }

    const data = JSON.parse(responseText);
    const paymentId = data.id;

    console.log("[moneybird-payment] Success! Payment ID:", paymentId);

    return Response.json({
      success: true,
      payment_id: paymentId,
    });
  } catch (error) {
    console.error("[moneybird-payment] Unexpected error:", error);
    return Response.json(
      {
        success: false,
        error: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}
