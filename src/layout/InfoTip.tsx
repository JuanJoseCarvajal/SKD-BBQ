import { useState, type ReactNode } from 'react';
import { Info } from 'lucide-react';
import { Button, Icon, InlineAlert, Popover } from '@arkansds/react';
import s from './InfoTip.module.css';

/**
 * Site-wide "info" rule (docs/CONTENT-RULES.md): explanatory text sits behind an info icon next to the heading it
 * explains, instead of under it. Composition of ArkansDS Popover + Button + Icon (a toggletip: it opens on press, so it
 * works on touch and with a keyboard). A dedicated DS toggletip is requested as DSR-34.
 */
export function InfoTip({ label, title, closeLabel, children }: { label: string; title: string; closeLabel: string; children: ReactNode }) {
  return (
    <Popover title={title} closeLabel={closeLabel} placement="bottom"
      trigger={<Button variant="secondary" size="sm" aria-label={label}><Icon icon={Info} size="sm" /></Button>}>
      <div className={s.body}>{children}</div>
    </Popover>
  );
}

/** A heading with its InfoTip on the same line. */
export function InfoHeading({ children, tip }: { children: ReactNode; tip?: ReactNode }) {
  return <div className={s.heading}>{children}{tip}</div>;
}

const seenKey = (id: string) => `skd.seen.${id}`;
function seen(id: string): boolean {
  try { return window.localStorage.getItem(seenKey(id)) === '1'; } catch { return false; }
}

/**
 * First-visit rule: the blue info message shows once, under the page title, until it is dismissed. After that the same
 * text stays one press away in the page title's InfoTip, so safety and integrity notes are never lost.
 */
export function FirstVisitNote({ id, title, dismissLabel, children }: { id: string; title: string; dismissLabel: string; children: ReactNode }) {
  const [open, setOpen] = useState(() => !seen(id));
  if (!open) return null;
  return (
    <InlineAlert status="info" title={title}>
      <span className={s.note}>
        <span>{children}</span>
        <Button variant="secondary" size="sm" onClick={() => {
          try { window.localStorage.setItem(seenKey(id), '1'); } catch { /* private mode: hide for this visit only */ }
          setOpen(false);
        }}>{dismissLabel}</Button>
      </span>
    </InlineAlert>
  );
}
