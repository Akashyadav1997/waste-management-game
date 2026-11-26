import { afterEffectSettles } from '../game/afterEffectSettles';
import { NarrationStatus } from './NarrationStatus';
import { chapterLine, chapterTitle, modalLabels } from '../game/chapterDialogue';
import { itemNarration } from '../game/itemNarration';
import { BinGuide } from './BinGuide';
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { getSortingRound } from '../game/rounds';
import { getChapter } from '../data/chapters';
import { destinations } from '../data/bins';
import { getPreparationLabel, getWasteItem } from '../data/wasteItems';
import { useGameStore } from '../state/gameStore';
import { audioController } from '../game/audio';
import { chapterOneItemName, chapterOneLine, narrationPlayer } from '../game/narration';
import type { Chapter } from '../game/types';
import { GameScene } from './three/GameScene';
import { ConfettiBurst } from './ConfettiBurst';

type Props = {
  webglAvailable: boolean;
  reducedMotion: boolean;
};

const introLine = (chapter: Chapter, index: number, language: 'en' | 'hi') => chapterLine(chapter, 'intro', language, index);
const instructionLine = (chapter: Chapter, language: 'en' | 'hi') => chapterLine(chapter, 'instruction', language);
const completionLine = (chapter: Chapter, language: 'en' | 'hi') => chapterLine(chapter, 'complete', language);

