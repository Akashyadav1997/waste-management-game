import { audioController } from '../game/audio';
import { useEffect, useRef } from 'react';
import { useGameStore } from '../state/gameStore';
import { getChapter } from '../data/chapters';

export function ChapterVideoModal({ programme = false }: { programme?: boolean }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const id = useGameStore(state => state.chapterId);
  const advance = useGameStore(state => programme ? state.dismissProgrammeVideo : state.dismissVideo);
  const dismiss = () => { audioController.unlock(); advance(); };
  const chapter = getChapter(id)!;
  useEffect(() => { dialog.current?.showModal(); }, []);
  return <dialog className="chapter-video-modal" ref={dialog} aria-labelledby="video-title" onCancel={event => { event.preventDefault(); dismiss(); }}>
    <div className="video-placeholder" aria-hidden="true"><span>▶</span><small>{programme ? 'WELCOME · INTRODUCTION' : `CHAPTER ${chapter.order} · INTRODUCTION`}</small></div>
    <div className="video-modal-copy"><span className="eyebrow">Before we begin</span><h1 id="video-title">Video is unavailable as of now.</h1><p>{programme ? 'Your registration is saved. The programme introduction video is coming later. Skip the video to start your kitchen adventure.' : <>The introduction video for <strong>{chapter.title}</strong> is coming later. You can start the chapter now.</>}</p>
    <button autoFocus type="button" className="primary-button" onClick={dismiss}>Skip video and start</button>
    <button type="button" className="secondary-button" onClick={() => useGameStore.getState().openTitle()}>Back to home</button></div>
  </dialog>;
}
