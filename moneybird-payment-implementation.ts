/**
 * Implementation for linking payments to Moneybird receipts
 * This code would be called when the OpenAI function is invoked
 */

interface LinkPaymentParams {
  administration_id: string;
  receipt_id: string;
  payment_date: string;
  price: string;
  financial_account_id: string;
  payment_description?: string;
}

interface MoneybirdPaymentResponse {
  id: string;
  administration_id: string;
  invoice_id: string;
  financial_account_id: string;
  user_id: string;
  payment_date: string;
  price: string;
  price_base: string;
  created_at: string;
  updated_at: string;
}

/**
 * Links a payment to a receipt in Moneybird
 * API Documentation: https://developer.moneybird.com/api/documents-receipts#create-a-payment-2
 */
export async function linkMoneybirdPayment(
  params: LinkPaymentParams
): Promise<MoneybirdPaymentResponse> {
  const { administration_id, receipt_id, ...paymentData } = params;

  // Get Moneybird API token from environment
  const apiToken = process.env.MONEYBIRD_API_TOKEN;
  if (!apiToken) {
    throw new Error("MONEYBIRD_API_TOKEN environment variable is not set");
  }

  // Construct the API endpoint
  const endpoint = `https://moneybird.com/api/v2/${administration_id}/documents/receipts/${receipt_id}/payments.json`;

  // Prepare request body
  const requestBody = {
    payment: {
      payment_date: paymentData.payment_date,
      price: paymentData.price,
      financial_account_id: paymentData.financial_account_id,
      ...(paymentData.payment_description && {
        description: paymentData.payment_description,
      }),
    },
  };

  try {
    const response = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiToken}`,
      },
      body: JSON.stringify(requestBody),
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(
        `Moneybird API error (${response.status}): ${errorText}`
      );
    }

    const data = (await response.json()) as MoneybirdPaymentResponse;
    return data;
  } catch (error) {
    console.error("Failed to link payment to Moneybird receipt:", error);
    throw error;
  }
}

/**
 * Example usage in your ChatKit application
 * This would be called from the onClientTool handler
 */
export async function handleMoneybirdPaymentTool(
  params: LinkPaymentParams
): Promise<{ success: boolean; payment_id?: string; error?: string }> {
  try {
    const payment = await linkMoneybirdPayment(params);
    return {
      success: true,
      payment_id: payment.id,
    };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error occurred",
    };
  }
}
