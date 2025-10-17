# Moneybird Integration - Complete Function Summary

## Overview

Your ChatKit application now has **two Moneybird functions** integrated:

1. **`link_moneybird_payment`** - Links payments to receipts
2. **`upload_receipt_attachment`** - Uploads files (PDFs/images) to receipts

## Quick Start

### 1. Add Both Functions to Agent Builder

Copy these JSON definitions into your Agent Builder:
- `moneybird-link-payment-function.json`
- `moneybird-upload-attachment-function.json`

### 2. Environment Variables (Already Configured)

```bash
NEXT_PUBLIC_MONEYBIRD_API_TOKEN=your_token
NEXT_PUBLIC_MONEYBIRD_ADMINISTRATION_ID=260158118352127507
```

### 3. Restart Dev Server

```bash
npm run dev
```

## Function Comparison

| Feature | link_moneybird_payment | upload_receipt_attachment |
|---------|----------------------|--------------------------|
| **Purpose** | Link payment to receipt | Attach file to receipt |
| **When to use** | After identifying bank transaction | When user uploads receipt file |
| **Key parameter** | `financial_mutation_id` | `file_content` (base64) |
| **API endpoint** | `POST .../payments.json` | `POST .../attachments.json` |
| **Response** | Payment ID | Attachment ID |

## Complete Workflow Example

Here's how the AI can process a receipt end-to-end:

### Scenario: User uploads a receipt PDF

1. **User**: Uploads `receipt.pdf` to ChatKit
2. **AI**: Reads the PDF and extracts:
   - Vendor: "Office Supplies Co"
   - Amount: €16.25
   - Date: 2025-01-15
   - Receipt ID in Moneybird: 12345
   - Bank mutation ID: 67890

3. **AI calls**: `upload_receipt_attachment`
   ```json
   {
     "receipt_id": "12345",
     "file_content": "JVBERi0xLjQKJeLjz9...",
     "file_name": "receipt.pdf",
     "mime_type": "application/pdf"
   }
   ```
   ✅ Result: Attachment ID 111

4. **AI calls**: `link_moneybird_payment`
   ```json
   {
     "receipt_id": "12345",
     "payment_date": "2025-01-15",
     "price": "16.25",
     "financial_account_id": "54321",
     "financial_mutation_id": "67890",
     "payment_description": "Office supplies payment"
   }
   ```
   ✅ Result: Payment ID 222

5. **Result**: Receipt 12345 in Moneybird now has:
   - ✅ The original PDF attached
   - ✅ Payment linked to bank transaction
   - ✅ Complete audit trail

## Function Parameters

### link_moneybird_payment
```typescript
{
  receipt_id: string           // Required
  payment_date: string         // Required (YYYY-MM-DD)
  price: string               // Required (e.g., "99.95")
  financial_account_id: string // Required
  financial_mutation_id: string // Required (or "" if manual)
  payment_description: string  // Required (or "" if none)
}
```

### upload_receipt_attachment
```typescript
{
  receipt_id: string      // Required
  file_content: string    // Required (base64)
  file_name: string       // Required (e.g., "receipt.pdf")
  mime_type: string       // Required (e.g., "application/pdf")
}
```

## Testing Both Functions

### Test 1: Upload and Link
```
User: "Process this receipt and link it to mutation 67890"

Expected AI actions:
1. Extract data from uploaded file
2. Call upload_receipt_attachment
3. Call link_moneybird_payment
4. Confirm completion
```

### Test 2: Link Only
```
User: "Link receipt 12345 to mutation 67890 for €50"

Expected AI actions:
1. Call link_moneybird_payment
2. Confirm payment linked
```

### Test 3: Upload Only
```
User: "Attach this PDF to receipt 12345"

Expected AI actions:
1. Call upload_receipt_attachment
2. Confirm file attached
```

## Debugging

Open browser console to see:

```javascript
// When uploading attachment
[ChatKitPanel] upload_receipt_attachment invoked {
  receipt_id: "12345",
  file_name: "receipt.pdf",
  mime_type: "application/pdf",
  file_size: 45678
}
[ChatKitPanel] Upload attachment result { success: true, attachment_id: "111" }

// When linking payment
[ChatKitPanel] link_moneybird_payment invoked {
  receipt_id: "12345",
  payment_date: "2025-01-15",
  price: "16.25",
  ...
}
[ChatKitPanel] Moneybird payment result { success: true, payment_id: "222" }
```

## Common Use Cases

### 1. Receipt Processing Automation
User uploads receipt → AI processes → Both functions called automatically

### 2. Manual Attachment
User: "Attach this to receipt X" → AI uploads file

### 3. Payment Reconciliation
User: "Link mutation X to receipt Y" → AI links payment

### 4. Bulk Processing
User uploads multiple receipts → AI processes each one with both functions

## Error Handling

Both functions return structured error responses:

```typescript
{
  success: false,
  error: "Description of what went wrong"
}
```

Common errors:
- **Receipt not found**: Create receipt before calling functions
- **Invalid mutation ID**: Check bank transaction exists
- **File too large**: Compress or split file
- **Authentication failed**: Verify API token is correct

## File Organization

```
/lib/moneybird.ts                          # Core implementation
/components/ChatKitPanel.tsx               # Client-side handlers
/moneybird-link-payment-function.json      # Function 1 definition
/moneybird-upload-attachment-function.json # Function 2 definition
/MONEYBIRD_INTEGRATION.md                  # General integration guide
/CLIENT_SIDE_IMPLEMENTATION.md             # Payment function details
/UPLOAD_ATTACHMENT_GUIDE.md                # Attachment function details
/MONEYBIRD_FUNCTIONS_SUMMARY.md            # This file
```

## Next Steps

1. ✅ Both functions implemented
2. ✅ Environment configured
3. 📝 Add both functions to Agent Builder
4. 🧪 Test individually and together
5. 🎯 Create AI prompts for common workflows
6. 🚀 Deploy to production

## Support

For detailed information:
- Payment linking: See `CLIENT_SIDE_IMPLEMENTATION.md`
- File uploads: See `UPLOAD_ATTACHMENT_GUIDE.md`
- General setup: See `MONEYBIRD_INTEGRATION.md`

## Production Checklist

Before deploying:
- [ ] Both functions added to Agent Builder
- [ ] Functions tested individually
- [ ] End-to-end workflow tested
- [ ] Error handling verified
- [ ] Environment variables set in hosting platform
- [ ] Moneybird domain allowlisted (if applicable)
- [ ] Consider server-side implementation for better security
