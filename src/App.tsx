import { useEffect, useRef, useState } from 'react';
import { MAX_MESSAGE_LENGTH, SAMPLE_MESSAGE, type AnalyzeResponse } from '../shared/brief.js';
import { AnalysisView } from './components/AnalysisView.js';
import { BriefView } from './components/BriefView.js';
import { Header, type AppView } from './components/Header.js';
import { InputView } from './components/InputView.js';

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL ?? '').replace(/\/+$/, '');
const WAKING_MESSAGE_DELAY_MS = 4000;

export default function App() {
  const [activeView, setActiveView] = useState<AppView>('input');
  const [message, setMessage] = useState('');
  const [analysis, setAnalysis] = useState<AnalyzeResponse | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [showWakingMessage, setShowWakingMessage] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [apiError, setApiError] = useState<string | null>(null);
  const wakingTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (wakingTimerRef.current !== null) {
        window.clearTimeout(wakingTimerRef.current);
      }
    };
  }, []);

  const clearWakingTimer = () => {
    if (wakingTimerRef.current !== null) {
      window.clearTimeout(wakingTimerRef.current);
      wakingTimerRef.current = null;
    }
    setShowWakingMessage(false);
  };

  const handleChangeMessage = (value: string) => {
    setMessage(value);
    if (validationError) setValidationError(null);
    if (apiError) setApiError(null);
  };

  const handleUseSample = () => {
    setMessage(SAMPLE_MESSAGE);
    setValidationError(null);
    setApiError(null);
  };

  const handleAnalyze = async () => {
    setValidationError(null);
    setApiError(null);

    if (message.trim().length === 0) {
      setValidationError('Please paste a client message before analysing.');
      return;
    }

    if (message.length > MAX_MESSAGE_LENGTH) {
      setValidationError(
        `Please shorten your message to ${MAX_MESSAGE_LENGTH.toLocaleString()} characters or fewer.`,
      );
      return;
    }

    setIsLoading(true);
    clearWakingTimer();
    wakingTimerRef.current = window.setTimeout(() => {
      setShowWakingMessage(true);
    }, WAKING_MESSAGE_DELAY_MS);

    try {
      const response = await fetch(`${API_BASE_URL}/api/analyze`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message }),
      });

      const payload = (await response.json().catch(() => null)) as
        | AnalyzeResponse
        | { error?: string }
        | null;

      if (!response.ok) {
        const errorText =
          payload && 'error' in payload && typeof payload.error === 'string'
            ? payload.error
            : 'Unable to analyse the message right now. Please try again.';
        setApiError(errorText);
        return;
      }

      if (!payload || !('items' in payload)) {
        setApiError('The server returned an unexpected response. Please try again.');
        return;
      }

      setAnalysis(payload);
      setActiveView('analysis');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch {
      setApiError(
        'Could not connect to the server. Please check your connection and try again.',
      );
    } finally {
      clearWakingTimer();
      setIsLoading(false);
    }
  };

  const handleStartOver = () => {
    clearWakingTimer();
    setMessage('');
    setAnalysis(null);
    setValidationError(null);
    setApiError(null);
    setActiveView('input');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="flex min-h-screen flex-col bg-cream text-ink">
      <Header
        activeView={activeView}
        hasAnalysis={analysis !== null}
        onSelectView={setActiveView}
        onStartOver={handleStartOver}
      />

      <main className="flex-1">
        {activeView === 'input' && (
          <InputView
            message={message}
            onChangeMessage={handleChangeMessage}
            onSubmit={handleAnalyze}
            onUseSample={handleUseSample}
            isLoading={isLoading}
            showWakingMessage={showWakingMessage}
            validationError={validationError}
            apiError={apiError}
          />
        )}

        {activeView === 'analysis' && analysis && (
          <AnalysisView
            analysis={analysis}
            onOpenBrief={() => {
              setActiveView('brief');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        )}

        {activeView === 'brief' && analysis && (
          <BriefView
            analysis={analysis}
            onBackToAnalysis={() => {
              setActiveView('analysis');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onStartOver={handleStartOver}
          />
        )}
      </main>

      <footer className="border-t border-ink/15 bg-cream-soft">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-4 text-xs text-ink/70 sm:px-6">
          <span>
            <strong className="font-bold text-ink">BriefReady</strong> — Quote-verified project
            scoping.
          </span>
          <span>No database, no login, no storage of client messages.</span>
        </div>
      </footer>
    </div>
  );
}
