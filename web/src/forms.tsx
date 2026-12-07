import { useState, type FormEvent, type ReactNode } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { levels, normalizeEmail, subjects, validateClass, validateTeacher, type ClassInput, type Teacher } from '../../shared/school';
import { ApiError, createRecord, errorMessage } from './api';
import { TeacherPicker } from './TeacherPicker';

function Field({ id, label, error, children }: { id: string; label: string; error?: string; children: ReactNode }) {
  return <div className="field"><label htmlFor={id}>{label}</label>{children}
    {error && <span className="field-error" id={id + '-error'}>{error}</span>}
  </div>;
}

function useFields<T extends Record<keyof T, string>>(initial: T) {
  const [values, setValues] = useState<T>(initial);
  const [errors, setErrors] = useState<Partial<Record<keyof T, string>>>({});
  function update(key: keyof T, value: string) {
    setValues(current => ({ ...current, [key]: value }));
    setErrors(current => ({ ...current, [key]: undefined }));
  }
  function control(key: keyof T & string) {
    return {
      id: key, value: values[key], required: true,
      onChange: (event: { target: { value: string } }) => update(key, event.target.value),
      'aria-invalid': Boolean(errors[key]), 'aria-describedby': errors[key] ? key + '-error' : undefined,
    };
  }
  function showErrors(next: Partial<Record<keyof T, string>>) {
    setErrors(next);
    const first = Object.keys(next)[0];
    if (first) document.getElementById(first)?.focus();
    return Boolean(first);
  }
  return { values, errors, update, control, showErrors };
}

function FormPage({ title, back, submit, busy, error, children }: {
  title: string; back: () => void; submit: (event: FormEvent) => void; busy: boolean; error: string; children: ReactNode;
}) {
  return <><div className="heading"><h1>{title}</h1></div>
    <form noValidate onSubmit={submit} aria-label={title}>
      <div className="card form-card">{children}</div>
      {error && <p className="form-error" role="alert">{error}</p>}
      <div className="actions"><button type="button" className="button secondary" disabled={busy} onClick={back}>
        <span aria-hidden="true">←</span> Back</button>
        <button className="button primary" type="submit" disabled={busy}>{busy ? 'Saving…' : title}</button></div>
    </form></>;
}

export function TeacherForm() {
  const navigate = useNavigate();
  const draft: ClassInput | undefined = useLocation().state?.classDraft;
  const fields = useFields<Teacher>({ name: '', subject: '', email: '', contactNumber: '' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  function leave(email?: string) {
    if (draft) navigate('/classes/new', { replace: true, state: { classDraft: { ...draft, teacherEmail: email ?? draft.teacherEmail } } });
    else navigate('/teachers');
  }
  async function submit(event: FormEvent) {
    event.preventDefault();
    setError('');
    if (busy || fields.showErrors(validateTeacher(fields.values))) return;
    setBusy(true);
    try {
      await createRecord('teachers', fields.values);
      leave(normalizeEmail(fields.values.email));
    } catch (cause) {
      if (cause instanceof ApiError && cause.status === 409) fields.showErrors({ email: cause.message });
      else setError(errorMessage(cause));
    } finally { setBusy(false); }
  }
  return <FormPage title="Add Teacher" back={() => leave()} submit={submit} busy={busy} error={error}>
    <Field id="name" label="Name" error={fields.errors.name}><input {...fields.control('name')} autoComplete="name" placeholder="Name" /></Field>
    <Field id="subject" label="Subject" error={fields.errors.subject}><select {...fields.control('subject')}>
      <option value="" disabled>Select a subject</option>{subjects.map(s => <option key={s}>{s}</option>)}</select></Field>
    <Field id="email" label="Email Address" error={fields.errors.email}>
      <input {...fields.control('email')} type="email" autoComplete="email" placeholder="Email address" /></Field>
    <Field id="contactNumber" label="Work Contact Number" error={fields.errors.contactNumber}>
      <input {...fields.control('contactNumber')} type="tel" autoComplete="tel" placeholder="Work contact number" /></Field>
  </FormPage>;
}

export function ClassForm() {
  const navigate = useNavigate();
  const draft: ClassInput | undefined = useLocation().state?.classDraft;
  const fields = useFields<ClassInput>(draft ?? { level: '', name: '', teacherEmail: '' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [pickerVersion, setPickerVersion] = useState(0);
  async function submit(event: FormEvent) {
    event.preventDefault();
    setError('');
    if (busy || fields.showErrors(validateClass(fields.values))) return;
    setBusy(true);
    try {
      await createRecord('classes', fields.values);
      navigate('/classes');
    } catch (cause) {
      if (cause instanceof ApiError && cause.status === 409) {
        fields.update('teacherEmail', '');
        fields.showErrors({ teacherEmail: cause.message });
        setPickerVersion(v => v + 1);
      } else setError(errorMessage(cause));
    } finally { setBusy(false); }
  }
  return <FormPage title="Add Class" back={() => navigate('/classes')} submit={submit} busy={busy} error={error}>
    <Field id="level" label="Class Level" error={fields.errors.level}><select {...fields.control('level')}>
      <option value="" disabled>Select a level</option>{levels.map(l => <option key={l}>{l}</option>)}</select></Field>
    <Field id="name" label="Class Name" error={fields.errors.name}><input {...fields.control('name')} placeholder="Class Name" /></Field>
    <Field id="teacherEmail" label="Form Teacher" error={fields.errors.teacherEmail}><TeacherPicker key={pickerVersion}
      draft={fields.values} onChange={email => fields.update('teacherEmail', email)} error={fields.errors.teacherEmail} /></Field>
  </FormPage>;
}
