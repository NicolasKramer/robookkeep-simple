# Troubleshooting Moneybird Functions

## "There was an error while generating agent response"

This error typically means the functions aren't being invoked correctly. Let's debug step by step.

## Step 1: Verify Function Configuration in Agent Builder

### Critical: Functions Must Be Client-Side Tools

When adding functions to Agent Builder, you need to configure them as **client-side tools**:

1. Open your workflow in Agent Builder
2. Add a new function/tool
3. **Important**: Set the execution type to **"Client"** (not "Server")
4. Paste the function definition JSON
5. Save and republish the workflow

### Why Client-Side?

These functions are implemented in your web app (client-side), not on OpenAI's servers. The AI needs to know to send the function call to your app via the `onClientTool` callback.

## Step 2: Restart Dev Server

After making code changes, **always restart**:

```bash
# Stop current server (Ctrl+C)
npm run dev
```

## Step 3: Check Browser Console

Open browser DevTools (F12) and look for:

### Good Signs:
```
[ChatKitPanel] link_moneybird_payment invoked { ... }
[ChatKitPanel] Moneybird payment result { success: true, ... }
```

### Bad Signs:
```
ChatKit error: ...
Failed to link payment to Moneybird receipt: ...
NEXT_PUBLIC_MONEYBIRD_API_TOKEN environment variable is not set
```

## Step 4: Verify Environment Variables

Make sure `.env.local` has all three variables:

```bash
OPENAI_API_KEY=sk-svcacct-...
NEXT_PUBLIC_CHATKIT_WORKFLOW_ID=wf_...
NEXT_PUBLIC_MONEYBIRD_API_TOKEN=...
NEXT_PUBLIC_MONEYBIRD_ADMINISTRATION_ID=260158118352127507
```

**Check in browser console:**
```javascript
// Run this in browser console to verify env vars are loaded
console.log(process.env.NEXT_PUBLIC_MONEYBIRD_API_TOKEN ? 'Token set' : 'Token missing')
console.log(process.env.NEXT_PUBLIC_MONEYBIRD_ADMINISTRATION_ID ? 'Admin ID set' : 'Admin ID missing')
```

## Step 5: Test Function Definitions

### Test link_moneybird_payment in Agent Builder:

Make sure the function definition in Agent Builder matches exactly:

```json
{
  "name": "link_moneybird_payment",
  "description": "Links a payment to a receipt in Moneybird accounting system...",
  "strict": true,
  "parameters": {
    "type": "object",
    "required": [
      "receipt_id",
      "payment_date",
      "price",
      "financial_account_id",
      "financial_mutation_id",
      "payment_description"
    ],
    "properties": { ... }
  }
}
```

**Critical checks:**
- ✅ All 6 parameters in `required` array
- ✅ `strict: true` is set
- ✅ Function execution type is **Client**
- ✅ Workflow is **published**

## Step 6: Check Network Requests

In browser DevTools → Network tab:

1. Try to use the function
2. Look for requests to `moneybird.com`
3. Check request/response details

### Expected:
- Request to `https://moneybird.com/api/v2/260158118352127507/documents/receipts/...`
- Status 200 or 201
- Response with payment/attachment data

### Common Issues:

**401 Unauthorized**
- API token is invalid or expired
- Generate new token in Moneybird settings

**404 Not Found**
- Receipt ID doesn't exist
- Administration ID is wrong

**403 Forbidden**
- API token doesn't have permissions
- Check token scope in Moneybird

## Step 7: Verify Function Names Match

Check that function names in Agent Builder **exactly match** the handlers in code:

| Agent Builder | ChatKitPanel.tsx |
|--------------|------------------|
| `link_moneybird_payment` | `invocation.name === "link_moneybird_payment"` |
| `upload_receipt_attachment` | `invocation.name === "upload_receipt_attachment"` |

Even a small typo breaks the connection!

## Step 8: Test with Simple Request

Try the simplest possible request first:

```
"Link receipt 12345 to mutation 67890 for 50 euros paid on 2025-01-17 from account 54321"
```

Make sure:
- Receipt 12345 exists in Moneybird
- Mutation 67890 exists
- Financial account 54321 exists

## Step 9: Check ChatKit Configuration

Verify the `onClientTool` callback is properly configured:

```typescript
// In ChatKitPanel.tsx
onClientTool: async (invocation: {
  name: string;
  params: Record<string, unknown>;
}) => {
  // Should have handlers for:
  // - switch_theme
  // - record_fact
  // - link_moneybird_payment  ← Check this exists
  // - upload_receipt_attachment ← Check this exists

  return { success: false }; // If none match
}
```

## Step 10: Enable Detailed Logging

Add more logging to see what's happening:

```typescript
// In ChatKitPanel.tsx onClientTool
onClientTool: async (invocation) => {
  console.log('=== TOOL INVOKED ===');
  console.log('Name:', invocation.name);
  console.log('Params:', invocation.params);

  // ... rest of handlers

  console.log('=== NO HANDLER FOUND ===');
  return { success: false };
}
```

## Common Problems & Solutions

### Problem: "AI doesn't call the function"

**Solutions:**
1. Make sure workflow is **published** in Agent Builder
2. Verify function is set to **Client** execution
3. Try being more explicit: "Call the link_moneybird_payment function..."
4. Check function description is clear about when to use it

### Problem: "Function called but nothing happens"

**Solutions:**
1. Check browser console for errors
2. Verify environment variables are loaded
3. Check network tab for API calls
4. Verify Moneybird API token has permissions

### Problem: "CORS errors"

**Solutions:**
- Shouldn't happen with Moneybird API
- If it does, might need server-side implementation
- Check if API token is correctly formatted

### Problem: "Base64 encoding errors" (for attachments)

**Solutions:**
1. Verify file content is valid base64
2. Check MIME type matches file type
3. Try with smaller file first
4. Make sure OpenAI provides file in correct format

## Quick Diagnostic Commands

Run these in your terminal:

```bash
# Check if server is running
ps aux | grep "next dev"

# Check environment file
cat .env.local

# Rebuild to check for errors
npm run build

# Check for TypeScript errors
npx tsc --noEmit
```

## Still Not Working?

### Collect Debug Information:

1. **Browser Console Output** - Copy all logs
2. **Network Tab** - Export HAR file of failed requests
3. **Agent Builder Config** - Screenshot function definitions
4. **Environment Variables** - Verify all are set (don't share actual tokens!)

### Test Individual Components:

**Test 1: Check onClientTool fires**
```javascript
// Add at top of onClientTool callback
console.log('onClientTool called with:', invocation.name);
```

**Test 2: Check Moneybird API directly**
```bash
curl -X GET \
  "https://moneybird.com/api/v2/260158118352127507/financial_accounts.json" \
  -H "Authorization: Bearer YOUR_TOKEN"
```

**Test 3: Verify workflow connection**
- Restart dev server
- Clear browser cache
- Try in incognito window
- Check workflow ID matches in .env.local

## Need More Help?

Check these files for reference:
- `CLIENT_SIDE_IMPLEMENTATION.md` - Payment function details
- `UPLOAD_ATTACHMENT_GUIDE.md` - Attachment function details
- `MONEYBIRD_FUNCTIONS_SUMMARY.md` - Both functions overview

## Production Checklist

Before deploying, verify:
- [ ] Functions work in development
- [ ] Environment variables set in hosting
- [ ] Workflow published and stable
- [ ] Error handling tested
- [ ] Moneybird API token has correct permissions
- [ ] Domain allowlisted in OpenAI dashboard
