# Agent Builder - Correct Client Tool Setup

## Problem Identified ✅

**Agent nodes with tool definitions ≠ Client tools**

You created agent nodes that have tool definitions, but these are NOT client tools. They're just regular agent nodes that try to call tools (which fail because the tools aren't actually available).

## Evidence

- Weather tool worked when configured as standalone client tool → 🟢 green circles
- Same weather tool in agent node → NO green circles, error
- **Conclusion**: The way you add client tools is DIFFERENT from agent nodes

## Correct Setup (Two-Part Configuration)

### Part 1: Register Client Tools at Workflow Level

Client tools must be registered **at the workflow level**, not inside agent nodes.

**Where to find this in Agent Builder:**

Look for one of these sections (naming varies):
- "Client Tools" section in the sidebar
- "Tools" → "Client Tools" tab
- Workflow settings → "Client-side tools"
- A separate panel for registering client tools

**This is SEPARATE from:**
- Agent nodes (the flow diagram)
- MCP tools
- Function definitions inside agents

### Part 2: Agent Nodes Reference the Client Tools

Once client tools are registered, agent nodes can **call** them, but the tools must be registered first.

## Step-by-Step Instructions

### Step 1: Find Client Tools Configuration

1. Open your Agent Builder workflow
2. Look for a **workflow-level** settings area (not inside agent nodes)
3. Find where you added `get_weather` that **DID work** with green circles
4. That's where ALL client tools need to be registered

### Step 2: Register Each Client Tool

**Add these client tools at the workflow level:**

#### Tool 1: get_weather
```json
{
  "name": "get_weather",
  "description": "Get the current weather for a city...",
  "parameters": { ... }
}
```
(You already have this one - keep it)

#### Tool 2: upload_receipt_attachment
```json
(Contents of moneybird-upload-attachment-function.json)
```

#### Tool 3: link_moneybird_payment
```json
(Contents of moneybird-link-payment-function.json)
```

**Important**: These should be in the SAME place where you added `get_weather`.

### Step 3: Configure Agent Nodes

Now your agent nodes can reference these tools. The nodes should:

1. **Know about the tool** - Include it in the agent's available tools
2. **Call it when needed** - The agent logic decides when to call it
3. **NOT define the tool** - The tool is already defined at workflow level

### Step 4: Verify Configuration

**Test checklist:**

1. ✅ `get_weather` registered at workflow level (you have this)
2. ✅ `upload_receipt_attachment` registered at workflow level (add this)
3. ✅ `link_moneybird_payment` registered at workflow level (add this)
4. ✅ Workflow published
5. ✅ Test → should see 🟢 green circles for ALL three

## Visual Guide

### ❌ What You Currently Have (Not Working)

```
Workflow
├─ Agent Node 1: Create receipt (MCP)
├─ Agent Node 2: Weather [has tool definition inside]  ❌ No green circles
├─ Agent Node 3: Upload [has tool definition inside]   ❌ No green circles
└─ Agent Node 4: Link payment [has tool definition]    ❌ No green circles
```

**Problem**: Tool definitions inside nodes don't make them client tools.

### ✅ What You Need (Will Work)

```
Workflow Settings/Client Tools:
├─ get_weather (registered)                             ✅ Green circles
├─ upload_receipt_attachment (registered)               ✅ Green circles
└─ link_moneybird_payment (registered)                  ✅ Green circles

Workflow Flow:
├─ Agent Node 1: Create receipt (MCP)
├─ Agent Node 2: Call get_weather client tool
├─ Agent Node 3: Call upload_receipt_attachment client tool
└─ Agent Node 4: Call link_moneybird_payment client tool
```

**Result**: All client tools registered → all show green circles when called.

## How to Find the Right Place

### Method 1: Retrace Your Steps

Remember when you added `get_weather` and it **DID work** with green circles?

1. Go back to Agent Builder
2. Find where you added `get_weather`
3. Add the Moneybird tools in the EXACT SAME PLACE
4. Use the EXACT SAME process

### Method 2: Look for These UI Elements

In Agent Builder interface, look for:
- A section labeled "Client Tools" or "Client-side tools"
- A button like "Add Client Tool" or "Register Client Tool"
- A list/table showing registered client tools
- Settings at the **workflow level**, not inside individual nodes

### Method 3: Check Documentation

If you can't find it:
1. Click "Help" or "?" in Agent Builder
2. Search for "client tools" or "client-side tools"
3. Look for instructions on "registering" or "adding" client tools

## Common Mistakes

### Mistake 1: Confusing Agent Nodes with Client Tools
- ❌ Adding tool definition inside an agent node
- ✅ Registering tool at workflow level, then referencing in agent

### Mistake 2: Using MCP Instead of Client Tools
- ❌ Adding as MCP tool (server-side)
- ✅ Adding as client tool (browser-side)

### Mistake 3: Not Publishing
- ❌ Adding tools but not clicking "Publish"
- ✅ Always publish after making changes

## Verification Test

After you properly register the tools, test with a simple prompt:

**Prompt**: "What's the weather in London?"

**Expected console output:**
```
🔵 [ChatKitPanel] Setting up useChatKit with onClientTool handler
🟢🟢🟢 === CLIENT TOOL CALLED === 🟢🟢🟢
🟢 Tool name: get_weather
🟢 Tool params: {"city": "London"}
[Weather] Function called with params: {city: "London"}
[Weather] Fetching weather...
[Weather] Returning result: {success: true, temperature: 12, ...}
```

**If you see this** → Client tools are properly configured!
**Then do the same for Moneybird tools.**

## Next Steps

1. **Find** where you added `get_weather` that worked
2. **Add** `upload_receipt_attachment` and `link_moneybird_payment` in the SAME place
3. **Publish** the workflow
4. **Test** with a receipt
5. **Look for** 🟢🟢🟢 green circles for all three tools

If you still can't find the right place, take a screenshot of your Agent Builder interface and share it - I'll help you identify where to add the client tools.
