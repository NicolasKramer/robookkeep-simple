"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ChatKit, useChatKit } from "@openai/chatkit-react";
import {
  STARTER_PROMPTS,
  PLACEHOLDER_INPUT,
  GREETING,
  CREATE_SESSION_ENDPOINT,
  WORKFLOW_ID,
  getThemeConfig,
} from "@/lib/config";
import { ErrorOverlay } from "./ErrorOverlay";
import type { ColorScheme } from "@/hooks/useColorScheme";
import {
  handleMoneybirdPaymentTool,
  type LinkPaymentParams,
  handleUploadAttachmentTool,
  type UploadAttachmentParams,
} from "@/lib/moneybird";
import {
  handleWeatherTool,
  type GetWeatherParams,
} from "@/lib/weather";
import {
  handleAutoAttachTool,
  type AutoAttachParams,
} from "@/lib/autoAttach";

export type FactAction = {
  type: "save";
  factId: string;
  factText: string;
};

type ChatKitPanelProps = {
  theme: ColorScheme;
  onWidgetAction: (action: FactAction) => Promise<void>;
  onResponseEnd: () => void;
  onThemeRequest: (scheme: ColorScheme) => void;
};

type ErrorState = {
  script: string | null;
  session: string | null;
  integration: string | null;
  retryable: boolean;
};

const isBrowser = typeof window !== "undefined";
const isDev = process.env.NODE_ENV !== "production";

const createInitialErrors = (): ErrorState => ({
  script: null,
  session: null,
  integration: null,
  retryable: false,
});

