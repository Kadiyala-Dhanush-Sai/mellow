import { lazy, Suspense, useEffect, useState } from 'react';
import { motion, MotionConfig } from 'framer-motion';
import { MellowProvider, useMellowStore } from './store/useMellowStore';
import { useGreeting } from './hooks/useGreeting';
import { NavBar } from './components/layout/NavBar';
import { AiDisclosureFooter } from './components/layout/AiDisclosureFooter';
import { PhasePreviewSheet } from './components/layout/PhasePreviewSheet';
import { AmbientOrb } from './components/home/AmbientOrb';
import { MoodSelector } from './components/home/MoodSelector';
import { QuickAccessStrip } from './components/home/QuickAccessStrip';
import { CompanionView } from './components/companion/CompanionView';
import { AccessCodeGate } from './components/auth/AccessCodeGate';

// Lazy-loaded Phase 5 spaces for fast initial load on low-powered hardware
const MusicSanctuaryView = lazy(() => import('./components/music/MusicSanctuaryView'));
const CalmSpaceView = lazy(() => import('./components/calm/CalmSpaceView'));
const PlaySpaceView = lazy(() => import('./components/play/PlaySpaceView'));
const JournalView = lazy(() => import('./components/journal/JournalView'));
const PrivacyAndPrefsView = lazy(() => import('./components/settings/PrivacyAndPrefsView'));

function ViewLoadingFallback() {
  return (
    <div className="mx-auto flex w-full max-w-4xl flex-1 items-center justify-center px-4 py-16 text-sm text-[var(--text-muted)]">
      Opening space…
    </div>
  );
}

function SanctuaryHome() {
  const greeting = useGreeting();
  const { effectiveMotion, activeView, accessLocked } = useMellowStore();
  const shouldAnimate = effectiveMotion !== 'reduced';
  const [companionMounted, setCompanionMounted] = useState(false);

  useEffect(() => {
    if (activeView === 'companion') {
      setCompanionMounted(true);
    }
  }, [activeView]);

  if (accessLocked) {
    return (
      <MotionConfig reducedMotion={effectiveMotion === 'reduced' ? 'always' : 'user'}>
        <AccessCodeGate />
      </MotionConfig>
    );
  }

  return (
    <MotionConfig reducedMotion={effectiveMotion === 'reduced' ? 'always' : 'user'}>
      <div id="top" className="sanctuary-canvas relative flex min-h-svh flex-col">
        <a href="#main-content" className="skip-link">
          Skip to main content
        </a>

        {/* Subtle organic background shapes */}
        <svg
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 h-full w-full opacity-[0.35]"
          preserveAspectRatio="xMidYMid slice"
          viewBox="0 0 1440 900"
        >
          <path
            d="M-80 260 C160 120, 420 340, 620 220 C840 90, 1080 280, 1520 140 L1520 0 L-80 0 Z"
            fill="var(--sage-soft)"
            opacity="0.55"
          />
          <circle
            cx="1260"
            cy="720"
            r="260"
            fill="var(--lavender-soft)"
            opacity="0.45"
          />
          <ellipse
            cx="160"
            cy="790"
            rx="280"
            ry="180"
            fill="var(--peach-soft)"
            opacity="0.5"
          />
        </svg>

        <NavBar />

        {/* Keep Companion mounted once opened so conversation state is preserved when visiting activities */}
        {companionMounted && (
          <main
            id={activeView === 'companion' ? 'main-content' : undefined}
            className={
              activeView === 'companion'
                ? 'relative z-10 flex w-full flex-1 scroll-mt-20 flex-col'
                : 'hidden'
            }
          >
            <CompanionView />
          </main>
        )}

        {activeView === 'home' && (
          <main
            id="main-content"
            className="relative z-10 mx-auto flex w-full max-w-6xl flex-1 scroll-mt-20 flex-col items-center px-4 pt-5 pb-4 sm:px-6 sm:pt-7 lg:px-8 lg:pt-8"
          >
            <motion.section
              initial={shouldAnimate ? { opacity: 0, y: 10 } : false}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, ease: 'easeOut' }}
              className="flex flex-col items-center text-center"
            >
              <p className="inline-flex items-center rounded-full border border-[var(--border)] bg-[var(--bg-elevated)]/90 px-3 py-1 text-xs font-medium text-[var(--text-subtle)]">
                A little space for everything you feel.
              </p>

              <h1 className="font-display mt-3 text-3xl font-normal tracking-tight text-[var(--text)] sm:text-[2.65rem] lg:text-[2.95rem]">
                {greeting.salutation}
              </h1>
              <p className="mt-2 max-w-md text-sm leading-relaxed text-[var(--text-muted)] sm:text-[0.95rem]">
                {greeting.subtitle}
              </p>

              <div className="my-4 sm:my-5">
                <AmbientOrb />
              </div>
            </motion.section>

            <MoodSelector />

            <QuickAccessStrip />
          </main>
        )}

        {activeView === 'music' && (
          <main id="main-content" className="relative z-10 flex w-full flex-1 scroll-mt-20 flex-col">
            <Suspense fallback={<ViewLoadingFallback />}>
              <MusicSanctuaryView />
            </Suspense>
          </main>
        )}

        {activeView === 'calm' && (
          <main id="main-content" className="relative z-10 flex w-full flex-1 scroll-mt-20 flex-col">
            <Suspense fallback={<ViewLoadingFallback />}>
              <CalmSpaceView />
            </Suspense>
          </main>
        )}

        {activeView === 'games' && (
          <main id="main-content" className="relative z-10 flex w-full flex-1 scroll-mt-20 flex-col">
            <Suspense fallback={<ViewLoadingFallback />}>
              <PlaySpaceView />
            </Suspense>
          </main>
        )}

        {activeView === 'journal' && (
          <main id="main-content" className="relative z-10 flex w-full flex-1 scroll-mt-20 flex-col">
            <Suspense fallback={<ViewLoadingFallback />}>
              <JournalView />
            </Suspense>
          </main>
        )}

        {activeView === 'privacy' && (
          <main id="main-content" className="relative z-10 flex w-full flex-1 scroll-mt-20 flex-col">
            <Suspense fallback={<ViewLoadingFallback />}>
              <PrivacyAndPrefsView />
            </Suspense>
          </main>
        )}

        <AiDisclosureFooter />

        <PhasePreviewSheet />
      </div>
    </MotionConfig>
  );
}

export default function App() {
  return (
    <MellowProvider>
      <SanctuaryHome />
    </MellowProvider>
  );
}
