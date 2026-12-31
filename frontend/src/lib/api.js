export const MAX_MESSAGE_LENGTH = 5000;
export const REQUEST_TIMEOUT_MS = 65000;

export const SAMPLE_MESSAGE =
  "Hi, I need a modern e-commerce website for my clothing store. I need it ASAP, keep it simple.";

const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL || "http://localhost:8000"
).replace(/\/+$/, "");

export function validateMessage(message) {
  if (!message || !message.trim()) {
    return "Please enter a client message. Empty or whitespace-only text is not allowed.";
  }
  if (message.length > MAX_MESSAGE_LENGTH) {
    return `Message is too long (${message.length.toLocaleString()} characters). Please keep it to ${MAX_MESSAGE_LENGTH.toLocaleString()} characters or fewer.`;
  }
  return null;
}

export async function analyzeMessage(message, { signal } = {}) {
  const controller = new AbortController();
  let timedOut = false;

  const forwardAbort = () => controller.abort();
  if (signal) {
    if (signal.aborted) {
      const abortErr = new Error("Request cancelled.");
      abortErr.name = "AbortError";
      throw abortErr;
    }
    signal.addEventListener("abort", forwardAbort, { once: true });
  }

  const timeoutId = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, REQUEST_TIMEOUT_MS);

  let response;
  try {
    response = await fetch(`${API_BASE_URL}/api/analyze`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ message }),
      signal: controller.signal,
    });
  } catch (err) {
    if (timedOut) {
      throw new Error(
        "The server took too long to respond. It may still be waking up — please click Retry."
      );
    }
    if (err.name === "AbortError") {
      throw err;
    }
    throw new Error(
      "Could not reach the BriefReady server. Check that the backend is running and try again."
    );
  } finally {
    clearTimeout(timeoutId);
    if (signal) signal.removeEventListener("abort", forwardAbort);
  }

  let data = null;
  try {
    data = await response.json();
  } catch {
    data = null;
  }

  if (!response.ok) {
    const serverDetail =
      data && typeof data.detail === "string" ? data.detail : null;

    if (serverDetail) {
      throw new Error(serverDetail);
    }
    if (response.status === 429) {
      throw new Error(
        "Rate limit or AI quota reached. Please wait a moment and try again."
      );
    }
    if (response.status === 504) {
      throw new Error("The request timed out. Please try again.");
    }
    if (response.status === 502) {
      throw new Error("The AI returned an invalid response. Please try again.");
    }
    throw new Error("Analysis failed due to a server error. Please try again.");
  }

  if (!data || !Array.isArray(data.items) || !data.brief) {
    throw new Error(
      "The server returned an unexpected response format. Please try again."
    );
  }

  return data;
}