export function ChatKitPanel({
  theme,
  onWidgetAction,
  onResponseEnd,
  onThemeRequest,
}: ChatKitPanelProps) {
  const processedFacts = useRef(new Set<string>());
  const [errors, setErrors] = useState<ErrorState>(() => createInitialErrors());
  const [isInitializingSession, setIsInitializingSession] = useState(true);
  const isMountedRef = useRef(true);
  const [scriptStatus, setScriptStatus] = useState<
    "pending" | "ready" | "error"
  >(() =>
    isBrowser && window.customElements?.get("openai-chatkit")
      ? "ready"
      : "pending"
  );
  const [widgetInstanceKey, setWidgetInstanceKey] = useState(0);

  const setErrorState = useCallback((updates: Partial<ErrorState>) => {
    setErrors((current) => {
      // Prevent unnecessary updates that could cause loops
      const hasChanges = Object.entries(updates).some(
        ([key, value]) => current[key as keyof ErrorState] !== value
      );
      if (!hasChanges) {
        return current;
      }
      return { ...current, ...updates };
    });
  }, []);

  useEffect(() => {
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    if (!isBrowser) {
      return;
    }

    let timeoutId: number | undefined;

    const handleLoaded = () => {
      if (!isMountedRef.current) {
        return;
      }
      setScriptStatus("ready");
      setErrorState({ script: null });
    };

    const handleError = (event: Event) => {
      console.error("Failed to load chatkit.js for some reason", event);
      if (!isMountedRef.current) {
        return;
      }
      setScriptStatus("error");
      const detail = (event as CustomEvent<unknown>)?.detail ?? "unknown error";
      setErrorState({ script: `Error: ${detail}`, retryable: false });
      setIsInitializingSession(false);
    };

    window.addEventListener("chatkit-script-loaded", handleLoaded);
    window.addEventListener(
      "chatkit-script-error",
      handleError as EventListener
    );

    if (window.customElements?.get("openai-chatkit")) {
      handleLoaded();
    } else if (scriptStatus === "pending") {
      timeoutId = window.setTimeout(() => {
        if (!window.customElements?.get("openai-chatkit")) {
          handleError(
            new CustomEvent("chatkit-script-error", {
              detail:
                "ChatKit web component is unavailable. Verify that the script URL is reachable.",
            })
          );
        }
      }, 5000);
    }

    return () => {
      window.removeEventListener("chatkit-script-loaded", handleLoaded);
      window.removeEventListener(
        "chatkit-script-error",
        handleError as EventListener
      );
      if (timeoutId) {
        window.clearTimeout(timeoutId);
      }
    };
  }, [scriptStatus, setErrorState]);

  const isWorkflowConfigured = Boolean(
    WORKFLOW_ID && !WORKFLOW_ID.startsWith("wf_replace")
  );

  useEffect(() => {
    if (!isWorkflowConfigured && isMountedRef.current) {
      setErrorState({
        session: "Set NEXT_PUBLIC_CHATKIT_WORKFLOW_ID in your .env.local file.",
        retryable: false,
      });
      setIsInitializingSession(false);
    }
  }, [isWorkflowConfigured, setErrorState]);

  const handleResetChat = useCallback(() => {
    processedFacts.current.clear();
    if (isBrowser) {
      setScriptStatus(
        window.customElements?.get("openai-chatkit") ? "ready" : "pending"
      );
    }
    setIsInitializingSession(true);
    setErrors(createInitialErrors());
    setWidgetInstanceKey((prev) => prev + 1);
  }, []);

  const getClientSecret = useCallback(
    async (currentSecret: string | null) => {
      if (isDev) {
        console.info("[ChatKitPanel] getClientSecret invoked", {
          currentSecretPresent: Boolean(currentSecret),
          workflowId: WORKFLOW_ID,
          endpoint: CREATE_SESSION_ENDPOINT,
        });
      }

      if (!isWorkflowConfigured) {
        const detail =
          "Set NEXT_PUBLIC_CHATKIT_WORKFLOW_ID in your .env.local file.";
        if (isMountedRef.current) {
          setErrorState({ session: detail, retryable: false });
          setIsInitializingSession(false);
        }
        throw new Error(detail);
      }

      if (isMountedRef.current) {
        if (!currentSecret) {
          setIsInitializingSession(true);
        }
        setErrorState({ session: null, integration: null, retryable: false });
      }

      try {
        const response = await fetch(CREATE_SESSION_ENDPOINT, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            workflow: { id: WORKFLOW_ID },
            chatkit_configuration: {
              // enable attachments
              file_upload: {
                enabled: true,
              },
            },
          }),
        });

        const raw = await response.text();

        if (isDev) {
          console.info("[ChatKitPanel] createSession response", {
            status: response.status,
            ok: response.ok,
            bodyPreview: raw.slice(0, 1600),
          });
        }

        let data: Record<string, unknown> = {};
        if (raw) {
          try {
            data = JSON.parse(raw) as Record<string, unknown>;
          } catch (parseError) {
            console.error(
              "Failed to parse create-session response",
              parseError
            );
            throw new Error(
              `Invalid response from server (status ${response.status}): ${raw.slice(0, 200)}`
            );
          }
        }

        if (!response.ok) {
          const detail = extractErrorDetail(data, response.statusText);
          console.error("Create session request failed", {
            status: response.status,
            statusText: response.statusText,
            body: data,
            detail,
          });

          // Provide more specific error messages based on status code
          let userFriendlyMessage = detail;
          if (response.status === 401) {
            userFriendlyMessage = `Authentication failed: ${detail}. Check your OPENAI_API_KEY in .env.local`;
          } else if (response.status === 404) {
            userFriendlyMessage = `Workflow not found: ${detail}. Check your NEXT_PUBLIC_CHATKIT_WORKFLOW_ID in .env.local`;
          } else if (response.status === 403) {
            userFriendlyMessage = `Permission denied: ${detail}. Ensure your API key has access to this workflow`;
          } else if (response.status === 429) {
            userFriendlyMessage = `Rate limit exceeded: ${detail}. Please wait before trying again`;
          } else if (response.status >= 500) {
            userFriendlyMessage = `Server error (${response.status}): ${detail}. OpenAI services may be experiencing issues`;
          }

          throw new Error(userFriendlyMessage);
        }

        const clientSecret = data?.client_secret as string | undefined;
        if (!clientSecret) {
          console.error("Missing client_secret in response:", data);
          throw new Error("Missing client secret in response. The session was not created properly.");
        }

        if (isMountedRef.current) {
          setErrorState({ session: null, integration: null });
        }

        return clientSecret;
      } catch (error) {
        console.error("Failed to create ChatKit session", error);

        // Enhanced error handling with specific messages
        let detail = "Unable to start ChatKit session.";

        if (error instanceof TypeError && error.message.includes("fetch")) {
          detail = `Network error: Unable to connect to ${CREATE_SESSION_ENDPOINT}. Check your internet connection.`;
        } else if (error instanceof Error) {
          detail = error.message;
        }

        console.error("Final error detail:", detail);

        if (isMountedRef.current) {
          setErrorState({ session: detail, retryable: true });
        }
        throw error instanceof Error ? error : new Error(detail);
      } finally {
        if (isMountedRef.current && !currentSecret) {
          setIsInitializingSession(false);
        }
      }
    },
    [isWorkflowConfigured, setErrorState]
  );

  console.log("🔵 [ChatKitPanel] Setting up useChatKit with onClientTool handler");

  const handleClientTool = useCallback(async (invocation: {
      name: string;
      params: Record<string, unknown>;
    }) => {
      console.log("🟢🟢🟢 === CLIENT TOOL CALLED === 🟢🟢🟢");
      console.log("🟢 Tool name:", invocation.name);
      console.log("🟢 Tool params:", JSON.stringify(invocation.params, null, 2));
      console.log("🟢 All available handlers:", [
        "switch_theme",
        "record_fact",
        "link_moneybird_payment",
        "upload_receipt_attachment",
        "auto_attach_receipt_files",
        "attach_latest_file_to_receipt",
        "get_weather"
      ]);

      // Log the exact match attempt
      console.log("🟢 Checking if name matches 'upload_receipt_attachment':", invocation.name === "upload_receipt_attachment");
      console.log("🟢 Checking if name matches 'link_moneybird_payment':", invocation.name === "link_moneybird_payment");

      try {
        if (invocation.name === "switch_theme") {
          const requested = invocation.params.theme;
          if (requested === "light" || requested === "dark") {
            if (isDev) {
              console.debug("[ChatKitPanel] switch_theme", requested);
            }
            onThemeRequest(requested);
            return { success: true };
          }
          return { success: false };
        }

        if (invocation.name === "record_fact") {
          const id = String(invocation.params.fact_id ?? "");
          const text = String(invocation.params.fact_text ?? "");
          if (!id || processedFacts.current.has(id)) {
            return { success: true };
          }
          processedFacts.current.add(id);
          void onWidgetAction({
            type: "save",
            factId: id,
            factText: text.replace(/\s+/g, " ").trim(),
          });
          return { success: true };
        }

        if (invocation.name === "link_moneybird_payment") {
          console.log("[ChatKitPanel] ✓ Matched link_moneybird_payment handler");
          if (isDev) {
            console.info(
              "[ChatKitPanel] link_moneybird_payment invoked",
              invocation.params
            );
          }
          try {
            const result = await handleMoneybirdPaymentTool(
              invocation.params as unknown as LinkPaymentParams
            );
            if (isDev) {
              console.info("[ChatKitPanel] Moneybird payment result", result);
            }
            return result;
          } catch (error) {
            console.error("[ChatKitPanel] Payment tool error:", error);
            return {
              success: false,
              error: error instanceof Error ? error.message : "Unknown error",
            };
          }
        }

        if (invocation.name === "upload_receipt_attachment") {
          console.log("[ChatKitPanel] ✓ Matched upload_receipt_attachment handler");
          if (isDev) {
            console.info(
              "[ChatKitPanel] upload_receipt_attachment invoked",
              {
                receipt_id: invocation.params.receipt_id,
                file_name: invocation.params.file_name,
                mime_type: invocation.params.mime_type,
                file_size: (invocation.params.file_content as string)?.length,
              }
            );
          }
          try {
            const result = await handleUploadAttachmentTool(
              invocation.params as unknown as UploadAttachmentParams
            );
            if (isDev) {
              console.info("[ChatKitPanel] Upload attachment result", result);
            }
            return result;
          } catch (error) {
            console.error("[ChatKitPanel] Upload attachment error:", error);
            return {
              success: false,
              error: error instanceof Error ? error.message : "Unknown error",
            };
          }
        }

        if (invocation.name === "auto_attach_receipt_files" || invocation.name === "attach_latest_file_to_receipt") {
          console.log("[ChatKitPanel] ✓ Matched auto-attach handler:", invocation.name);
          if (isDev) {
            console.info(
              "[ChatKitPanel] auto-attach invoked",
              invocation.params
            );
          }
          try {
            const result = await handleAutoAttachTool(
              invocation.params as unknown as AutoAttachParams
            );
            if (isDev) {
              console.info("[ChatKitPanel] Auto-attach result", result);
            }
            return result;
          } catch (error) {
            console.error("[ChatKitPanel] Auto-attach error:", error);
            return {
              success: false,
              error: error instanceof Error ? error.message : "Unknown error",
            };
          }
        }

        if (invocation.name === "get_weather") {
          console.log("[ChatKitPanel] ✓ Matched get_weather handler");
          if (isDev) {
            console.info(
              "[ChatKitPanel] get_weather invoked",
              invocation.params
            );
          }
          try {
            const result = await handleWeatherTool(
              invocation.params as unknown as GetWeatherParams
            );
            if (isDev) {
              console.info("[ChatKitPanel] Weather result", result);
            }
            return result;
          } catch (error) {
            console.error("[ChatKitPanel] Weather tool error:", error);
            return {
              success: false,
              error: error instanceof Error ? error.message : "Unknown error",
            };
          }
        }

        console.log("[ChatKitPanel] ✗ No handler found for tool:", invocation.name);
        return { success: false, error: `Unknown tool: ${invocation.name}` };
      } catch (error) {
        console.error("[ChatKitPanel] onClientTool exception:", error);
        return {
          success: false,
          error: error instanceof Error ? error.message : "Unknown error",
        };
      }
    }, [onThemeRequest, onWidgetAction]);

  const handleResponseEnd = useCallback(() => {
    if (!isMountedRef.current) return;
    onResponseEnd();
  }, [onResponseEnd]);

  const handleResponseStart = useCallback(() => {
    if (!isMountedRef.current) return;
    setErrorState({ integration: null, retryable: false });
  }, [setErrorState]);

  const handleThreadChange = useCallback(() => {
    if (!isMountedRef.current) return;
    processedFacts.current.clear();
  }, []);

  const handleError = useCallback(({ error }: { error: unknown }) => {
      // Enhanced error logging for debugging
      console.error("=== CHATKIT ERROR ===");
      console.error("Error object:", error);
      console.error("Error type:", typeof error);

      let errorMessage = "Unknown error occurred";
      let errorDetails: Record<string, unknown> = {};

      if (error && typeof error === "object") {
        console.error("Error keys:", Object.keys(error));

        // Extract all possible error information
        const errorObj = error as Record<string, unknown>;
        errorDetails = { ...errorObj };

        // Try to extract a meaningful message
        if ("message" in errorObj && typeof errorObj.message === "string") {
          errorMessage = errorObj.message;
        } else if ("error" in errorObj) {
          const nestedError = errorObj.error;
          if (typeof nestedError === "string") {
            errorMessage = nestedError;
          } else if (nestedError && typeof nestedError === "object") {
            const nested = nestedError as Record<string, unknown>;
            if ("message" in nested && typeof nested.message === "string") {
              errorMessage = nested.message;
            }
          }
        } else if ("type" in errorObj && typeof errorObj.type === "string") {
          errorMessage = `Error type: ${errorObj.type}`;
        }

        // Log structured error details
        console.error("Structured error details:", JSON.stringify(errorDetails, null, 2));
      } else if (typeof error === "string") {
        errorMessage = error;
      }

      // Log the extracted message
      console.error("Extracted error message:", errorMessage);

      // Check for common error scenarios
      if (errorMessage.includes("network") || errorMessage.includes("fetch")) {
        console.error("🔴 Network error detected - check your internet connection and API endpoint");
      } else if (errorMessage.includes("401") || errorMessage.includes("unauthorized")) {
        console.error("🔴 Authentication error - check your OPENAI_API_KEY");
      } else if (errorMessage.includes("404")) {
        console.error("🔴 Not found error - check your WORKFLOW_ID");
      } else if (errorMessage.includes("rate limit")) {
        console.error("🔴 Rate limit exceeded - wait before retrying");
      } else if (errorMessage.includes("timeout")) {
        console.error("🔴 Request timeout - the server took too long to respond");
      }

      console.error("===================");

      // Set integration error to display to user
      if (isMountedRef.current) {
        setErrorState({
          integration: `ChatKit error: ${errorMessage}`,
          retryable: true,
        });
      }
    }, [setErrorState]);

  const chatkit = useChatKit({
    api: { getClientSecret },
    theme: {
      colorScheme: theme,
      ...getThemeConfig(theme),
    },
    startScreen: {
      greeting: GREETING,
      prompts: STARTER_PROMPTS,
    },
    composer: {
      placeholder: PLACEHOLDER_INPUT,
      attachments: {
        enabled: true,
      },
    },
    threadItemActions: {
      feedback: false,
    },
    onClientTool: handleClientTool,
    onResponseEnd: handleResponseEnd,
    onResponseStart: handleResponseStart,
    onThreadChange: handleThreadChange,
    onError: handleError,
  });

  const activeError = errors.session ?? errors.integration;
  const blockingError = errors.script ?? activeError;

  if (isDev) {
    console.debug("[ChatKitPanel] render state", {
      isInitializingSession,
      hasControl: Boolean(chatkit.control),
      scriptStatus,
      hasError: Boolean(blockingError),
      workflowId: WORKFLOW_ID,
    });
  }

  return (
    <div className="relative pb-8 flex h-[90vh] w-full rounded-2xl flex-col overflow-hidden bg-white shadow-sm transition-colors dark:bg-slate-900">
      <ChatKit
        key={widgetInstanceKey}
        control={chatkit.control}
        className={
          blockingError || isInitializingSession
            ? "pointer-events-none opacity-0"
            : "block h-full w-full"
        }
      />
      <ErrorOverlay
        error={blockingError}
        fallbackMessage={
          blockingError || !isInitializingSession
            ? null
            : "Loading assistant session..."
        }
        onRetry={blockingError && errors.retryable ? handleResetChat : null}
        retryLabel="Restart chat"
      />
    </div>
  );
}

function extractErrorDetail(
  payload: Record<string, unknown> | undefined,
  fallback: string
): string {
  if (!payload) {
    return fallback;
  }

  const error = payload.error;
  if (typeof error === "string") {
    return error;
  }

  if (
    error &&
    typeof error === "object" &&
    "message" in error &&
    typeof (error as { message?: unknown }).message === "string"
  ) {
    return (error as { message: string }).message;
  }

  const details = payload.details;
  if (typeof details === "string") {
    return details;
  }

  if (details && typeof details === "object" && "error" in details) {
    const nestedError = (details as { error?: unknown }).error;
    if (typeof nestedError === "string") {
      return nestedError;
    }
    if (
      nestedError &&
      typeof nestedError === "object" &&
      "message" in nestedError &&
      typeof (nestedError as { message?: unknown }).message === "string"
    ) {
      return (nestedError as { message: string }).message;
    }
  }

  if (typeof payload.message === "string") {
    return payload.message;
  }

  return fallback;
}
