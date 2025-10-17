# MCP Tools vs Client Tools - Configuration Issue

## Current Problem

The agent is calling **MCP tools** (server-side) instead of **client tools** (browser-side).

### Evidence from Agent Thinking

```
"I have access to the 'functions.upload_receipt_attachment' tool"
```

This shows the agent sees it as `functions.*` which means it's configured as an MCP/server-side tool, not a client tool.

## What's Happening

1. Agent Builder has **MCP tools** configured for Moneybird
2. These show up as `functions.link_moneybird_payment` and `functions.upload_receipt_attachment`
3. Agent tries to call them on OpenAI's servers (they can't execute there)
4. No 🟢 green circles because `onClientTool` is never called
5. Silent failure or generic error

## The Solution

You have **TWO options**:

### Option A: Use Only Client Tools (Recommended)

This is simpler and what we've been building towards.

**In Agent Builder:**

1. **Delete** any MCP tools related to Moneybird
   - Remove `post_contacts.contact`
   - Remove any Moneybird MCP server configurations

2. **Add Client Tools** (not Functions, not MCP):
   - Name: `link_moneybird_payment`
   - Copy JSON from: `moneybird-link-payment-function.json`
   - Mark as: **Client Tool** (execution location: client/local)

   - Name: `upload_receipt_attachment`
   - Copy JSON from: `moneybird-upload-attachment-function.json`
   - Mark as: **Client Tool** (execution location: client/local)

3. **Publish** the workflow

**Expected Result:**
- Agent calls `link_moneybird_payment` (not `functions.link_moneybird_payment`)
- ChatKit sends it to your browser
- `onClientTool` is called → 🟢 green circles appear
- Your code executes and calls Moneybird API

---

### Option B: Update Client Code to Handle MCP Tool Names

If you want to keep the MCP tools but have them execute client-side, update the client code to match the MCP naming.

**Update `ChatKitPanel.tsx`:**

```typescript
// Add these handlers BEFORE the existing ones:

if (invocation.name === "functions.link_moneybird_payment") {
  console.log("[ChatKitPanel] ✓ Matched MCP-style link_moneybird_payment");
  // Same handler as regular link_moneybird_payment
  const result = await handleMoneybirdPaymentTool(
    invocation.params as unknown as LinkPaymentParams
  );
  return result;
}

if (invocation.name === "functions.upload_receipt_attachment") {
  console.log("[ChatKitPanel] ✓ Matched MCP-style upload_receipt_attachment");
  // Same handler as regular upload_receipt_attachment
  const result = await handleUploadAttachmentTool(
    invocation.params as unknown as UploadAttachmentParams
  );
  return result;
}
```

**But this is NOT ideal** because:
- MCP tools should run server-side, not client-side
- Mixing MCP and client tools is confusing
- The MCP configuration might conflict

---

## Recommended Action

**Go with Option A**: Remove MCP tools, use only client tools.

### Step-by-Step

1. **Open Agent Builder**
   - Find your workflow

2. **Remove MCP Tools**
   - Look for any MCP server connections
   - Remove Moneybird-related MCP tools
   - Remove `post_contacts.contact` if it's there

3. **Add Client Tools**
   - Click "Add Client Tool" (NOT "Add Function" or "Add MCP Tool")
   - Name: `link_moneybird_payment`
   - Paste contents of `moneybird-link-payment-function.json`
   - Verify it's marked as client/local execution
   - Save

4. **Add Second Client Tool**
   - Click "Add Client Tool" again
   - Name: `upload_receipt_attachment`
   - Paste contents of `moneybird-upload-attachment-function.json`
   - Verify it's marked as client/local execution
   - Save

5. **Publish Workflow**
   - Click "Publish" or "Save & Publish"
   - Wait for confirmation

6. **Test**
   - Refresh your browser (hard refresh: Cmd+Shift+R)
   - Open console (F12)
   - Try your receipt again
   - Look for 🟢 green circles

---

## How to Verify It's Working

### Before Fix (Current State)
```
Agent thinking: "I have access to functions.upload_receipt_attachment"
Browser console: 🔵 blue circles only, no green
Result: Generic error, functions not called
```

### After Fix (Expected)
```
Agent thinking: "I'll use upload_receipt_attachment"
Browser console:
  🔵 [ChatKitPanel] Setting up useChatKit with onClientTool handler
  🟢 === CLIENT TOOL CALLED === 🟢
  🟢 Tool name: link_moneybird_payment
  [Moneybird] Linking payment...
Result: Payment linked successfully
```

---

## Why This Happened

MCP (Model Context Protocol) tools are **server-side** tools that run on a server you control. They're meant for:
- Database access
- Internal APIs
- Server-side operations

**Client tools** are **browser-side** and meant for:
- Browser APIs (localStorage, etc.)
- APIs that need to be called from the browser
- User-specific operations

Your Moneybird integration should be **client tools** because:
- The API token is in the browser (NEXT_PUBLIC_*)
- You want to call Moneybird from the user's browser
- No server-side execution needed

---

## Next Steps

1. Remove MCP tools from Agent Builder
2. Add client tools as described above
3. Publish
4. Test and look for 🟢 green circles
5. If you see green circles → SUCCESS! Your functions are working
