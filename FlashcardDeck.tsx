import { useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { CheckCircle2, XCircle, RotateCcw, Trophy, ChevronLeft, ChevronRight } from 'lucide-react';
import { useSession } from '@/lib/auth/auth-client';

export interface Flashcard {
  id: string;
  front: string;
  back: string;
  subjectSlug: string;
  topicId: string;
}

interface FlashcardDeckProps {
  cards: Flashcard[];
  topicTitle: string;
  accentColor: string;   // e.g. 'bg-[hsl(var(--subject-orange))]'
  textColor: string;     // e.g. 'text-[hsl(var(--subject-orange))]'
  knownCardIds?: Set<string>;
  onMarkKnown?: (cardId: string, known: boolean) => void;
}

type DeckPhase = 'study' | 'results';

function formatBack(text: string) {
  return text.split('\n').map((line, i) => (
    <span key={i}>
      {line}
      {i < text.split('\n').length - 1 && <br />}
    </span>
  ));
}

export default function FlashcardDeck({
  cards,
  topicTitle,
  accentColor,
  textColor,
  knownCardIds = new Set(),
  onMarkKnown,
}: FlashcardDeckProps) {
  const { isAuthenticated } = useSession();
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [localKnown, setLocalKnown] = useState<Set<string>>(new Set(knownCardIds));
  const [phase, setPhase] = useState<DeckPhase>('study');
  const [direction, setDirection] = useState<1 | -1>(1);

  const card = cards[index];
  const total = cards.length;
  const knownCount = localKnown.size;
  const progress = ((index) / total) * 100;

  const handleFlip = useCallback(() => setFlipped((f) => !f), []);

  function navigate(dir: 1 | -1) {
    const next = index + dir;
    if (next < 0 || next >= total) return;
    setDirection(dir);
    setFlipped(false);
    setTimeout(() => setIndex(next), 80);
  }

  function markCard(known: boolean) {
    const newSet = new Set(localKnown);
    if (known) newSet.add(card.id);
    else newSet.delete(card.id);
    setLocalKnown(newSet);
    onMarkKnown?.(card.id, known);

    // Auto-advance
    if (index + 1 < total) {
      setDirection(1);
      setFlipped(false);
      setTimeout(() => setIndex((i) => i + 1), 120);
    } else {
      setTimeout(() => setPhase('results'), 200);
    }
  }

  function restart() {
    setIndex(0);
    setFlipped(false);
    setPhase('study');
    setDirection(1);
  }

  function reviewUnknown() {
    const unknownCards = cards.filter((c) => !localKnown.has(c.id));
    if (unknownCards.length === 0) return;
    // Reset to first unknown
    const firstUnknownIdx = cards.findIndex((c) => !localKnown.has(c.id));
    setIndex(firstUnknownIdx >= 0 ? firstUnknownIdx : 0);
    setFlipped(false);
    setPhase('study');
    setDirection(1);
  }

  // ── Results ─────────────────────────────────────────────────────────────────
  if (phase === 'results') {
    const pct = Math.round((knownCount / total) * 100);
    const grade = pct === 100 ? 'Perfect! 🎉' : pct >= 75 ? 'Great work!' : pct >= 50 ? 'Getting there!' : 'Keep practising!';

    return (
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.35 }}
        className="bg-card border border-border rounded-2xl p-8 text-center"
      >
        <div className={`w-20 h-20 ${accentColor} rounded-full flex items-center justify-center mx-auto mb-6`}>
          <Trophy size={36} className="text-white" />
        </div>
        <h2 className="text-5xl font-black text-foreground mb-1" style={{ fontFamily: 'var(--font-heading)' }}>
          {knownCount}/{total}
        </h2>
        <p className={`text-2xl font-black mb-1 ${textColor}`} style={{ fontFamily: 'var(--font-heading)' }}>{pct}%</p>
        <p className="text-foreground/50 mb-6">{grade}</p>

        <div className="h-3 bg-muted rounded-full overflow-hidden mb-8 max-w-xs mx-auto">
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: `${pct}%` }}
            transition={{ duration: 0.8, ease: 'easeOut' as const }}
            className={`h-full ${accentColor} rounded-full`}
          />
        </div>

        {!isAuthenticated && (
          <p className="text-xs text-foreground/30 mb-4">Sign in to save your progress across sessions.</p>
        )}

        <div className="flex items-center justify-center gap-3 flex-wrap">
          {knownCount < total && (
            <button
              onClick={reviewUnknown}
              className="flex items-center gap-2 bg-primary text-primary-foreground font-bold px-5 py-2.5 rounded-xl hover:opacity-90 transition-opacity text-sm"
            >
              <RotateCcw size={15} />
              Review {total - knownCount} remaining
            </button>
          )}
          <button
            onClick={restart}
            className="flex items-center gap-2 bg-muted hover:bg-muted/80 text-foreground font-bold px-5 py-2.5 rounded-xl transition-colors text-sm"
          >
            <RotateCcw size={15} />
            Start over
          </button>
        </div>
      </motion.div>
    );
  }

  // ── Study mode ───────────────────────────────────────────────────────────────
  return (
    <div className="flex flex-col gap-5">
      {/* Progress bar */}
      <div>
        <div className="flex items-center justify-between text-sm text-foreground/50 mb-2">
          <span>{topicTitle}</span>
          <span>
            <span className="text-green-400 font-semibold">{knownCount}</span>
            <span className="text-foreground/30"> / {total} known</span>
          </span>
        </div>
        <div className="h-2 bg-muted rounded-full overflow-hidden">
          <motion.div
            animate={{ width: `${progress}%` }}
            transition={{ duration: 0.3 }}
            className={`h-full ${accentColor} rounded-full`}
          />
        </div>
      </div>

      {/* Card */}
      <div className="relative" style={{ perspective: '1200px' }}>
        <AnimatePresence mode="wait">
          <motion.div
            key={index + (flipped ? '-back' : '-front')}
            initial={{ opacity: 0, x: direction * 40 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: direction * -40 }}
            transition={{ duration: 0.18 }}
            onClick={handleFlip}
            className="cursor-pointer select-none"
          >
            <div className={`min-h-[220px] sm:min-h-[260px] rounded-2xl border-2 flex flex-col items-center justify-center p-8 text-center transition-colors duration-150 ${
              flipped
                ? 'border-primary/40 bg-primary/5'
                : 'border-border bg-card hover:border-foreground/30'
            }`}>
              {!flipped ? (
                <>
                  <p className="text-xs font-bold text-foreground/30 uppercase tracking-widest mb-4">Question</p>
                  <p className="text-xl sm:text-2xl font-semibold text-foreground leading-snug">{card.front}</p>
                  <p className="text-xs text-foreground/30 mt-6">Tap to reveal answer</p>
                </>
              ) : (
                <>
                  <p className="text-xs font-bold text-primary/60 uppercase tracking-widest mb-4">Answer</p>
                  <p className="text-base sm:text-lg text-foreground/90 leading-relaxed whitespace-pre-line">
                    {formatBack(card.back)}
                  </p>
                </>
              )}
            </div>
          </motion.div>
        </AnimatePresence>

        {/* Known badge */}
        {localKnown.has(card.id) && (
          <div className="absolute top-3 right-3 bg-green-500/20 border border-green-500/40 text-green-400 text-xs font-bold px-2.5 py-1 rounded-full">
            ✓ Known
          </div>
        )}
      </div>

      {/* Controls */}
      <div className="flex items-center justify-between gap-3">
        {/* Prev */}
        <button
          onClick={() => navigate(-1)}
          disabled={index === 0}
          className="p-2.5 rounded-xl border border-border hover:border-foreground/30 text-foreground/50 hover:text-foreground disabled:opacity-20 disabled:cursor-not-allowed transition-colors"
        >
          <ChevronLeft size={20} />
        </button>

        {/* Mark buttons — only show after flip */}
        <div className="flex items-center gap-3 flex-1 justify-center">
          {flipped ? (
            <>
              <button
                onClick={() => markCard(false)}
                className="flex items-center gap-2 bg-red-500/10 border border-red-500/30 hover:bg-red-500/20 text-red-400 font-bold px-4 py-2.5 rounded-xl transition-colors text-sm"
              >
                <XCircle size={16} />
                Still learning
              </button>
              <button
                onClick={() => markCard(true)}
                className="flex items-center gap-2 bg-green-500/10 border border-green-500/30 hover:bg-green-500/20 text-green-400 font-bold px-4 py-2.5 rounded-xl transition-colors text-sm"
              >
                <CheckCircle2 size={16} />
                Got it!
              </button>
            </>
          ) : (
            <span className="text-sm text-foreground/30">Card {index + 1} of {total}</span>
          )}
        </div>

        {/* Next */}
        <button
          onClick={() => navigate(1)}
          disabled={index === total - 1}
          className="p-2.5 rounded-xl border border-border hover:border-foreground/30 text-foreground/50 hover:text-foreground disabled:opacity-20 disabled:cursor-not-allowed transition-colors"
        >
          <ChevronRight size={20} />
        </button>
      </div>
    </div>
  );
}
