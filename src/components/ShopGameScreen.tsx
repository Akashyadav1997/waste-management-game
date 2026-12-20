import { Component, Suspense, lazy, useEffect, useRef, type ReactNode } from 'react';
import { getChapter } from '../data/chapters';
import { shopItems, shopBins } from '../data/shop/catalogue';
import { getSortingRound } from '../game/rounds';
import { useGameStore } from '../state/gameStore';
import { audioController } from '../game/audio';
import { afterEffectSettles } from '../game/afterEffectSettles';
import { shopBinName, shopHandlingText, shopItemLine, shopItemName, shopSceneLine } from '../game/shopNarration';
import { chapterTitle } from '../game/chapterDialogue';
import { ShopBinArt, ShopItemArt } from './ShopItemArt';
import { ShopBackdrop, JyotiShopGuide } from './ShopBackdrop';
import { NarrationStatus } from './NarrationStatus';
import { ConfettiBurst } from './ConfettiBurst';
import './shop-game.css';

const ShopScene = lazy(() => import('./three/ShopScene'));
class SceneBoundary extends Component<{ children: ReactNode; fallback: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() { return this.state.failed ? this.props.fallback : this.props.children; }
}

export function ShopGameScreen({ webglAvailable = false }: { webglAvailable?: boolean }) {
  const state = useGameStore();
  const chapter = getChapter(state.chapterId)!;
  const { language } = state.settings;
  const hi = language === 'hi';
  const round = getSortingRound(chapter, state.completedItemIds);
  const selected = shopItems.find(item => item.id === state.selectedItemId);
  const feedbackItem = shopItems.find(item => item.id === state.feedback?.itemId);
  const complete = state.status === 'chapterComplete';
  const bins = shopBins.filter(bin => chapter.destinationIds.includes(bin.id));
  const progress = state.completedItemIds.length;
  const completionHeading = useRef<HTMLHeadingElement>(null);
  const line = complete ? shopSceneLine(chapter, language, true)
    : selected ? shopItemLine(selected, 'selection', language)
    : feedbackItem ? shopItemLine(feedbackItem, state.feedback?.correct ? 'correct' : 'retry', language)
    : shopSceneLine(chapter, language);

  useEffect(() => {
    const cancel = afterEffectSettles(() => {
      const current = useGameStore.getState();
      const item = shopItems.find(item => item.id === current.selectedItemId);
      audioController.say(item ? shopItemLine(item, 'selection', language) : shopSceneLine(chapter, language, complete), current.settings, true);
      if (complete) completionHeading.current?.focus();
    });
    return () => { cancel(); audioController.stopSpeech(true); };
  }, [chapter, language, complete]);
  useEffect(() => {
    audioController.setAmbience(useGameStore.getState().settings, chapter.id);
    return () => audioController.stopAmbience();
  }, [chapter.id, state.settings.ambience, state.settings.ambienceVolume]);

  const choose = (id?: string) => {
    const current = useGameStore.getState();
    if (current.status !== 'playing') return;
    audioController.unlock();
    state.selectItem(id);
    const item = shopItems.find(item => item.id === id);
    if (item) {
      audioController.selection(current.settings);
      audioController.say(shopItemLine(item, 'selection', language), current.settings, true);
    } else audioController.stopSpeech();
  };
  const sort = (itemId: string | undefined, binId: string) => {
    if (!itemId || complete || state.completedItemIds.includes(itemId) || !round.itemIds.includes(itemId)) return;
    const item = shopItems.find(item => item.id === itemId)!;
    audioController.unlock();
    const feedback = state.submitDestination(itemId, binId);
    const next = useGameStore.getState();
    if (next.status === 'chapterComplete') audioController.complete(next.settings);
    else {
      if (feedback.correct) audioController.success(next.settings);
      else audioController.retry(next.settings);
      audioController.say(shopItemLine(item, feedback.correct ? 'correct' : 'retry', language), next.settings, true);
    }
  };
  const renderItem = (item: typeof shopItems[number], art?: ReactNode) => <button type="button" className={`shop-item scene-target ${selected?.id === item.id ? 'selected' : ''}`} aria-label={`${hi ? 'चुनें' : 'Select'} ${shopItemName(item, language)}`} aria-pressed={selected?.id === item.id} disabled={complete} draggable={!complete}
    onDragStart={event => { choose(item.id); event.dataTransfer.setData('text/plain', item.id); event.dataTransfer.effectAllowed = 'move'; }} onClick={() => choose(selected?.id === item.id ? undefined : item.id)}>
    {art}<span className="scene-item-label">{shopItemName(item, language)}</span>
  </button>;
  const renderBin = (id: string, art?: ReactNode) => <button type="button" className={`shop-bin scene-target ${selected ? 'ready' : ''} ${state.feedback?.correct && state.feedback.destinationId === id ? 'celebrate' : ''}`} aria-label={`${hi ? 'यहाँ छाँटें' : 'Sort into'} ${shopBinName(id, language)}`} disabled={complete}
    onClick={() => sort(selected?.id, id)} onDragOver={event => { event.preventDefault(); event.dataTransfer.dropEffect = 'move'; }} onDrop={event => { event.preventDefault(); sort(event.dataTransfer.getData('text/plain'), id); }}>
    {art}<span className="scene-bin-label">{shopBinName(id, language)}</span>
  </button>;
  const fallback = <div className="shop-flat-scene"><ShopBackdrop salon={chapter.id === 'salon'} /><div className="shop-flat-bins">{bins.map(bin => <div key={bin.id}>{renderBin(bin.id, <ShopBinArt color={bin.color} symbol={bin.symbol} />)}</div>)}</div><div className="shop-flat-table">{round.itemIds.map(id => {
    const item = shopItems.find(item => item.id === id)!;
    return <div key={id}>{!state.completedItemIds.includes(id) && renderItem(item, <ShopItemArt name={item.name} />)}</div>;
  })}</div></div>;
  return <section className={`shop-game ${chapter.id} ${state.settings.reducedMotion ? 'reduce-motion' : ''}`} aria-labelledby="shop-game-title" lang={language}>
    <header className="shop-game-header">
      <div><span className="eyebrow">{hi ? 'अध्याय ०२ · ज्योति के साथ' : 'CHAPTER 02 · WITH JYOTI'}</span><h1 id="shop-game-title">{chapterTitle(chapter, language)}</h1></div>
      <div className="shop-header-actions"><button type="button" className="shop-music-button" aria-pressed={state.settings.ambience} onClick={() => { audioController.unlock(); state.updateSettings({ ambience: !state.settings.ambience }); }}><span aria-hidden="true">♫</span> {hi ? state.settings.ambience ? 'संगीत बंद करें' : 'संगीत चालू करें' : state.settings.ambience ? 'Music on' : 'Music off'}</button><div className="shop-score"><span aria-hidden="true">★</span><strong>{progress * 10}</strong><small>{hi ? 'अंक' : 'POINTS'}</small></div></div>
    </header>
    <div className="shop-progress"><span>{progress} / {chapter.itemIds.length} {hi ? 'छाँटे गए' : 'sorted'}</span><progress value={progress} max={chapter.itemIds.length} aria-label={hi ? 'छाँटी गई चीज़ें' : 'Items sorted'} /><span>{hi ? 'दौर' : 'Round'} {round.index + 1} / {round.total}</span></div>
    <div className="shop-stage-instruction">{hi ? 'एक चीज़ उठाएँ, फिर उसका डिब्बा चुनें' : 'Pick something up. Find its bin.'}<small>{hi ? 'टैप करें या खींचकर डालें' : 'Tap to choose · Drag to sort'}</small></div>
    <div className="shop-stage">
      {webglAvailable ? <SceneBoundary fallback={fallback}><Suspense fallback={fallback}><ShopScene salon={chapter.id === 'salon'} items={round.itemIds.map(id => shopItems.find(item => item.id === id)!)} bins={bins} selectedId={selected?.id} sortedIds={state.completedItemIds} reducedMotion={state.settings.reducedMotion} lowQuality={state.settings.lowQuality} renderItem={renderItem} renderBin={renderBin} /></Suspense></SceneBoundary> : fallback}
    </div>
    <aside className="shop-guide-panel" aria-label={hi ? 'ज्योति की मदद' : 'Jyoti’s guidance'}>
      <div className="shop-guide-portrait"><JyotiShopGuide /><strong>{hi ? 'ज्योति' : 'Jyoti'}</strong></div>
      <div className="shop-guide-copy"><div className={`shop-feedback ${state.feedback?.correct && !selected ? 'correct' : ''}`} role="status" aria-live="polite" aria-atomic="true"><p>{line.text}</p></div><NarrationStatus />
        {selected && <details className="shop-inspector"><summary>{hi ? 'इस चीज़ को कैसे संभालें' : 'How to handle this item'}</summary><p>{shopHandlingText(selected, language)}</p></details>}
      </div>
      <div className="shop-guide-actions"><button type="button" className="shop-listen-button" onClick={() => { audioController.unlock(); audioController.say(line, useGameStore.getState().settings, true); }}><span aria-hidden="true">◖))</span> {hi ? 'फिर से सुनें' : 'Listen again'}</button>{selected && <button type="button" className="secondary-button" onClick={() => choose(undefined)}>{hi ? 'चयन हटाएँ' : 'Deselect'}</button>}</div>
    </aside>
    {complete && <><ConfettiBurst active={!state.settings.reducedMotion} /><section className="shop-complete" role="region" aria-labelledby="shop-complete-title"><span aria-hidden="true">★</span><h2 ref={completionHeading} tabIndex={-1} id="shop-complete-title">{hi ? 'अध्याय पूरा हुआ!' : 'Chapter complete!'}</h2><p>{line.text}</p><button type="button" className="primary-button" onClick={state.goNext}>{hi ? 'मेरी उपलब्धि देखें' : 'See my achievement'}</button><button type="button" className="secondary-button" onClick={() => state.replayChapter(chapter.id)}>{hi ? 'अध्याय फिर खेलें' : 'Replay chapter'}</button></section></>}
    {selected && <div className="mobile-sort-actions" aria-label="Quick sorting controls"><span>{hi ? 'छाँटें' : 'Sort'}: <strong>{shopItemName(selected, language)}</strong></span><div>{bins.map(bin => <button type="button" key={bin.id} aria-label={`${hi ? 'चुनी गई चीज़ के लिए' : 'Choose'} ${shopBinName(bin.id, language)}${hi ? '' : ' for selected item'}`} onClick={() => sort(selected.id, bin.id)}><i style={{ background: bin.color }} aria-hidden="true">{bin.symbol}</i>{shopBinName(bin.id, language)}</button>)}</div></div>}
    <details className="shop-source"><summary>{hi ? 'इस छँटाई गाइड के बारे में' : 'About this sorting guide'}</summary><p>{hi ? 'चीज़ें और संग्रह स्थान दी गई एक्सेल सूची पर आधारित हैं। असल कचरे के लिए स्थानीय संग्रह व्यवस्था का पालन करें।' : 'Items and collection points follow the supplied Waste segregation list.xlsx. Follow your local collection arrangements for actual disposal.'}</p></details>
  </section>;
}