function Avatar({ isJyoti }: { isJyoti: boolean }) {
  if (isJyoti) {
    return (
      <svg viewBox="0 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg">
        <circle cx="20" cy="20" r="19" fill="#FEF3C7" stroke="#FDE68A" strokeWidth="2" />
        <circle cx="10" cy="18" r="5" fill="#1E1614" />
        <circle cx="30" cy="18" r="5" fill="#1E1614" />
        <ellipse cx="20" cy="20" rx="9" ry="10" fill="#9B6042" />
        <path d="M12 17 Q20 12 28 17 Q20 14 12 17 Z" fill="#1E1614" />
        <circle cx="17" cy="20" r="1.3" fill="#1E1614" />
        <circle cx="23" cy="20" r="1.3" fill="#1E1614" />
        <circle cx="17.4" cy="19.6" r="0.4" fill="#FFFFFF" />
        <circle cx="23.4" cy="19.6" r="0.4" fill="#FFFFFF" />
        <path d="M18 24 Q20 26 22 24" stroke="#881337" strokeWidth="1.2" strokeLinecap="round" />
        <circle cx="14" cy="22" r="1.5" fill="#FB7185" opacity="0.6" />
        <circle cx="26" cy="22" r="1.5" fill="#FB7185" opacity="0.6" />
        <path d="M14 30 Q20 28 26 30 L28 40 L12 40 Z" fill="#FBBF24" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <circle cx="32" cy="32" r="31" fill="#FFF6E8" stroke="#F3D7A1" strokeWidth="2" />
      <path d="M14 58c2-10 8-14 18-14s16 4 18 14" fill="#E25B6A" />
      <path d="M24 50h16l2 10H22l2-10Z" fill="#FFF8EE" />
      <circle cx="32" cy="28" r="13" fill="#C4845A" />
      <path d="M19 27c2-10 8-16 13-16s11 6 13 16c-3-3-8-5-13-5s-10 2-13 5Z" fill="#3A241C" />
      <circle cx="32" cy="16" r="5" fill="#3A241C" />
      <circle cx="40" cy="18" r="4" fill="#3A241C" />
      <circle cx="27" cy="29" r="1.7" fill="#1A120E" />
      <circle cx="37" cy="29" r="1.7" fill="#1A120E" />
      <circle cx="27.6" cy="28.4" r="0.5" fill="#FFFFFF" />
      <circle cx="37.6" cy="28.4" r="0.5" fill="#FFFFFF" />
      <circle cx="32" cy="25" r="1.2" fill="#D61F3A" />
      <path d="M28 34c1.4 1.6 2.6 2.2 4 2.2s2.6-.6 4-2.2" stroke="#9F1239" strokeWidth="1.4" strokeLinecap="round" />
      <circle cx="23" cy="32" r="2" fill="#E8888A" opacity="0.55" />
      <circle cx="41" cy="32" r="2" fill="#E8888A" opacity="0.55" />
      <circle cx="20" cy="30" r="1.4" fill="#E7B84A" />
      <circle cx="44" cy="30" r="1.4" fill="#E7B84A" />
    </svg>
  );
}

export function GameScreen({ webglAvailable, reducedMotion }: Props) {
  const chapterId = useGameStore((state) => state.chapterId);
  const status = useGameStore((state) => state.status);
  const completedItemIds = useGameStore((state) => state.completedItemIds);
  const selectedItemId = useGameStore((state) => state.selectedItemId);
  const sortedDestinations = useGameStore((state) => state.sortedDestinations);
  const selectItem = useGameStore((state) => state.selectItem);
  const submitDestination = useGameStore((state) => state.submitDestination);
  const closeFeedback = useGameStore((state) => state.closeFeedback);
  const goNext = useGameStore((state) => state.goNext);
  const feedback = useGameStore((state) => state.feedback);
  const settings = useGameStore((state) => state.settings);
  const narration = useSyncExternalStore(narrationPlayer.subscribe, narrationPlayer.getSnapshot);
  const language = settings.language;
  const modal = modalLabels[language];
  const hindi = chapterId === 'kitchen' && language === 'hi';
  const [introIndex, setIntroIndex] = useState(0);
  const [menuOpen, setMenuOpen] = useState(!webglAvailable);
  const [hoveredBinId, setHoveredBinId] = useState<string | undefined>();
  const [hoveredItemName, setHoveredItemName] = useState<string | undefined>();
  const [confettiActive, setConfettiActive] = useState(false);
  const [sceneReady, setSceneReady] = useState(false);
  const chapter = getChapter(chapterId);
  const previousNarrationContext = useRef<{ chapterId: string; status: string; language: string } | undefined>(undefined);
  const [trackedChapterId, setTrackedChapterId] = useState(chapterId);

  if (trackedChapterId !== chapterId) {
    setTrackedChapterId(chapterId);
    setIntroIndex(0);
    setMenuOpen(!webglAvailable);
    setConfettiActive(false);
    setHoveredItemName(undefined);
    setHoveredBinId(undefined);
  }

  useEffect(() => {
    setMenuOpen(!webglAvailable);
    return () => audioController.stopSpeech(true);
  }, [webglAvailable]);

  useEffect(() => {
    if (!chapter) return;
    // StrictMode replays mount effects. Do not submit a take that its immediate
    // cleanup will cancel before Chrome has even started the native voice.
    return afterEffectSettles(() => {
      const previous = previousNarrationContext.current;
      previousNarrationContext.current = { chapterId, status, language };
      const currentSettings = useGameStore.getState().settings;
      const changedChapter = previous?.chapterId !== chapterId;
      const changedLanguage = previous?.language !== language;
      if (changedChapter) audioController.stopSpeech(true);
      if (status === 'intro') {
        audioController.say(introLine(chapter, introIndex, language), currentSettings, true);
      } else if (status === 'chapterComplete') {
        audioController.say(completionLine(chapter, language), currentSettings, true);
      } else if (changedChapter || previous?.status === 'intro') {
        audioController.say(instructionLine(chapter, language), currentSettings, true);
      } else if (changedLanguage) {
        // A language change cancels the old take; wait for the next child action.
        audioController.stopSpeech(true);
      }
    });
  }, [chapter, chapterId, introIndex, status, language]);

  useEffect(() => {
    audioController.setAmbience(useGameStore.getState().settings);
    return () => audioController.stopAmbience();
  }, [settings.ambience, settings.ambienceVolume]);

  useEffect(() => {
    if (status === 'chapterComplete') {
      audioController.complete(useGameStore.getState().settings);
      setConfettiActive(true);
      const timer = window.setTimeout(() => setConfettiActive(false), 2400);
      return () => clearTimeout(timer);
    }
  }, [chapterId, status]);

  // Auto-dismiss top-right feedback toast after 4 seconds so player is never blocked
  useEffect(() => {
    if (feedback && status !== 'chapterComplete') {
      const timer = window.setTimeout(() => {
        closeFeedback();
      }, 4000);
      return () => clearTimeout(timer);
    }
  }, [feedback, status, closeFeedback]);

  const chapterDestinations = useMemo(
    () => destinations.filter((destination) => chapter?.destinationIds.includes(destination.id)),
    [chapter],
  );

  if (!chapter) return null;

  const round = getSortingRound(chapter, completedItemIds);
  const items = round.itemIds.map((itemId) => getWasteItem(itemId)).filter(Boolean);
  const progressText = `${completedItemIds.length} of ${chapter.itemIds.length}`;
  const selectedItem = selectedItemId ? getWasteItem(selectedItemId) : undefined;
  const hoveredBin = chapterDestinations.find((bin) => bin.id === hoveredBinId);
  const showBinGuide = status === 'playing' && !selectedItemId && !feedback && !menuOpen && !hoveredItemName;
  const selectedLine = selectedItem
    ? itemNarration(selectedItem, 'selection', language)
    : instructionLine(chapter, language);
  const currentLine = narration.line ?? selectedLine;
  const caption = currentLine.text;
  const feedbackItem = feedback ? getWasteItem(feedback.itemId) : undefined;
  const translatedFeedback = feedback && feedbackItem
    ? itemNarration(feedbackItem, feedback.correct ? 'correct' : 'retry', language).text
    : feedback?.message;
  const sayItem = (id: string, kind: 'name' | 'hint' | 'handling') => {
    const item = getWasteItem(id);
    if (!item) return;
    if (kind === 'name') {
      audioController.say(itemNarration(item, 'selection', language), settings, true);
    } else if (chapter.id === 'kitchen') {
      audioController.say({ ...chapterOneLine(`ch1.item.${id}.${kind}`, language), ...(language === 'en' ? { source: 'speech' as const } : {}) }, settings, true);
    } else if (language === 'hi') {
      audioController.say(itemNarration(item, 'selection', language), settings, true);
    } else {
      audioController.speak(item.hint, settings, 'instruction');
    }
  };

  const submit = (itemId: string, destinationId: string) => {
    const result = submitDestination(itemId, destinationId);
    if (result.correct) {
      // Crackers celebratory pops and sparkle chimes!
      audioController.success(settings);
      setConfettiActive(true);
      window.setTimeout(() => setConfettiActive(false), 1500);
    } else {
      audioController.retry(settings);
    }
    // Completion replaces the final result. Stop selection immediately, before
    // React's completion effect runs, so it cannot continue across the drop.
    audioController.stopSpeech();
    const item = getWasteItem(itemId);
    if (item && useGameStore.getState().status !== 'chapterComplete') {
      audioController.say(itemNarration(item, result.correct ? 'correct' : 'retry', language), settings, true);
    }
  };

  const handleSelectItem = (itemId?: string) => {
    setHoveredBinId(undefined);
    if (itemId && itemId !== selectedItemId && !completedItemIds.includes(itemId)) {
      audioController.selection(settings);
      sayItem(itemId, 'name');
    }
    if (!itemId) audioController.stopSpeech();
    selectItem(itemId);
  };

  return (
    <section className={`play-layout ${webglAvailable ? '' : 'fallback-layout'}`} lang={hindi ? 'hi' : 'en'}>
      <ConfettiBurst active={confettiActive} />

      <div className="game-view" onPointerLeave={() => setHoveredBinId(undefined)} aria-label={`${chapter.title} 3D scene`}>
        {webglAvailable ? (
          <GameScene
            chapter={chapter}
            onItemSelect={handleSelectItem}
            onDestination={submit}
            onItemHover={setHoveredItemName}
            onBinHover={setHoveredBinId}
            reducedMotion={reducedMotion}
            sortedDestinations={sortedDestinations}
            onReady={() => setSceneReady(true)}
          />
        ) : (
          <div className="webgl-fallback">
            <h2>Simplified sorting mode</h2>
            <p>Your browser did not provide WebGL, so this chapter is available as accessible controls.</p>
          </div>
        )}
        {webglAvailable && !sceneReady && (
          <div className="scene-loading" role="status">
            Setting the scene…
          </div>
        )}
      </div>

      {/* Floating Objective Pill at Top Center */}
      <div className="progress-pill" aria-label={`${chapter.title}, ${progressText} sorted`}>
        <span>{chapter.title}</span>
        <strong>{progressText} sorted</strong>
        <small aria-live="polite">Round {round.index + 1} of {round.total} · Sort this round to continue</small>
      </div>

      {/* Item Hover Name Indicator */}
      {hoveredItemName && !completedItemIds.some((id) => getWasteItem(id)?.displayName === hoveredItemName) && !selectedItemId && status === 'playing' && (
        <div className="hover-item-tooltip" aria-live="polite">
          <span className="tooltip-icon">👉</span>
          <span>Pick up: <strong>{hoveredItemName}</strong></span>
        </div>
      )}

      {showBinGuide && hoveredBin && <BinGuide bin={hoveredBin} />}

      {/* Chapter Intro Card */}
      {status === 'intro' && (
        <section className="intro-card" lang={language} role="dialog" aria-modal="false" aria-labelledby="chapter-intro-title">
          <p className="eyebrow">{modal.chapter} {chapter.order}</p>
          <h1 id="chapter-intro-title">{chapterTitle(chapter, language)}</h1>
          <p>{introLine(chapter, introIndex, language).text}</p>
          <NarrationStatus />
          <div className="progress-track" aria-label={language === 'hi' ? `${modal.progress}: कुल ${chapter.itemIds.length} में से ${completedItemIds.length}` : `${modal.progress}: ${progressText}`}>
            <span style={{ width: `${(completedItemIds.length / chapter.itemIds.length) * 100}%` }} />
          </div>
          <div className="button-row">
            <button
              type="button"
              className="secondary-button"
              onClick={() => {
                audioController.say(introLine(chapter, introIndex, language), settings, true);
              }}
            >
              {modal.replay}
            </button>
            <button
              type="button"
              className="primary-button"
              onClick={() => {
                audioController.unlock();
                audioController.stopSpeech();
                if (introIndex < chapter.intro.length - 1) {
                  setIntroIndex((current) => current + 1);
                } else {
                  useGameStore.setState({ status: 'playing' });
                }
              }}
            >
              {introIndex < chapter.intro.length - 1 ? modal.next : modal.start}
            </button>
          </div>
        </section>
      )}

      {/* Bottom Dialogue Bubble - Frosted Glass & Compact */}
      {status !== 'intro' && (
        <section className="bottom-dialogue" aria-live="polite">
          <div className="portrait" aria-hidden="true">
            <Avatar isJyoti={chapter.id !== 'school' || Boolean(selectedItem)} />
          </div>
          <div className="dialogue-text">
            <strong>{hindi ? 'ज्योति' : chapter.id === 'school' && !selectedItem ? 'Teacher' : 'Jyoti'}</strong>
            <p lang={currentLine.language}>{caption}</p>
            <NarrationStatus />
          </div>
          <div className="dialogue-actions">
            <button
              type="button"
              className="secondary-button compact-button"
              onClick={() => selectedItem && sayItem(selectedItem.id, 'hint')}
              disabled={!selectedItem}
            >
              {hindi ? 'संकेत' : 'Hint'}
            </button>
            <button
              type="button"
              className="secondary-button compact-button"
              onClick={() => audioController.say(currentLine, settings, true)}
            >
              {hindi ? 'फिर सुनें' : 'Replay'}
            </button>
            <button
              type="button"
              className="secondary-button compact-button"
              onClick={() => audioController.stopSpeech()}
            >
              {hindi ? 'रोकें' : 'Stop'}
            </button>
            <button
              type="button"
              className="primary-button compact-button sort-menu-button"
              onClick={() => setMenuOpen((current) => !current)}
            >
              {menuOpen ? (hindi ? 'मेन्यू छिपाएँ' : 'Hide menu') : (hindi ? 'छाँटने का मेन्यू' : 'Sort menu')}
            </button>
          </div>
        </section>
      )}

      {/* Accessible Menu Drawer */}
      {status !== 'intro' && menuOpen && (
        <aside className="accessible-menu" aria-label="Accessible bin sorting controls">
          <div className="objective-panel">
            <h2>{chapter.title}</h2>
            <p>{instructionLine(chapter, language).text}</p>
            {chapter.teacherLine && <blockquote>{chapter.teacherLine}</blockquote>}
            <div className="progress-track" aria-label={language === 'hi' ? `${modal.progress}: कुल ${chapter.itemIds.length} में से ${completedItemIds.length}` : `${modal.progress}: ${progressText}`}>
              <span style={{ width: `${(completedItemIds.length / chapter.itemIds.length) * 100}%` }} />
            </div>
          </div>
          <div className="sort-controls">
            <h2>Round {round.index + 1} of {round.total}</h2>
            <p className="round-instruction">Choose an item, read its handling tip, then choose a bin. The next round appears when this one is sorted.</p>
            <div className="item-list">
              {items.map((item) => {
                if (!item) return null;
                const done = completedItemIds.includes(item.id);
                const destinationLabel = done ? chapterDestinations.find((destination) => destination.id === sortedDestinations[item.id])?.shortLabel : undefined;
                return (
                  <button
                    type="button"
                    className={`item-button ${selectedItemId === item.id ? 'selected' : ''}`}
                    key={item.id}
                    disabled={done}
                    onClick={() => handleSelectItem(item.id)}
                    >
                      <span>{chapter.id === 'kitchen' ? chapterOneItemName(item.id, language) : item.displayName}</span>
                      {item.preparation && !done && (
                        <small className="item-requirement">{getPreparationLabel(item.preparation)}</small>
                      )}
                      <small>{done ? `Sorted to ${destinationLabel ?? 'a bin'}` : 'Tap for hint or choose a bin'}</small>
                  </button>
                );
              })}
            </div>

            <h2>Choose bin</h2>
            <div className="destination-list">
              {chapterDestinations.map((destination) => (
                <button
                  type="button"
                  className="destination-button"
                  key={destination.id}
                  style={{ borderColor: destination.color }}
                  disabled={!selectedItemId}
                  onClick={() => selectedItemId && submit(selectedItemId, destination.id)}
                >
                  <b style={{ background: destination.color, color: destination.textColor }}>{destination.symbol}</b>
                  <span>{hindi ? (destination.id === 'wet-bin' ? 'गीला कचरा' : 'सूखा कचरा') : destination.label}</span>
                </button>
              ))}
            </div>
          </div>
        </aside>
      )}

      {/* Non-blocking Top-Right Toast Notification */}
      {feedback && status !== 'chapterComplete' && (
        <div
          className={`feedback-toast toast-top-right ${feedback.correct ? 'toast-success' : 'toast-retry'}`}
          role="status"
        >
          <div className="toast-badge">
            {feedback.correct ? '🎉' : '💡'}
          </div>
          <div className="toast-message">
            <strong>{hindi ? (feedback.correct ? 'शाबाश!' : 'फिर कोशिश करें') : feedback.title}</strong>
            <p>{translatedFeedback}</p>
          </div>
          <button
            type="button"
            className="toast-dismiss-pill"
            onClick={() => closeFeedback()}
            aria-label="Dismiss message"
          >
            ✕
          </button>
        </div>
      )}

      {/* Chapter Completion Modal */}
      {status === 'chapterComplete' && (
        <div className="feedback-toast chapter-complete" lang={language} role="status">
          <div className="celebration-badge">🏆</div>
          <h2>{modal.complete}</h2>
          <p>{completionLine(chapter, language).text}</p>
          <div className="button-row">
            <button
              type="button"
              className="secondary-button"
              onClick={() => {
                audioController.stopSpeech();
                setIntroIndex(0);
                useGameStore.getState().replayChapter(chapter.id);
              }}
            >
              {modal.restart}
            </button>
            <button
              type="button"
              className="primary-button"
              onClick={() => {
                audioController.stopSpeech();
                goNext();
              }}
            >
              {modal.continue}
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
