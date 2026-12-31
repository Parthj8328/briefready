import { useEffect, useRef, useState } from "react";
import { AnalysisView } from "./components/AnalysisView";
import { BriefView } from "./components/BriefView";
import { Header } from "./components/Header";
import { RequestInput } from "./components/RequestInput";
import { analyzeMessage, validateMessage } from "./lib/api";

const WAKING_UP_DELAY_MS = 6000;

function initSectionsState(brief) {
  return (brief?.sections || []).map((section) => ({
    ...section,
    originalValue: section.value,
    edited: false,
  }));
}

function initDeliverablesState(brief) {
  return (brief?.deliverables || []).map((item) => ({
    ...item,
    originalText: item.text,
    checked: Boolean(item.confirmed),
    edited: false,
  }));
}

export default function App() {
  const [message, setMessage] = useState("");
  const [step, setStep] = useState("input");
  const [loading, setLoading] = useState(false);
  const [wakingUp, setWakingUp] = useState(false);
  const [validationError, setValidationError] = useState(null);
  const [apiError, setApiError] = useState(null);
  const [analysis, setAnalysis] = useState(null);
  const [sectionsState, setSectionsState] = useState([]);
  const [deliverablesState, setDeliverablesState] = useState([]);

  const abortControllerRef = useRef(null);
  const wakingTimerRef = useRef(null);
  const headingRef = useRef(null);
  const isFirstRenderRef = useRef(true);

  useEffect(() => {
    return () => {
      if (abortControllerRef.current) abortControllerRef.current.abort();
      if (wakingTimerRef.current) clearTimeout(wakingTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (isFirstRenderRef.current) {
      isFirstRenderRef.current = false;
      return;
    }
    window.scrollTo({ top: 0, behavior: "auto" });
    if (headingRef.current) {
      headingRef.current.focus();
    }
  }, [step]);

  function clearLoadingTimers() {
    if (wakingTimerRef.current) {
      clearTimeout(wakingTimerRef.current);
      wakingTimerRef.current = null;
    }
    setWakingUp(false);
  }

  function handleMessageChange(nextValue) {
    setMessage(nextValue);
    if (validationError) setValidationError(null);
    if (apiError) setApiError(null);
  }

  function handleCancelRequest() {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    clearLoadingTimers();
    setLoading(false);
  }

  async function runAnalysis() {
    if (loading) return;

    const error = validateMessage(message);
    if (error) {
      setValidationError(error);
      setApiError(null);
      return;
    }

    setValidationError(null);
    setApiError(null);
    setLoading(true);
    setWakingUp(false);

    const controller = new AbortController();
    abortControllerRef.current = controller;
    wakingTimerRef.current = setTimeout(() => {
      setWakingUp(true);
    }, WAKING_UP_DELAY_MS);

    try {
      const result = await analyzeMessage(message, { signal: controller.signal });
      setAnalysis(result);
      setSectionsState(initSectionsState(result.brief));
      setDeliverablesState(initDeliverablesState(result.brief));
      setStep("analysis");
    } catch (err) {
      if (err.name === "AbortError") {
        return;
      }
      setApiError(err.message || "Something went wrong. Please try again.");
    } finally {
      abortControllerRef.current = null;
      clearLoadingTimers();
      setLoading(false);
    }
  }

  function handleUpdateSection(category, value) {
    setSectionsState((prev) =>
      prev.map((section) =>
        section.category === category
          ? {
              ...section,
              value,
              edited: value.trim() !== section.originalValue.trim(),
            }
          : section
      )
    );
  }

  function handleResetSection(category) {
    setSectionsState((prev) =>
      prev.map((section) =>
        section.category === category
          ? { ...section, value: section.originalValue, edited: false }
          : section
      )
    );
  }

  function handleUpdateDeliverableText(category, text) {
    setDeliverablesState((prev) =>
      prev.map((item) =>
        item.category === category
          ? {
              ...item,
              text,
              edited: text.trim() !== item.originalText.trim(),
            }
          : item
      )
    );
  }

  function handleResetDeliverable(category) {
    setDeliverablesState((prev) =>
      prev.map((item) =>
        item.category === category
          ? { ...item, text: item.originalText, edited: false }
          : item
      )
    );
  }

  function handleToggleDeliverableChecked(category) {
    setDeliverablesState((prev) =>
      prev.map((item) =>
        item.category === category ? { ...item, checked: !item.checked } : item
      )
    );
  }

  function handleBackToInput() {
    setStep("input");
    setApiError(null);
    setValidationError(null);
  }

  function handleStartOver() {
    setMessage("");
    setAnalysis(null);
    setSectionsState([]);
    setDeliverablesState([]);
    setApiError(null);
    setValidationError(null);
    setStep("input");
  }

  return (
    <div className="min-h-screen overflow-x-hidden bg-cream text-ink">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-xl focus:border-2 focus:border-ink focus:bg-yellow focus:px-4 focus:py-2 focus:text-sm focus:font-bold focus:text-ink"
      >
        Skip to main content
      </a>

      <Header />

      <main id="main-content">
        {step === "input" && (
          <RequestInput
            message={message}
            onChange={handleMessageChange}
            onSubmit={runAnalysis}
            onRetry={runAnalysis}
            onCancel={handleCancelRequest}
            loading={loading}
            wakingUp={wakingUp}
            validationError={validationError}
            apiError={apiError}
            headingRef={headingRef}
          />
        )}

        {step === "analysis" && analysis && (
          <AnalysisView
            originalMessage={message}
            analysis={analysis}
            onBack={handleBackToInput}
            onOpenBrief={() => setStep("brief")}
            headingRef={headingRef}
          />
        )}

        {step === "brief" && analysis && (
          <BriefView
            analysis={analysis}
            sectionsState={sectionsState}
            deliverablesState={deliverablesState}
            onUpdateSection={handleUpdateSection}
            onResetSection={handleResetSection}
            onUpdateDeliverableText={handleUpdateDeliverableText}
            onResetDeliverable={handleResetDeliverable}
            onToggleDeliverableChecked={handleToggleDeliverableChecked}
            onBackToAnalysis={() => setStep("analysis")}
            onStartOver={handleStartOver}
            headingRef={headingRef}
          />
        )}
      </main>
    </div>
  );
}
