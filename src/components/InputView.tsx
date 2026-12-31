import { type FormEvent } from 'react';
import { AlertCircle, ArrowRight, Loader2, ShieldAlert, Sparkles } from 'lucide-react';
import { MAX_MESSAGE_LENGTH, SAMPLE_MESSAGE } from '../../shared/brief.js';

interface InputViewProps {
  message: string;
  onChangeMessage: (value: string) => void;
  onSubmit: () => void;
  onUseSample: () => void;
  isLoading: boolean;
  showWakingMessage: boolean;
  validationError: string | null;
  apiError: string | null;
}

export function InputView({
  message,
  onChangeMessage,
  onSubmit,
  onUseSample,
  isLoading,
  showWakingMessage,
  validationError,
  apiError,
}: InputViewProps) {
  const charCount = message.length;
  const isOverLimit = charCount > MAX_MESSAGE_LENGTH;
  const isEmpty = message.trim().length === 0;

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    onSubmit();
  };

  return (
    <section className="mx-auto max-w-4xl px-4 py-8 sm:px-6 sm:py-12">
      <div className="mb-8">
        <p className="mb-3 inline-block rounded-lg border-2 border-ink bg-sun px-3 py-1 text-xs font-bold uppercase tracking-wider text-ink">
          Quote-verified scoping
        </p>
        <h1 className="font-display text-3xl leading-tight text-ink sm:text-5xl">
          Turn one vague client message into a checkable brief.
        </h1>
        <p className="mt-4 max-w-2xl text-base leading-relaxed text-ink/80 sm:text-lg">
          Paste a client enquiry below. BriefReady checks all 11 scoping categories, verifies every
          quote verbatim against the original text, flags vague words, and builds your brief strictly
          from confirmed details.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        noValidate
        className="rounded-3xl border-2 border-ink bg-cream-soft p-5 shadow-[6px_6px_0_0_#1e1e16] sm:p-7"
      >
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <label htmlFor="client-message" className="font-display text-lg text-ink">
            Client message
          </label>
          <button
            type="button"
            onClick={onUseSample}
            disabled={isLoading}
            className="inline-flex items-center gap-1.5 rounded-xl border-2 border-ink bg-cream px-3 py-1.5 text-xs font-bold text-ink transition hover:bg-sun disabled:cursor-not-allowed disabled:opacity-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-olive"
          >
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            Use sample message
          </button>
        </div>

        <textarea
          id="client-message"
          name="message"
          rows={7}
          value={message}
          disabled={isLoading}
          onChange={(e) => onChangeMessage(e.target.value)}
          placeholder={SAMPLE_MESSAGE}
          aria-describedby="message-note char-count"
          aria-invalid={Boolean(validationError || isOverLimit)}
          className={`w-full resize-y rounded-2xl border-2 bg-white px-4 py-3 text-base leading-relaxed text-ink placeholder:text-ink/40 focus:outline-none focus-visible:ring-2 focus-visible:ring-sun disabled:opacity-70 ${
            validationError || isOverLimit ? 'border-red-700' : 'border-ink'
          }`}
        />

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs">
          <p id="message-note" className="inline-flex items-center gap-1.5 font-medium text-ink/75">
            <ShieldAlert className="h-4 w-4 shrink-0 text-olive" aria-hidden="true" />
            Remove confidential details before pasting. Messages are not stored.
          </p>
          <span
            id="char-count"
            className={`font-semibold tabular-nums ${
              isOverLimit ? 'text-red-700' : charCount > MAX_MESSAGE_LENGTH * 0.9 ? 'text-amber-800' : 'text-ink/70'
            }`}
          >
            {charCount.toLocaleString()} / {MAX_MESSAGE_LENGTH.toLocaleString()} characters
          </span>
        </div>

        {validationError && (
          <div
            role="alert"
            className="mt-4 flex items-start gap-2.5 rounded-2xl border-2 border-red-800 bg-red-50 px-4 py-3 text-sm font-medium text-red-900"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{validationError}</span>
          </div>
        )}

        {apiError && (
          <div
            role="alert"
            className="mt-4 flex flex-col gap-3 rounded-2xl border-2 border-ink bg-sun/25 px-4 py-3 text-sm text-ink sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="flex items-start gap-2.5">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-ink" aria-hidden="true" />
              <div>
                <p className="font-bold">Could not complete analysis</p>
                <p className="text-ink/85">{apiError}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={onSubmit}
              disabled={isLoading || isEmpty || isOverLimit}
              className="inline-flex shrink-0 items-center justify-center rounded-xl border-2 border-ink bg-ink px-4 py-2 text-xs font-bold text-cream transition hover:bg-olive disabled:opacity-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-sun"
            >
              Retry
            </button>
          </div>
        )}

        {isLoading && showWakingMessage && (
          <div className="mt-4 rounded-2xl border-2 border-olive bg-olive/10 px-4 py-3 text-sm font-medium text-ink">
            The server is waking up or taking a moment longer than usual. Your message is safe —
            still analysing...
          </div>
        )}

        <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-ink/65">
            Checks all 11 scoping categories with exact quote matching.
          </p>
          <button
            type="submit"
            disabled={isLoading}
            className="inline-flex items-center justify-center gap-2 rounded-2xl border-2 border-ink bg-sun px-6 py-3 text-sm font-display uppercase tracking-wide text-ink shadow-[4px_4px_0_0_#1e1e16] transition hover:translate-x-[1px] hover:translate-y-[1px] hover:shadow-[3px_3px_0_0_#1e1e16] disabled:cursor-not-allowed disabled:opacity-70 disabled:hover:translate-x-0 disabled:hover:translate-y-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-ink"
          >
            {isLoading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                Analysing...
              </>
            ) : (
              <>
                Analyse message
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </>
            )}
          </button>
        </div>
      </form>
    </section>
  );
}
