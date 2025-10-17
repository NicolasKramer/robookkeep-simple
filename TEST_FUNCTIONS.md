# Testing Moneybird Functions - Step by Step

## Before Testing

1. **Restart the dev server**:
   ```bash
   # Stop current server (Ctrl+C if running)
   npm run dev
   ```

2. **Open browser DevTools** (F12 or Right-click → Inspect)
   - Go to **Console** tab
   - Keep it open during testing

3. **Verify environment variables in console**:
   ```javascript
   // Paste this in browser console:
   console.log('Token:', process.env.NEXT_PUBLIC_MONEYBIRD_API_TOKEN ? 'SET ✓' : 'MISSING ✗');
   console.log('Admin ID:', process.env.NEXT_PUBLIC_MONEYBIRD_ADMINISTRATION_ID ? 'SET ✓' : 'MISSING ✗');
   ```

## Critical: Configure Functions in Agent Builder

### For EACH function, you must:

1. Go to Agent Builder → Your Workflow → Functions
2. Click "Add Function"
3. **IMPORTANT**: Set execution to **"Client-side"** (not server-side!)
4. Name: Use exact name from JSON (`link_moneybird_payment` or `upload_receipt_attachment`)
5. Paste the JSON definition
6. **Save and PUBLISH the workflow**

Without setting functions to "Client-side", they won't reach your app!

## Test 1: Verify onClientTool Receives Calls

### Add Debug Logging

Temporarily add this logging in your browser console to monitor function calls:

```javascript
// Check if functions are being called
// Look for these logs in console:
[ChatKitPanel] link_moneybird_payment invoked
[ChatKitPanel] upload_receipt_attachment invoked
```

### Test Prompt

Ask the AI:
```
"What functions do you have available?"
```

The AI should mention:
- link_moneybird_payment
- upload_receipt_attachment

## Test 2: Test Payment Linking (Simple)

### Prerequisites:
- Have a receipt ID from Moneybird (e.g., 12345)
- Have a financial mutation ID (bank transaction)
- Have a financial account ID

### Test Prompt:
```
Link receipt 12345 to mutation 67890 with payment of 50 euros on 2025-01-17 from account 54321 with description "test payment"
```

### Expected Browser Console Output:
```
[ChatKitPanel] link_moneybird_payment invoked {
  receipt_id: "12345",
  payment_date: "2025-01-17",
  price: "50",
  financial_account_id: "54321",
  financial_mutation_id: "67890",
  payment_description: "test payment"
}
[ChatKitPanel] Moneybird payment result { success: true, payment_id: "..." }
```

### What to Check:
1. ✅ Console shows function invoked
2. ✅ Network tab shows POST to moneybird.com
3. ✅ Response is 200/201
4. ✅ AI confirms payment linked
5. ✅ Check Moneybird - payment should be visible

### If It Fails:
- **No console log**: Function not configured as client-side in Agent Builder
- **401 error**: Check API token is valid
- **404 error**: Receipt/mutation doesn't exist
- **Network error**: Check API token format

## Test 3: Test Attachment Upload

### Prerequisites:
- Have a receipt ID in Moneybird
- Have a PDF or image file ready

### Test Prompt:
```
[Upload a file via ChatKit]
"Attach this file to receipt 12345 in Moneybird"
```

### Expected Browser Console Output:
```
[ChatKitPanel] upload_receipt_attachment invoked {
  receipt_id: "12345",
  file_name: "receipt.pdf",
  mime_type: "application/pdf",
  file_size: 45678
}
[ChatKitPanel] Upload attachment result { success: true, attachment_id: "..." }
```

### What to Check:
1. ✅ Console shows function invoked
2. ✅ Network tab shows POST with multipart/form-data
3. ✅ Response is 200/201
4. ✅ AI confirms upload
5. ✅ Check Moneybird - attachment visible on receipt

## Test 4: Complete Workflow

Upload a receipt and ask:
```
"Process this receipt completely - extract the data, attach the file, and link the payment"
```

Expected sequence:
1. AI extracts data from file
2. AI calls `upload_receipt_attachment`
3. AI calls `link_moneybird_payment`
4. AI confirms both actions completed

## Debugging Checklist

If functions aren't working:

### ✅ Agent Builder Configuration
- [ ] Functions added to workflow
- [ ] Functions set to **Client-side** execution
- [ ] Function names match exactly (case-sensitive!)
- [ ] Workflow is **published** (not just saved)
- [ ] Workflow ID in `.env.local` matches published workflow

### ✅ Environment Setup
- [ ] `.env.local` has all 4 variables
- [ ] Dev server restarted after .env changes
- [ ] Browser console shows env vars are loaded

### ✅ Code Implementation
- [ ] `ChatKitPanel.tsx` has both function handlers
- [ ] Function names in code match Agent Builder names
- [ ] Imports are correct (`handleMoneybirdPaymentTool`, etc.)
- [ ] No TypeScript errors (`npm run build`)

### ✅ Moneybird API
- [ ] API token is valid (test with curl)
- [ ] Administration ID is correct
- [ ] Receipt/mutation IDs exist
- [ ] API token has correct permissions

## Quick Test: Manual Function Call

To test the functions directly without AI, add a test button (temporary):

```typescript
// Add to your page temporarily for testing
<button onClick={async () => {
  const result = await handleMoneybirdPaymentTool({
    receipt_id: "12345",
    payment_date: "2025-01-17",
    price: "50.00",
    financial_account_id: "54321",
    financial_mutation_id: "67890",
    payment_description: "Test"
  });
  console.log('Manual test result:', result);
}}>
  Test Payment Function
</button>
```

This helps isolate whether the issue is:
- Function implementation (if button fails)
- Agent Builder configuration (if button works but AI doesn't call it)

## Common Error Messages

### "There was an error while generating agent response"
- **Cause**: Function not configured as client-side, or function failed
- **Fix**: Check Agent Builder settings, check browser console for actual error

### "NEXT_PUBLIC_MONEYBIRD_API_TOKEN environment variable is not set"
- **Cause**: Env var missing or server not restarted
- **Fix**: Verify `.env.local`, restart dev server

### "Moneybird API error (401)"
- **Cause**: Invalid or expired API token
- **Fix**: Generate new token in Moneybird settings

### "Moneybird API error (404)"
- **Cause**: Receipt/mutation/account doesn't exist
- **Fix**: Verify IDs are correct in Moneybird

### "Function call succeeded but AI says error"
- **Cause**: Return value format incorrect
- **Fix**: Check function returns `{ success: true/false, ... }`

## Next Steps After Successful Test

Once functions work:
1. Test edge cases (missing data, invalid IDs, etc.)
2. Test error handling
3. Test with real receipts
4. Document your specific workflow patterns
5. Deploy to production

## Still Having Issues?

1. Share browser console output
2. Share Network tab details (redact sensitive tokens!)
3. Confirm Agent Builder configuration
4. Try the manual test button approach
5. Check `TROUBLESHOOTING.md` for more detailed debugging
