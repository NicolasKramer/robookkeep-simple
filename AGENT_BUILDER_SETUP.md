# Agent Builder Configuration - Critical Setup Steps

## The #1 Most Common Issue

**Functions must be configured as CLIENT-SIDE tools in Agent Builder!**

If you add them as server-side functions, OpenAI will try to execute them on their servers instead of calling your web app, and it will fail.

## Step-by-Step: Adding Functions Correctly

### For Each Function (Do This Twice - Once for Each Function)

#### 1. Open Agent Builder
- Go to https://platform.openai.com/agent-builder
- Open your workflow (ID: wf_68f122bc0fc48190a90b65542b1ba3bd0792d89c7b042d35)

#### 2. Add Function/Tool
- Click "Add Tool" or "Add Function"
- Look for execution type options

#### 3. **CRITICAL**: Select "Client-Side" Execution
- Options might be: "Server-side" vs "Client-side"
- Or: "Function Calling" vs "Client Tool"
- **Choose the option that executes on the CLIENT/BROWSER**
- This tells OpenAI to send the function call to your app

#### 4. Enter Function Details

**For Payment Linking Function:**
```
Name: link_moneybird_payment
Execution: Client-side ← CRITICAL!
Description: Links a payment to a receipt in Moneybird accounting system...

[Paste entire JSON from moneybird-link-payment-function.json]
```

**For Attachment Upload Function:**
```
Name: upload_receipt_attachment
Execution: Client-side ← CRITICAL!
Description: Uploads a file attachment (PDF or image) to a receipt in Moneybird...

[Paste entire JSON from moneybird-upload-attachment-function.json]
```

#### 5. Save and PUBLISH
- Click Save
- **Click PUBLISH** (not just save as draft!)
- Workflow must be published for changes to take effect

#### 6. Verify
- Check that both functions appear in your workflow
- Verify both are marked as "Client-side" or "Client tool"
- Note the workflow ID hasn't changed

## Verifying Configuration

### In Agent Builder, you should see:
```
Functions/Tools:
✓ link_moneybird_payment (Client-side)
✓ upload_receipt_attachment (Client-side)
```

If you see "Server-side" or no execution type indicator, **delete and re-add** as client-side.

## Common Agent Builder Issues

### Issue 1: Can't Find "Client-Side" Option

If Agent Builder doesn't have a clear client-side option:
- Look for "Custom Action" or "Client Action"
- Check if there's a toggle for execution location
- The UI may vary, but there should be a way to mark it as client-executed

### Issue 2: Function Appears But Never Called

**Symptoms:**
- AI acknowledges the function exists
- But never actually calls it
- No logs in browser console

**Fix:**
- Function is probably configured as server-side
- Delete and re-add as client-side
- Republish workflow

### Issue 3: "Error While Generating Response"

**Symptoms:**
- AI tries to use function
- Gets generic error
- No specific error message

**Causes:**
1. Function configured as server-side (most common!)
2. Function parameters don't match
3. Required parameters missing

**Fix:**
- Verify client-side configuration
- Check JSON schema is valid
- Ensure all required parameters listed

### Issue 4: Workflow Not Updating

**Symptoms:**
- Made changes but AI behavior doesn't change
- Old function definitions still active

**Fix:**
- Make sure you clicked **PUBLISH** not just Save
- Wait 30 seconds for changes to propagate
- Reload your web app
- Try in incognito window

## Alternative: Using OpenAI API Directly

If Agent Builder doesn't support client-side tools properly, you can configure via API:

```javascript
// This is what Agent Builder should be doing
{
  "tools": [
    {
      "type": "function",
      "function": {
        "name": "link_moneybird_payment",
        "description": "Links a payment to a receipt...",
        "parameters": { /* schema */ }
      }
    }
  ],
  "tool_choice": "auto"
}
```

The key is that these functions are sent to the client via ChatKit's `onClientTool` callback.

## Testing Configuration

### Test 1: Ask AI About Functions
```
User: "What tools and functions do you have access to?"
```

AI should mention:
- link_moneybird_payment
- upload_receipt_attachment

If AI doesn't know about them → Not configured in workflow

### Test 2: Try to Use Function
```
User: "Link payment to receipt 12345"
```

**If browser console shows nothing:**
- Function not configured as client-side
- Function name mismatch
- Workflow not published

**If browser console shows function call:**
- ✓ Configuration is correct
- Issue is in implementation

## Workflow Publishing Checklist

Before testing, verify:
- [ ] Both functions added to workflow
- [ ] Both set to CLIENT-SIDE execution
- [ ] Function names match code exactly
- [ ] JSON schema is valid (no syntax errors)
- [ ] Workflow **PUBLISHED** (not draft)
- [ ] Workflow ID in `.env.local` matches
- [ ] Dev server restarted
- [ ] Browser cache cleared

## If Still Not Working

### Check Workflow Basics

1. **Is workflow active?**
   - Check in Agent Builder dashboard
   - Verify it's not in draft mode

2. **Is API key correct?**
   - From same org/project as workflow
   - Not expired

3. **Is session creating successfully?**
   - Check browser console on page load
   - Look for session creation logs

### Check ChatKit Integration

1. **Is onClientTool configured?**
   ```typescript
   // Should be in useChatKit options
   onClientTool: async (invocation) => {
     // Handler code
   }
   ```

2. **Are function names exact matches?**
   - Agent Builder: `link_moneybird_payment`
   - Code: `invocation.name === "link_moneybird_payment"`
   - Even spacing/capitalization matters!

## Contact OpenAI Support

If Agent Builder doesn't support client-side tools for your account:
1. Contact OpenAI support
2. Ask about "client-side function calling" or "client tools"
3. Mention you're using ChatKit
4. Reference this use case: "I need to call functions in my web app, not on OpenAI servers"

## Temporary Workaround

If client-side tools aren't available, you could:
1. Create API routes in your Next.js app
2. Configure those as server-side functions
3. Have the server-side functions call Moneybird
4. Less secure (exposes logic) but would work

See `MONEYBIRD_INTEGRATION.md` for server-side implementation approach.
