import { useState } from "react";
import { AnalysisView } from "./components/AnalysisView";
import { Header } from "./components/Header";
import { RequestInput } from "./components/RequestInput";
import { analyzeMessage, validateMessage } from "./lib/api";

export default function App() {
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [validationError, setValidationError] = useState(null);
  const [apiError, setApiError] = useState(null);
  const [analysis, setAnalysis] = useState(null);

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
    } catch (err) {
      setApiError(err.message || "Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  function handleBackToInput() {
    setAnalysis(null);
    setApiError(null);
    setValidationError(null);
  }

  return (
    <div className="min-h-screen bg-cream text-ink">
      <Header />

      <main>
        {!analysis ? (
          <RequestInput
            message={message}
            onChange={handleMessageChange}
            onSubmit={runAnalysis}
            onRetry={runAnalysis}
            loading={loading}
            validationError={validationError}
            apiError={apiError}
          />
        ) : (
          <AnalysisView
            originalMessage={message}
            analysis={analysis}
            onBack={handleBackToInput}
          />
        )}
      </main>
    </div>
  );
}
