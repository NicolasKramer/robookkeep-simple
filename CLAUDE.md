# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

This is a Next.js starter application for OpenAI's ChatKit web component. It provides a minimal UI for integrating AI-powered chat workflows built with OpenAI's Agent Builder platform.

## Required Environment Setup

Before running commands, ensure `.env.local` is configured with:

- `OPENAI_API_KEY` - API key from the same org/project as your Agent Builder workflow
- `NEXT_PUBLIC_CHATKIT_WORKFLOW_ID` - Workflow ID from Agent Builder (starts with `wf_`)
- `CHATKIT_API_BASE` (optional) - Custom ChatKit API endpoint

**Important**: If `OPENAI_API_KEY` exists in your terminal session, unset it first (`unset OPENAI_API_KEY` on Unix, `set OPENAI_API_KEY=` on Windows) as it takes precedence over `.env.local`.

## Common Commands

### Development
```bash
npm install              # Install dependencies
npm run dev              # Start development server on http://localhost:3000
npm run build            # Production build
npm start                # Run production server
npm run lint             # Run ESLint
```

## Architecture

### Session Flow
1. **Client requests session** → ChatKitPanel component calls `getClientSecret()`
2. **API creates session** → `/api/create-session` endpoint calls OpenAI ChatKit API
3. **User ID management** → Session cookies persist user identity across sessions (30-day expiry)
4. **ChatKit renders** → `<openai-chatkit>` web component handles all chat UI and interactions

### Key Components

**`components/ChatKitPanel.tsx`** - Main ChatKit integration component
- Manages ChatKit web component lifecycle and error states
- Handles client-side tools via `onClientTool` callback (e.g., `switch_theme`, `record_fact`)
- Processes chat events (`onResponseEnd`, `onResponseStart`, `onThreadChange`, `onError`)
- Controls session initialization and retry logic

**`app/api/create-session/route.ts`** - Edge API route for session creation
- Creates ChatKit sessions via OpenAI API (`POST /v1/chatkit/sessions`)
- Manages user ID cookies for session persistence
- Handles file upload configuration
- Returns `client_secret` for ChatKit authentication

**`lib/config.ts`** - Central configuration
- Workflow ID, API endpoints
- Starter prompts, greeting text, placeholder text
- Theme configuration (grayscale, accent colors, radius)
- Customize here to modify chat UI behavior

**`hooks/useColorScheme.ts`** - Theme management
- Syncs with system color scheme preferences
- Persists user preference in localStorage
- Applies theme to document root element

**`app/App.tsx`** - Root application component
- Integrates ChatKitPanel with theme management
- Event handlers for widget actions and response lifecycle

### Client-Side Tools

The application supports custom client-side tool invocations defined in `ChatKitPanel.tsx:284-316`:

- **`switch_theme`** - Changes color scheme between light/dark
- **`record_fact`** - Processes and deduplicates fact data from the AI assistant

Add new tools by extending the `onClientTool` callback handler.

### Error Handling

Three error categories tracked in `ChatKitPanel`:
- **Script errors** - ChatKit web component loading failures
- **Session errors** - API/authentication issues during session creation
- **Integration errors** - Runtime errors during chat interactions

Errors display via `ErrorOverlay` component with optional retry capability.

### Styling

- TailwindCSS with dark mode support via `dark:` classes
- ChatKit theme configured through `getThemeConfig()` in `lib/config.ts`
- Visit https://chatkit.studio/playground to explore theme options

## Important Notes

- The API route uses Edge Runtime (`export const runtime = "edge"`)
- ChatKit web component must load before session initialization
- Session cookies are HttpOnly, SameSite=Lax, Secure in production
- File uploads are enabled by default in the session configuration
- Workflow must be published in Agent Builder before use
- Domain must be allowlisted in OpenAI dashboard before deployment
