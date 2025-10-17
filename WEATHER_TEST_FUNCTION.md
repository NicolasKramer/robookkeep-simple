# Weather Test Function - Setup Guide

This is a simple test function to verify that client-side tools are working properly in your ChatKit setup.

## What Was Created

### 1. Weather Function (`lib/weather.ts`)
- Simple function that calls the Open-Meteo API (free, no API key needed)
- Supports major cities: London, New York, Tokyo, Paris, Sydney, Amsterdam, Berlin, Toronto
- Returns temperature and weather description

### 2. ChatKitPanel Integration (`components/ChatKitPanel.tsx`)
- Added `get_weather` handler in `onClientTool` callback
- Includes detailed logging for debugging

### 3. Function Definition (`weather-function.json`)
- Ready to copy into Agent Builder
- Defines the function schema for OpenAI

## Setup Instructions

### Step 1: Add Function to Agent Builder

1. Go to your Agent Builder workflow: https://platform.openai.com/agent-builder
2. Click on your workflow (ID: `wf_68f122bc0fc48190a90b65542b1ba3bd0792d89c7b042d35`)
3. Add a new **Client-side tool** (NOT a server-side function)
4. Copy the contents of `weather-function.json` into the function definition
5. **Publish** the workflow

### Step 2: Test the Function

1. Dev server is already running at http://localhost:3000
2. Open the app in your browser
3. Try these test prompts:
   - "What's the weather in London?"
   - "How's the weather in New York?"
   - "Tell me the temperature in Tokyo"
   - "Is it raining in Amsterdam?"

### Step 3: Check the Logs

Open your browser console (F12) and you should see:

```
=== CLIENT TOOL CALLED ===
Tool name: get_weather
Tool params: { city: "London" }
[ChatKitPanel] ✓ Matched get_weather handler
[ChatKitPanel] get_weather invoked { city: "London" }
[Weather] Function called with params: { city: "London" }
[Weather] Fetching weather for coordinates: { lat: 51.5074, lon: -0.1278 }
[Weather] API URL: https://api.open-meteo.com/v1/forecast?latitude=51.5074&longitude=-0.1278&current_weather=true
[Weather] API response: { ... }
[Weather] Returning result: { success: true, temperature: 12, weather_description: "Partly cloudy", city: "London" }
[ChatKitPanel] Weather result { success: true, temperature: 12, weather_description: "Partly cloudy", city: "London" }
```

## Expected Behavior

### ✅ If It Works
- You'll see all the console logs above
- The AI will respond with the weather information
- This confirms your client-side tool setup is working!

### ❌ If It Doesn't Work

**Check these things:**

1. **No console logs at all**
   - Function not added to Agent Builder, or workflow not published
   - Agent Builder is using server-side function instead of client-side tool

2. **"No handler found for tool: get_weather"**
   - The function exists in Agent Builder but wasn't properly defined as client-side
   - Check that it's marked as a "Client-side tool" in Agent Builder

3. **Console logs but AI doesn't respond correctly**
   - Check the browser console for errors
   - Look for the `[Weather]` logs to see if the API call succeeded

4. **"There was an error while generating the assistant's response"**
   - Check browser console for the detailed error (we just added better error logging)
   - Look for any network errors or CORS issues

## Why This Test Function?

This is a **simple, controlled test** because:
- ✅ No API keys required (Open-Meteo is free)
- ✅ No authentication needed
- ✅ No complex parameters
- ✅ Immediate response (no async complications)
- ✅ Easy to verify (just check the temperature)

If this works, it confirms:
1. ✅ ChatKit can call client-side tools
2. ✅ Your onClientTool handler is working
3. ✅ Function matching is correct
4. ✅ The workflow is properly configured

If this **doesn't work**, then the issue is with your basic setup, not the Moneybird-specific code.

## Next Steps

### If Weather Function Works ✅
Then the issue with Moneybird is likely:
- Missing environment variable
- Moneybird API authentication issue
- Incorrect Moneybird function parameters
- Function not properly defined in Agent Builder

### If Weather Function Fails ❌
Then there's a fundamental issue with:
- Agent Builder function configuration
- Client-side vs server-side function type
- Workflow not published
- ChatKit integration setup

## Troubleshooting

### Cities Not Working?
The function supports these cities (case-insensitive):
- London, New York, Tokyo, Paris, Sydney, Amsterdam, Berlin, Toronto

For other cities, you need to provide latitude/longitude.

### API Error?
Open-Meteo API is free and doesn't require authentication. If it fails:
- Check your internet connection
- Try visiting https://api.open-meteo.com/v1/forecast?latitude=51.5074&longitude=-0.1278&current_weather=true in your browser
- Check for any firewall/proxy issues
