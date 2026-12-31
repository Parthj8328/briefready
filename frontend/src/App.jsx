import { useState } from "react";
import { Header } from "./components/Header";
import { RequestInput } from "./components/RequestInput";
import { analyzeMessage, validateMessage } from "./lib/api";

function countByStatus(items) {
  return items.reduce(
    (counts, item) => {
      if (item.status === "confirmed") counts.confirmed += 1;
      else if (item.status === "unclear") counts.unclear += 1;
      else counts.missing += 1;
      return counts;
    },
    { confirmed: 0, unclear: 0, missing: 0 }
  );
}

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

  function handleReset() {
    setAnalysis(null);
    setApiError(null);
    setValidationError(null);
  }

  const counts = analysis ? countByStatus(analysis.items || []) : null;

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
          <section className="mx-auto max-w-4xl px-4 py-8 sm:px-6 sm:py-12">
            <div className="rounded-3xl border-2 border-ink bg-cream-light p-6 shadow-[6px_6px_0px_#1e1e16] sm:p-8">
              <p className="mb-2 inline-block rounded-full bg-olive px-3 py-1 text-xs font-semibold uppercase tracking-wide text-cream">
                Response received
              </p>
              <h1 className="text-2xl leading-tight text-ink sm:text-3xl">
                Analysis complete ({analysis.items.length} categories checked)
              </h1>
              <p className="mt-2 text-base text-ink/80">
                Your request reached the backend and passed quote verification.
              </p>

              <dl className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="rounded-2xl border-2 border-ink bg-olive-light p-4">
                  <dt className="text-xs font-bold uppercase tracking-wide text-olive">
                    Confirmed
                  </dt>
                  <dd className="mt-1 font-display text-3xl text-ink">
                    {counts.confirmed}
                  </dd>
                </div>
                <div className="rounded-2xl border-2 border-ink bg-yellow/25 p-4">
                  <dt className="text-xs font-bold uppercase tracking-wide text-ink">
                    Unclear
                  </dt>
                  <dd className="mt-1 font-display text-3xl text-ink">
                    {counts.unclear}
                  </dd>
                </div>
                <div className="rounded-2xl border-2 border-ink bg-danger-bg p-4">
                  <dt className="text-xs font-bold uppercase tracking-wide text-danger">
                    Missing
                  </dt>
                  <dd className="mt-1 font-display text-3xl text-ink">
                    {counts.missing}
                  </dd>
                </div>
              </dl>

              <div className="mt-6">
                <button
                  type="button"
                  onClick={handleReset}
                  className="cursor-pointer rounded-xl border-2 border-ink bg-yellow px-5 py-2.5 text-sm font-bold text-ink shadow-[3px_3px_0px_#1e1e16] transition hover:bg-yellow-hover focus:outline-none focus:ring-2 focus:ring-ink focus:ring-offset-2"
                >
                  Back to message
                </button>
              </div>
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
