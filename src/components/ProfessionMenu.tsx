import { useEffect, useId, useLayoutEffect, useRef, useState, type KeyboardEvent } from 'react';
import { professions } from '../registration/model';
import { shopTypes, type LearningProfile } from '../data/shop/catalogue';
import './profession-menu.css';

type Props = LearningProfile & { disabled?: boolean; onChange: (profile: LearningProfile) => void };
export function ProfessionMenu({ profession, subcategory, disabled, onChange }: Props) {
  const [open, setOpen] = useState(false);
  const [shopsOpen, setShopsOpen] = useState(false);
  const [placement, setPlacement] = useState({ left: 0, top: 0, height: 360 });
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const shopTrigger = useRef<HTMLButtonElement>(null);
  const mainMenu = useRef<HTMLDivElement>(null);
  const shopMenu = useRef<HTMLDivElement>(null);
  const focusShop = useRef(false);
  const returnToShop = useRef(false);
  const search = useRef({ text: '', time: 0 });
  const id = useId();
  const focus = (element?: HTMLElement | null) => {
    element?.focus({ preventScroll: true });
    element?.scrollIntoView?.({ block: 'nearest', inline: 'nearest' });
  };
  const close = (restore = true) => {
    setOpen(false); setShopsOpen(false);
    if (restore) trigger.current?.focus({ preventScroll: true });
  };
  const hideShops = () => { returnToShop.current = true; setShopsOpen(false); };
  const choose = (profile: LearningProfile) => { onChange(profile); close(); };
  const showShops = (keyboard = false) => {
    focusShop.current = keyboard;
    setShopsOpen(true);
    if (keyboard && shopsOpen) focus(shopMenu.current?.querySelector<HTMLButtonElement>('[role="menuitemradio"]'));
  };
  useLayoutEffect(() => {
    if (!open) return;
    const place = () => {
      const rect = trigger.current!.getBoundingClientRect();
      const viewport = window.visualViewport;
      const width = viewport?.width ?? window.innerWidth;
      const height = viewport?.height ?? window.innerHeight;
      const below = height - rect.bottom - 12;
      const above = rect.top - 12;
      const available = below >= 220 || below >= above ? below : above;
      const menuHeight = Math.max(120, Math.min(360, available));
      setPlacement({ left: Math.max(12, Math.min(rect.left, width - (width <= 640 ? width - 24 : 550) - 12)), top: below >= 220 || below >= above ? rect.bottom + 6 : Math.max(12, rect.top - menuHeight - 6), height: menuHeight });
    };
    place();
    const reposition = (event: Event) => {
      // Scrolling either menu should not reposition or close the cascade.
      if (event.target instanceof Element && event.target.closest('.profession-cascade')) return;
      place();
    };
    window.addEventListener('resize', place);
    window.addEventListener('scroll', reposition, true);
    window.visualViewport?.addEventListener('resize', place);
    return () => { window.removeEventListener('resize', place); window.removeEventListener('scroll', reposition, true); window.visualViewport?.removeEventListener('resize', place); };
  }, [open]);
  useLayoutEffect(() => {
    if (!open) return;
    const selected = mainMenu.current?.querySelector<HTMLButtonElement>('[aria-checked="true"]');
    focus(profession === 'Shopkeeper' ? shopTrigger.current : selected ?? mainMenu.current?.querySelector<HTMLButtonElement>('[role^="menuitem"]'));
  }, [open, profession]);
  useLayoutEffect(() => {
    if (!shopsOpen && returnToShop.current) {
      focus(shopTrigger.current); returnToShop.current = false;
    }
    if (shopsOpen && focusShop.current) {
      focus(shopMenu.current?.querySelector<HTMLButtonElement>('[aria-checked="true"]') ?? shopMenu.current?.querySelector<HTMLButtonElement>('[role="menuitemradio"]'));
      focusShop.current = false;
    }
  }, [shopsOpen]);
  useEffect(() => {
    if (!open) return;
    const outside = (event: PointerEvent) => { if (!root.current?.contains(event.target as Node)) { setOpen(false); setShopsOpen(false); } };
    document.addEventListener('pointerdown', outside);
    return () => document.removeEventListener('pointerdown', outside);
  }, [open]);
  const keys = (event: KeyboardEvent, shop = false) => {
    const items = Array.from((shop ? shopMenu : mainMenu).current?.querySelectorAll<HTMLButtonElement>('[role^="menuitem"]') ?? []);
    const index = items.indexOf(document.activeElement as HTMLButtonElement);
    if (['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) {
      event.preventDefault(); event.stopPropagation();
      const next = event.key === 'Home' ? 0 : event.key === 'End' ? items.length - 1 : (index + (event.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length;
      focus(items[next]);
    } else if (event.key === 'ArrowRight' && document.activeElement === shopTrigger.current) {
      event.preventDefault(); event.stopPropagation(); showShops(true);
    } else if (event.key === 'ArrowLeft' && shop) {
      event.preventDefault(); event.stopPropagation(); hideShops();
    } else if (event.key === 'Escape') {
      event.preventDefault(); event.stopPropagation();
      if (shopsOpen) { hideShops(); } else close();
    } else if (event.key === 'Tab') {
      close(); // Restore the trigger, then let Tab move to the next form control.
    } else if (event.key.length === 1 && !event.altKey && !event.ctrlKey && !event.metaKey && event.key !== ' ') {
      event.preventDefault();
      const now = Date.now();
      search.current = { text: now - search.current.time > 600 ? event.key.toLowerCase() : search.current.text + event.key.toLowerCase(), time: now };
      const ordered = [...items.slice(index + 1), ...items.slice(0, index + 1)];
      focus(ordered.find(item => item.dataset.name?.toLowerCase().startsWith(search.current.text)));
    }
  };
  return <div className="profession-field" ref={root}>
    <span id={`${id}-label`}>Profession or type of shop</span>
    <button ref={trigger} type="button" className="profession-trigger" disabled={disabled} aria-labelledby={`${id}-label ${id}-value`} aria-haspopup="menu" aria-expanded={open} aria-controls={open ? `${id}-menu` : undefined}
      onClick={() => { if (open) close(); else { setShopsOpen(false); setOpen(true); } }} onKeyDown={event => { if (['ArrowDown', 'ArrowUp'].includes(event.key)) { event.preventDefault(); setOpen(true); } }}>
      <span id={`${id}-value`}>{profession === 'Shopkeeper' ? <><span className="profession-path">Shopkeeper <span aria-hidden="true">›</span></span> {subcategory}</> : profession}</span><span className="profession-chevron" aria-hidden="true">⌄</span>
    </button>
    {open && <div className={`profession-cascade ${shopsOpen ? 'show-shops' : ''}`} style={{ left: placement.left, top: placement.top, maxHeight: placement.height }}>
      <div className="profession-menu-panel profession-main-panel">
        <div className="profession-menu-heading">Choose your profession</div>
        <div ref={mainMenu} role="menu" id={`${id}-menu`} aria-label="Professions" className="profession-menu-list" onKeyDown={event => keys(event)}>
          {professions.map(p => p === 'Shopkeeper' ? <button ref={shopTrigger} key={p} type="button" role="menuitem" tabIndex={-1} data-name={p} aria-haspopup="menu" aria-expanded={shopsOpen} aria-controls={shopsOpen ? `${id}-shops` : undefined} className={shopsOpen ? 'submenu-active' : ''} onPointerEnter={event => { if (event.pointerType === 'mouse') showShops(); }} onClick={() => showShops(true)}>
            <span className="profession-check" aria-hidden="true">{profession === p ? '✓' : ''}</span><span>{p}</span><span className="profession-next" aria-hidden="true">›</span>
          </button> : <button key={p} type="button" role="menuitemradio" tabIndex={-1} data-name={p} aria-checked={profession === p} onPointerEnter={event => { if (event.pointerType === 'mouse') setShopsOpen(false); }} onFocus={() => setShopsOpen(false)} onClick={() => choose({ profession: p, subcategory: '' })}><span className="profession-check" aria-hidden="true">{profession === p ? '✓' : ''}</span><span>{p}</span></button>)}
        </div>
      </div>
      {shopsOpen && <div className="profession-menu-panel profession-shops-panel">
        <div className="profession-menu-heading"><button type="button" className="profession-back" onClick={() => { hideShops(); }}>‹ <span>Professions</span></button><span>Shopkeeper <span aria-hidden="true">›</span> Type of shop</span></div>
        <div ref={shopMenu} role="menu" id={`${id}-shops`} aria-label="Types of shop" className="profession-menu-list" onKeyDown={event => keys(event, true)}>
          {shopTypes.map(type => <button key={type} type="button" role="menuitemradio" tabIndex={-1} data-name={type} aria-checked={profession === 'Shopkeeper' && subcategory === type} onClick={() => choose({ profession: 'Shopkeeper', subcategory: type })}><span className="profession-check" aria-hidden="true">{subcategory === type ? '✓' : ''}</span><span>{type}</span></button>)}
        </div>
      </div>}
    </div>}
  </div>;
}
