import { useState } from "react";
import { AnalysisView } from "./components/AnalysisView";
import { BriefView } from "./components/BriefView";
import { Header } from "./components/Header";
import { RequestInput } from "./components/RequestInput";
import { analyzeMessage, validateMessage } from "./lib/api";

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
  const [validationError, setValidationError] = useState(null);
  const [apiError, setApiError] = useState(null);
  const [analysis, setAnalysis] = useState(null);
  const [sectionsState, setSectionsState] = useState([]);
  const [deliverablesState, setDeliverablesState] = useState([]);

  function handleMessageChange(nextValue) {
    setMessage(nextValue);
    if (validationError) setValidationError(null);
    if (apiError) setApiError(null);
  }

  async function runAnalysis() {
    const error = validateMessage(message);
    if (error) {
      setValidationError(error);
      setApiError(null);
      return;
    }

    setValidationError(null);
    setApiError(null);
    setLoading(true);

    try {
      const result = await analyzeMessage(message);
      setAnalysis(result);
      setSectionsState(initSectionsState(result.brief));
      setDeliverablesState(initDeliverablesState(result.brief));
      setStep("analysis");
    } catch (err) {
      setApiError(err.message || "Something went wrong. Please try again.");
    } finally {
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
    <div className="min-h-screen bg-cream text-ink">
      <Header />

      <main>
        {step === "input" && (
          <RequestInput
            message={message}
            onChange={handleMessageChange}
            onSubmit={runAnalysis}
            onRetry={runAnalysis}
            loading={loading}
            validationError={validationError}
            apiError={apiError}
          />
        )}

        {step === "analysis" && analysis && (
          <AnalysisView
            originalMessage={message}
            analysis={analysis}
            onBack={handleBackToInput}
            onOpenBrief={() => setStep("brief")}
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
          />
        )}
      </main>
    </div>
  );
}
