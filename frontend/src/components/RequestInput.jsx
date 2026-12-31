import { MAX_MESSAGE_LENGTH, SAMPLE_MESSAGE } from "../lib/api";

export function RequestInput({
  message,
  onChange,
  onSubmit,
  onRetry,
  onCancel,
  loading,
  wakingUp,
  validationError,
  apiError,
  headingRef,
}) {
  const charCount = message.length;
  const isOverLimit = charCount > MAX_MESSAGE_LENGTH;

  function handleFormSubmit(event) {
    event.preventDefault();
    onSubmit();
  }

  function handleKeyDown(event) {
    if ((event.metaKey || event.ctrlKey) && event.key === "Enter" && !loading) {
      event.preventDefault();
      onSubmit();
    }
  }

  function handleLoadSample() {
    onChange(SAMPLE_MESSAGE);
  }

  function handleClear() {
    onChange("");
  }

  return (
    <section className="mx-auto max-w-4xl px-4 py-6 sm:px-6 sm:py-12">
      <div className="mb-5 sm:mb-8">
        <p className="mb-2 inline-block rounded-full bg-olive px-3 py-1 text-xs font-semibold uppercase tracking-wide text-cream">
          Step 1 of 3 &middot; Client request
        </p>
        <h1
          ref={headingRef}
          tabIndex={-1}
          className="text-3xl leading-tight tracking-tight text-ink focus:outline-none sm:text-5xl"
        >
          Paste one client message.
          <span className="block text-olive">Get a checkable brief.</span>
        </h1>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-ink/80 sm:text-lg">
          BriefReady extracts every requirement against a fixed 11-point
          scoping checklist, flags vague words, and turns only verified quotes
          into your project brief.
        </p>
      </div>

      <form
        onSubmit={handleFormSubmit}
        className="rounded-3xl border-2 border-ink bg-cream-light p-4 shadow-[4px_4px_0px_#1e1e16] sm:p-7 sm:shadow-[6px_6px_0px_#1e1e16]"
        noValidate
      >
        <div className="mb-2 flex flex-wrap items-baseline justify-between gap-2">
          <label
            htmlFor="client-message"
            className="text-xs font-bold uppercase tracking-wide text-ink sm:text-sm"
          >
            Client message
          </label>
          <span
            className={`text-xs font-semibold tabular-nums sm:text-sm ${
              isOverLimit ? "text-danger" : "text-ink/70"
            }`}
            aria-live="polite"
          >
            {charCount.toLocaleString()} / {MAX_MESSAGE_LENGTH.toLocaleString()}{" "}
            characters
          </span>
        </div>

        <textarea
          id="client-message"
          name="message"
          rows={7}
          value={message}
          onChange={(event) => onChange(event.target.value)}
          onKeyDown={handleKeyDown}
          disabled={loading}
          placeholder="Example: Hi, I need a website for my bakery with online orders..."
          aria-invalid={Boolean(validationError || isOverLimit)}
          aria-describedby={
            validationError ? "confidential-note input-error" : "confidential-note"
          }
          className={`w-full resize-y rounded-2xl border-2 bg-white px-3.5 py-3 text-base leading-relaxed text-ink placeholder:text-ink/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-yellow disabled:cursor-not-allowed disabled:bg-cream/60 sm:px-4 ${
            validationError || isOverLimit ? "border-danger" : "border-ink"
          }`}
        />

        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
          <p
            id="confidential-note"
            className="flex items-center gap-2 text-xs font-medium text-ink/75 sm:text-sm"
          >
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="shrink-0 text-olive"
              aria-hidden="true"
            >
              <circle cx="12" cy="12" r="10" />
              <path d="M12 16v-4" />
              <path d="M12 8h.01" />
            </svg>
            Remove confidential details before pasting.
          </p>
          <span className="hidden text-xs text-ink/60 sm:inline">
            Ctrl / Cmd + Enter to analyze
          </span>
        </div>

        {validationError && (
          <div
            id="input-error"
            role="alert"
            className="mt-4 rounded-2xl border-2 border-danger bg-danger-bg px-4 py-3 text-sm font-semibold text-danger break-words"
          >
            Validation error: {validationError}
          </div>
        )}

        {apiError && (
          <div
            role="alert"
            className="mt-4 flex flex-col gap-3 rounded-2xl border-2 border-danger bg-danger-bg p-4 sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="min-w-0">
              <p className="text-xs font-bold uppercase tracking-wide text-danger">
                Request failed
              </p>
              <p className="mt-0.5 text-sm font-medium text-ink break-words">
                {apiError}
              </p>
            </div>
            <button
              type="button"
              onClick={onRetry}
              disabled={loading}
              className="min-h-[44px] w-full shrink-0 cursor-pointer rounded-xl border-2 border-ink bg-yellow px-4 py-2 text-sm font-bold text-ink transition hover:bg-yellow-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink focus-visible:ring-offset-2 disabled:opacity-60 sm:w-auto"
            >
              Retry
            </button>
          </div>
        )}

        <div className="mt-5 flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleLoadSample}
              disabled={loading}
              className="min-h-[44px] flex-1 cursor-pointer rounded-xl border-2 border-ink bg-cream px-4 py-2.5 text-sm font-semibold text-ink transition hover:bg-olive-light focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink disabled:cursor-not-allowed disabled:opacity-60 sm:flex-none"
            >
              Try sample message
            </button>
            {message.length > 0 && (
              <button
                type="button"
                onClick={handleClear}
                disabled={loading}
                className="min-h-[44px] cursor-pointer rounded-xl border-2 border-transparent px-3 py-2.5 text-sm font-semibold text-ink/70 underline-offset-4 transition hover:text-ink hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink disabled:cursor-not-allowed disabled:opacity-60"
              >
                Clear
              </button>
            )}
          </div>

          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            {loading && (
              <button
                type="button"
                onClick={onCancel}
                className="min-h-[44px] cursor-pointer rounded-xl border-2 border-ink bg-white px-4 py-2.5 text-sm font-semibold text-ink transition hover:bg-cream focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink"
              >
                Cancel
              </button>
            )}
            <button
              type="submit"
              disabled={loading}
              className="inline-flex min-h-[44px] w-full cursor-pointer items-center justify-center gap-2.5 rounded-xl border-2 border-ink bg-yellow px-6 py-3 text-base font-bold text-ink shadow-[3px_3px_0px_#1e1e16] transition hover:bg-yellow-hover active:translate-x-[1px] active:translate-y-[1px] active:shadow-[2px_2px_0px_#1e1e16] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink focus-visible:ring-offset-2 disabled:cursor-wait disabled:opacity-75 sm:w-auto"
            >
              {loading && (
                <svg
                  className="h-4 w-4 animate-spin"
                  viewBox="0 0 24 24"
                  fill="none"
                  aria-hidden="true"
                >
                  <circle
                    cx="12"
                    cy="12"
                    r="10"
                    stroke="currentColor"
                    strokeWidth="3"
                    strokeOpacity="0.25"
                  />
                  <path
                    d="M22 12a10 10 0 0 0-10-10"
                    stroke="currentColor"
                    strokeWidth="3"
                    strokeLinecap="round"
                  />
                </svg>
              )}
              {loading ? "Analyzing..." : "Analyze message"}
            </button>
          </div>
        </div>

        {loading && (
          <div
            role="status"
            aria-live="polite"
            className="mt-4 space-y-1.5 rounded-2xl border border-olive/40 bg-olive-light px-4 py-3 text-sm font-medium text-ink"
          >
            <p>
              Checking requirements against the 11-point scoping checklist and
              verifying every quote...
            </p>
            {wakingUp && (
              <p className="font-semibold text-olive">
                Server is waking up — this can take up to 30 to 60 seconds on
                the first request. Your message is safe.
              </p>
            )}
          </div>
        )}
      </form>
    </section>
  );
}
