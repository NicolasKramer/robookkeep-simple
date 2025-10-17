# Debug Steps - Right Now

## 1. Restart Dev Server

```bash
# Kill current server
pkill -f "next dev"

# Start fresh
npm run dev
```

## 2. Open Browser Console

1. Open your app: http://localhost:3000
2. Press **F12** (or Cmd+Option+I on Mac)
3. Go to **Console** tab
4. **Clear the console** (trash icon or Cmd+K)

## 3. Try a Simple Test

Ask the AI:
```
"What tools do you have available?"
```

## 4. What to Look For

### Scenario A: AI doesn't mention Moneybird functions

**What you'll see:**
- AI talks about general capabilities
- No mention of `link_moneybird_payment` or `upload_receipt_attachment`

**What this means:**
- Functions are NOT configured in Agent Builder
- Or they're configured as server-side instead of client-side

**Fix:**
1. Go to Agent Builder
2. Verify functions are added
3. Verify they're set to "Client-side" execution
4. Re-publish workflow

---

### Scenario B: AI mentions functions but doesn't call them

**What you'll see:**
- AI says "I can link payments" or similar
- But when you ask it to do something, nothing happens
- Error message: "There was an error while generating agent response"
- **No console logs at all**

**What this means:**
- Functions configured wrong (server-side instead of client-side)

**Fix:**
- Delete functions from Agent Builder
- Re-add as CLIENT-SIDE tools
- Republish

---

### Scenario C: Console shows "=== CLIENT TOOL CALLED ==="

**What you'll see:**
```
=== CLIENT TOOL CALLED ===
Tool name: link_moneybird_payment
Tool params: { ... }
[ChatKitPanel] ✓ Matched link_moneybird_payment handler
```

**What this means:**
- ✅ Functions ARE configured correctly!
- ✅ Your app is receiving the function calls
- Problem is in the implementation

**Next steps:**
1. Look for errors after this log
2. Check network tab for API calls to moneybird.com
3. Look for error messages

---

### Scenario D: Console shows "=== CHATKIT ERROR ==="

**What you'll see:**
```
=== CHATKIT ERROR ===
Error object: {...}
Error details: {...}
```

**What this means:**
- The function call itself failed
- Look at the error details to see why

**Common errors:**
- "NEXT_PUBLIC_MONEYBIRD_API_TOKEN environment variable is not set"
- "Moneybird API error (401)"
- "Moneybird API error (404)"

---

## 5. Specific Test Commands

### Test 1: Check if onClientTool fires

Ask AI:
```
"Switch to dark mode"
```

Expected console output:
```
=== CLIENT TOOL CALLED ===
Tool name: switch_theme
```

If you see this → onClientTool works!
If you don't → ChatKit integration problem

---

### Test 2: Try Moneybird function

Ask AI:
```
"Link receipt 12345 to mutation 67890 for 50 euros paid today from account 54321"
```

**Expected console output if WORKING:**
```
=== CLIENT TOOL CALLED ===
Tool name: link_moneybird_payment
Tool params: {
  receipt_id: "12345",
  payment_date: "2025-01-17",
  price: "50",
  ...
}
[ChatKitPanel] ✓ Matched link_moneybird_payment handler
[ChatKitPanel] Moneybird payment result { success: true, ... }
```

**If you see NOTHING:**
- Function not configured as client-side in Agent Builder

---

## 6. Network Tab Check

1. Open DevTools → **Network** tab
2. Try the test command again
3. Look for requests to `moneybird.com`

**If you see requests:**
- ✅ Function is being called
- Check response status (200 = good, 401/404 = error)
- Click on request to see details

**If NO requests to moneybird.com:**
- onClientTool never fired
- Back to configuration issue

---

## 7. Quick Checklist

Run through this:

**Environment:**
- [ ] `.env.local` has all 4 variables
- [ ] Dev server restarted after .env changes
- [ ] Browser console shows token is set (run: `console.log(!!process.env.NEXT_PUBLIC_MONEYBIRD_API_TOKEN)`)

**Agent Builder:**
- [ ] Functions added to workflow
- [ ] Functions set to **CLIENT-SIDE** (not server-side)
- [ ] Function names exactly: `link_moneybird_payment` and `upload_receipt_attachment`
- [ ] Workflow **PUBLISHED** (not draft)

**Code:**
- [ ] No TypeScript errors (`npm run build`)
- [ ] Dev server running without errors
- [ ] Browser console clear of errors on page load

---

## 8. Copy/Paste This to Test

Open browser console and paste:

```javascript
// Test 1: Check env vars
console.log('API Token set:', !!process.env.NEXT_PUBLIC_MONEYBIRD_API_TOKEN);
console.log('Admin ID set:', !!process.env.NEXT_PUBLIC_MONEYBIRD_ADMINISTRATION_ID);

// Test 2: Check if onClientTool exists
console.log('Checking ChatKit integration...');
// If you see errors here, ChatKit isn't loaded yet
```

---

## 9. What to Share if Still Broken

Copy and paste from browser console:

1. **All logs** when you try to use the function
2. **Network tab** - any requests to moneybird.com
3. **Agent Builder screenshot** - showing function configuration
4. The **exact prompt** you're using

Share these and we can pinpoint the exact issue!

---

## Common Issues & Quick Fixes

| Symptom | Cause | Fix |
|---------|-------|-----|
| No console logs at all | Function not client-side | Reconfigure in Agent Builder |
| "No handler found for tool: X" | Function name mismatch | Check exact names match |
| "API token not set" | Env var issue | Verify .env.local, restart server |
| "401 error" | Invalid token | Generate new token in Moneybird |
| "404 error" | Receipt doesn't exist | Check receipt ID |

---

## Pro Tip

Keep the console open and filtered to show only relevant logs:

1. In console, click the **filter icon**
2. Type: `ChatKit`
3. Now you'll only see ChatKit-related logs

This makes debugging much easier!
