# Moneybird Payment Integration Guide

This guide explains how to add the Moneybird payment linking function to your OpenAI Agent Builder workflow.

## Overview

The `link_moneybird_payment` function allows your AI assistant to record payments against receipts in Moneybird accounting software.

## Files Created

1. **`moneybird-link-payment-function.json`** - OpenAI function definition to add to Agent Builder
2. **`moneybird-payment-implementation.ts`** - TypeScript implementation for handling the API call
3. This README

## Step 1: Add Function to Agent Builder

1. Go to [OpenAI Agent Builder](https://platform.openai.com/agent-builder)
2. Open your workflow
3. Add a new function/tool
4. Copy the contents of `moneybird-link-payment-function.json` into the function definition

The function definition includes:
- **Name**: `link_moneybird_payment`
- **Parameters**:
  - `administration_id` (required) - Your Moneybird administration ID
  - `receipt_id` (required) - The receipt to link payment to
  - `payment_date` (required) - Date in YYYY-MM-DD format
  - `price` (required) - Payment amount as decimal string
  - `financial_account_id` (required) - Bank account/payment method ID
  - `payment_description` (optional) - Notes about the payment

## Step 2: Set Up Environment Variables

Add to your `.env.local`:

```bash
MONEYBIRD_API_TOKEN=your_moneybird_api_token_here
```

Get your API token from:
1. Log in to Moneybird
2. Go to Settings → API & Webhooks
3. Generate a new API token

## Step 3: Implement the Function Handler

If you want this function to be handled **client-side** (in your web app):

1. Add the function handler to `components/ChatKitPanel.tsx` in the `onClientTool` callback:

```typescript
import { handleMoneybirdPaymentTool } from '@/moneybird-payment-implementation';

// In ChatKitPanel component, update onClientTool:
onClientTool: async (invocation) => {
  // ... existing handlers ...

  if (invocation.name === "link_moneybird_payment") {
    const result = await handleMoneybirdPaymentTool(
      invocation.params as LinkPaymentParams
    );
    return result;
  }

  return { success: false };
}
```

If you want this function to be handled **server-side** (recommended for security):

1. Create a new API route: `app/api/moneybird-payment/route.ts`
2. Move the Moneybird API call to this server-side endpoint
3. Have the client-side handler call your API route instead

## Step 4: Server-Side Implementation (Recommended)

Create `app/api/moneybird-payment/route.ts`:

```typescript
import { NextRequest, NextResponse } from 'next/server';
import { linkMoneybirdPayment } from '@/moneybird-payment-implementation';

export async function POST(request: NextRequest) {
  try {
    const params = await request.json();
    const payment = await linkMoneybirdPayment(params);

    return NextResponse.json({
      success: true,
      payment_id: payment.id,
    });
  } catch (error) {
    console.error('Moneybird payment error:', error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    );
  }
}
```

Then update the client handler:

```typescript
if (invocation.name === "link_moneybird_payment") {
  const response = await fetch('/api/moneybird-payment', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(invocation.params),
  });
  return await response.json();
}
```

## Step 5: Test the Integration

1. Restart your development server: `npm run dev`
2. Open the app in your browser
3. Ask the AI assistant to link a payment, for example:
   - "Link a payment of €150 to receipt 12345 paid on 2025-01-15 from account 67890"

## Function Usage Examples

The AI can invoke this function when users request to:
- "Record a payment for this receipt"
- "Mark receipt #12345 as paid"
- "Link a €100 payment to the last receipt"

## Getting Required IDs

### Administration ID
Your Moneybird administration ID can be found in:
- The URL when logged into Moneybird: `https://moneybird.com/{administration_id}/...`
- The API response when listing administrations

### Receipt ID
- Retrieved from previous API calls
- Found in Moneybird receipt URLs
- Returned when creating receipts via API

### Financial Account ID
- List all financial accounts via: `GET /v2/{administration_id}/financial_accounts.json`
- Found in your Moneybird settings under Financial Accounts

## Security Considerations

1. **Never expose API tokens client-side** - Use server-side API routes
2. **Validate all inputs** - Check receipt exists, amount is valid, etc.
3. **Add authentication** - Ensure only authorized users can link payments
4. **Log operations** - Track who links payments and when
5. **Handle errors gracefully** - Provide clear error messages to users

## API Documentation References

- [OpenAI Function Calling](https://platform.openai.com/docs/guides/function-calling)
- [Moneybird API - Create Payment](https://developer.moneybird.com/api/documents-receipts#create-a-payment-2)
- [Moneybird API - Authentication](https://developer.moneybird.com/authentication)

## Troubleshooting

### "Moneybird API error (401)"
- Check your API token is correct
- Verify the token has appropriate permissions

### "Moneybird API error (404)"
- Verify the administration_id is correct
- Check that the receipt_id exists
- Ensure the receipt isn't already fully paid

### "MONEYBIRD_API_TOKEN environment variable is not set"
- Add the token to `.env.local`
- Restart your development server
- For production, set it in your hosting platform's environment variables
