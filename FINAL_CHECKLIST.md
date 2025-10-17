# Final Setup Checklist - Moneybird Client Tools

## Current Situation

✅ Code is correct - server-side API routes created
✅ No more CORS errors - using Next.js API routes
❌ Client tools not being called - no green circles
❌ QUIC protocol errors - OpenAI connectivity issues

## The Core Issue

**Client tools are STILL not properly configured in Agent Builder**

Evidence:
- Weather tool worked (green circles) when configured correctly
- Moneybird tools show NO green circles
- Therefore: Moneybird tools are not configured the same way as weather tool

## Critical Questions

### 1. Where did you add the weather tool that WORKED?

Think back to when the weather tool showed 🟢 green circles:
- What section of Agent Builder was it in?
- What exact steps did you follow?
- Can you see it listed somewhere in the UI?

### 2. Did you add Moneybird tools in the EXACT SAME place?

The Moneybird tools must be added in the **identical location** as the weather tool.

### 3. Did you publish after adding them?

Changes don't take effect until you click "Publish" or "Save & Publish".

## How to Verify

### Test 1: Weather Tool Still Works?

Ask the agent: **"What's the weather in London?"**

**Expected**:
```
🟢🟢🟢 === CLIENT TOOL CALLED === 🟢🟢🟢
🟢 Tool name: get_weather
```

**If you see green circles** → Weather tool is correctly configured
**If NO green circles** → Weather tool was removed or workflow not published

### Test 2: Check Tool Registration

In Agent Builder, look for a list/table showing **registered client tools**.

**Should show**:
- ✅ get_weather
- ❓ link_moneybird_payment
- ❓ upload_receipt_attachment

**If Moneybird tools are NOT in the same list** → They're not registered as client tools

## Configuration Options

Based on your Agent Builder UI, you likely have ONE of these:

### Option A: Tools Section in Sidebar

```
Agent Builder
├─ Overview
├─ Instructions
├─ Tools  ← HERE
│  ├─ Client Tools  ← Add here
│  ├─ MCP Tools
│  └─ Functions
├─ Flow
└─ Settings
```

### Option B: Workflow-Level Settings

```
Workflow Settings
├─ General
├─ Client Tools  ← Add here
├─ Integrations
└─ Publishing
```

### Option C: Inline in Flow

```
(In the flow diagram)
→ Client Tool Node
   ├─ Tool Name: get_weather  ← Works
   ├─ Tool Name: link_moneybird_payment  ← Add here
   └─ Tool Name: upload_receipt_attachment  ← Add here
```

## What to Do Now

### Step 1: Verify Weather Tool Location

1. Open Agent Builder
2. Find where `get_weather` is listed/configured
3. Take note of the EXACT location

### Step 2: Add Moneybird Tools in Same Location

1. Go to that SAME location
2. Add `link_moneybird_payment` using `moneybird-link-payment-function.json`
3. Add `upload_receipt_attachment` using `moneybird-upload-attachment-function.json`
4. Ensure they're marked as **Client Tools** (same as weather)

### Step 3: Publish

Click "Publish" or "Save & Publish"

### Step 4: Test

1. Refresh browser (Cmd+Shift+R)
2. Test weather: "What's the weather in London?"
3. Should see 🟢 green circles
4. Test receipt flow
5. Should see 🟢 green circles for Moneybird tools too

## Common Mistakes

### Mistake 1: Agent Nodes ≠ Client Tools

❌ **Wrong**: Creating agent nodes with tool definitions
✅ **Right**: Registering client tools at workflow level, then agent can use them

### Mistake 2: Different Registration Location

❌ **Wrong**: Weather in "Client Tools", Moneybird in "Functions"
✅ **Right**: ALL in "Client Tools" section

### Mistake 3: Not Publishing

❌ **Wrong**: Adding tools but not clicking Publish
✅ **Right**: Always publish after changes

### Mistake 4: Using MCP Instead

❌ **Wrong**: Adding as MCP tools (server-side)
✅ **Right**: Adding as Client Tools (browser-side)

## Debug Steps

### If weather tool shows green circles but Moneybird doesn't:

1. Compare configuration of both tools
2. Ensure Moneybird tools are in SAME section as weather
3. Check they're marked as "Client" execution location
4. Verify workflow is published

### If NO tools show green circles (not even weather):

1. Workflow not published, or
2. Cache issue - hard refresh browser (Cmd+Shift+R), or
3. Configuration was changed/removed

## What Success Looks Like

When configured correctly, you'll see:

**Browser Console**:
```
🔵 [ChatKitPanel] Setting up useChatKit with onClientTool handler
🟢🟢🟢 === CLIENT TOOL CALLED === 🟢🟢🟢
🟢 Tool name: link_moneybird_payment
🟢 Tool params: { receipt_id: "...", ... }
[Moneybird] Linking payment via API route
```

**Server Logs**:
```
[moneybird-payment] Linking payment to receipt: 468...
[moneybird-payment] API URL: https://moneybird.com/api/...
[moneybird-payment] Response status: 201
[moneybird-payment] Success! Payment ID: 789...
```

**Result**: Payment linked, no CORS errors, AI responds with success message

## Next Action

Please share:
1. **Screenshot** of Agent Builder showing where `get_weather` is configured
2. **Confirmation** that Moneybird tools are in the EXACT same location
3. **Result** of testing "What's the weather in London?" (green circles or not?)

This will help me pinpoint the exact issue!
