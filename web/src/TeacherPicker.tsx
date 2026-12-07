import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { Link } from 'react-router-dom';
import type { ClassInput, Teacher } from '../../shared/school';
import { useRecords } from './api';

export function TeacherPicker({ draft, onChange, error }: {
  draft: ClassInput; onChange: (email: string) => void; error?: string;
}) {
  const available = useRecords<Teacher>('teachers?availableForClass=true');
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const selected = available.items?.find(t => t.email === draft.teacherEmail);
  const empty = available.items?.length === 0;
  useEffect(() => {
    if (!open) return;
    function outside(event: PointerEvent) {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    }
    document.addEventListener('pointerdown', outside);
    return () => document.removeEventListener('pointerdown', outside);
  }, [open]);
  function keyboard(event: KeyboardEvent) {
    if (event.key === 'Escape' && open) {
      setOpen(false);
      trigger.current?.focus();
    }
    if (!['ArrowDown', 'ArrowUp'].includes(event.key)) return;
    event.preventDefault();
    setOpen(true);
    const direction = event.key === 'ArrowDown' ? 1 : -1;
    requestAnimationFrame(() => {
      const options = Array.from(root.current?.querySelectorAll<HTMLElement>('.choices button, .choices a') ?? []);
      if (!options.length) return;
      const current = options.indexOf(document.activeElement as HTMLElement);
      const next = current < 0 ? (direction > 0 ? 0 : options.length - 1) : (current + direction + options.length) % options.length;
      options[next].focus();
    });
  }
  return <div className="picker" ref={root} onKeyDown={keyboard}
    onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false); }}>
    <button id="teacherEmail" ref={trigger} type="button" className={'select-trigger' + (!selected ? ' placeholder' : '')}
      aria-expanded={open} aria-controls={open ? 'teacher-choices' : undefined} aria-invalid={Boolean(error)}
      aria-describedby={error ? 'teacherEmail-error' : undefined} onClick={() => setOpen(!open)}>
      {selected?.name ?? 'Assign a form teacher'}<span className="chevron" aria-hidden="true" />
    </button>
    {open && <div className="choices" id="teacher-choices">
      {available.error ? <div className="choice-note" role="alert">{available.error} <button type="button" onClick={available.retry}>Retry</button></div>
        : !available.items ? <div className="choice-note" role="status">Loading teachers…</div>
        : empty ? <EmptyChoices draft={draft} />
        : available.items.map(t => <button type="button" key={t.email} onClick={() => {
          onChange(t.email); setOpen(false); trigger.current?.focus();
        }}>{t.name}{available.items?.some(other => other.email !== t.email && other.name === t.name) && <small>{t.email}</small>}</button>)}
    </div>}
  </div>;
}

function EmptyChoices({ draft }: { draft: ClassInput }) {
  const all = useRecords<Teacher>('teachers');
  return <div className="choice-note">
    {all.error ? <span role="alert">{all.error} <button type="button" onClick={all.retry}>Retry</button></span>
      : <span>{!all.items ? 'Loading teachers…' : all.items.length ? 'No form teachers available.' : 'No existing teachers.'}</span>}
    <Link to="/teachers/new" state={{ classDraft: draft }}>Add a teacher</Link>
  </div>;
}
