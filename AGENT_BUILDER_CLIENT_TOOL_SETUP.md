# Agent Builder Client-Side Tool Configuration - Diagnostic Guide

## Current Issue

✅ Client-side handler is configured (`onClientTool` in ChatKitPanel.tsx)
❌ Handler is never being called (no green logs in console)
**Diagnosis**: Agent Builder is not configured to send tool calls to the client

## What We Know

1. You see 🔵 blue logs → Client code is running correctly
2. You DON'T see 🟢 green logs → `onClientTool` is never invoked
3. Agent says "Thinking... Fetching weather data... I need to use the functions.get_weather tool"
4. Agent mentions "functions.get_weather" → OpenAI is treating it as a server-side function

## The Root Cause

Even though you marked the tool as "local" in Agent Builder, the agent is still trying to execute it on OpenAI's servers instead of delegating it to your client code.

## How Client-Side Tools Should Work

According to OpenAI's documentation:

1. **Agent Builder**: Define a tool/function
2. **Tool Configuration**: Must specify that it runs on the CLIENT (not server)
3. **Agent Behavior**: When the agent wants to call this tool:
   - ❌ Server-side: OpenAI tries to execute it → fails silently
   - ✅ Client-side: OpenAI sends it to ChatKit → your `onClientTool` is called

## Possible Agent Builder Configuration Issues

### Issue 1: Missing "Execution Location" Setting

In Agent Builder, when you add a function, there should be a setting like:
- "Where does this function run?"
- "Execution location"
- "Run on: Client / Server"
- Toggle between "Server" and "Client"

**Check**: Is there such a setting? What is it set to?

### Issue 2: Function vs Client Tool

Agent Builder might have TWO different types:
- **"Function"** → Runs on server
- **"Client Tool"** → Runs on client

**Check**: Did you add it under "Functions" or "Client Tools"?

### Issue 3: Workflow Not Published

Changes in Agent Builder must be published to take effect.

**Check**: Did you click "Publish" or "Save & Publish" after adding the tool?

### Issue 4: Wrong JSON Schema

The function definition might need a special field to indicate client execution.

**Current definition** (weather-function.json):
\`\`\`json
{
  "name": "get_weather",
  "description": "...",
  "parameters": { ... }
}
\`\`\`

**Try adding** (if there's a field for it):
\`\`\`json
{
  "name": "get_weather",
  "description": "...",
  "parameters": { ... },
  "execution_location": "client"  // or "local"
}
\`\`\`

## Debugging Steps

### Step 1: Check Agent Builder UI

1. Go to Agent Builder: https://platform.openai.com/agent-builder
2. Open your workflow
3. Find where you added `get_weather`
4. Take a screenshot showing:
   - The function definition
   - ALL available settings/toggles
   - Any dropdowns or options about execution/location

### Step 2: Check Function Category

Look at the sidebar or sections in Agent Builder:
- Is there a section called "Client Tools" separate from "Functions"?
- Which section is `get_weather` under?

### Step 3: Re-add the Function

Try deleting and re-adding the function:
1. Delete `get_weather` from Agent Builder
2. Look for an "Add Client Tool" button (NOT "Add Function")
3. Add it again, carefully looking for any client/server option
4. Publish the workflow
5. Test again

### Step 4: Check Other Example Functions

In Agent Builder, check if there are any example/default functions:
- How are they configured?
- Do they have any special settings you don't see on yours?
- Are there different types of functions available?

## What to Share

To help diagnose, please provide:

1. **Screenshot** of the function configuration in Agent Builder
2. **List** of all settings/options you see when editing the function
3. **Confirmation** that you clicked "Publish" after making changes
4. **Check** if Agent Builder has a separate "Client Tools" section

## Alternative: Check Agent Builder Documentation

Since I can't access the OpenAI documentation directly, try:

1. Go to: https://platform.openai.com/docs
2. Search for: "client tools" or "client-side functions"
3. Look for: Any field names like "execution_location" or toggles
4. Check if there's a specific API field needed in the JSON

## Temporary Workaround

If you can't figure out the Agent Builder configuration, we could:

1. Switch to using the **Agents SDK directly** (more control)
2. Create a **server-side API route** instead (less secure but works)
3. Use **MCP (Model Context Protocol)** if supported

But ideally, we should figure out the correct Agent Builder configuration first.

## Expected Behavior When Fixed

Once configured correctly, you should see:

\`\`\`
🔵 [ChatKitPanel] Setting up useChatKit with onClientTool handler
🟢 === CLIENT TOOL CALLED === 🟢
🟢 Tool name: get_weather
🟢 Tool params: { city: "London" }
[Weather] Function called with params: { city: "London" }
[Weather] Fetching weather for coordinates: { lat: 51.5074, lon: -0.1278 }
[Weather] Returning result: { success: true, temperature: 12, ... }
\`\`\`

And the AI will respond with the weather information.
