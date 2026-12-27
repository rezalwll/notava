'use client';

import { useEffect } from 'react';

type Field = HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement;
type Notice = { message: HTMLSpanElement; attributes: [string, string | null][] };

function installFieldWarnings(documentRoot: Document, selector = 'form') {
  const controller = new AbortController();
  const options = { capture: true, signal: controller.signal };
  const notices = new Map<Field, Notice>();
  const pending = new Set<Field>();
  let nextId = 0;

  function isField(field: EventTarget | null): field is Field {
    return field instanceof HTMLInputElement ||
      field instanceof HTMLSelectElement || field instanceof HTMLTextAreaElement;
  }

  function fieldMessage(field: Field) {
    const { validity, type } = field;
    if (validity.customError) return field.validationMessage;
    const fa = documentRoot.documentElement.lang.startsWith('fa');
    if (validity.valueMissing) {
      if (field.dataset.requiredMessage) return field.dataset.requiredMessage;
      if (type === 'checkbox') return fa ? 'این گزینه را علامت بزنید.' : 'Select this checkbox.';
      if (type === 'radio' || field instanceof HTMLSelectElement) return fa ? 'یک گزینه را انتخاب کنید.' : 'Choose an option.';
      if (type === 'file') return fa ? 'یک فایل انتخاب کنید.' : 'Choose a file.';
      return fa ? 'این فیلد را کامل کنید.' : 'Complete this field.';
    }
    if (validity.typeMismatch && type === 'email') return fa ? 'یک نشانی ایمیل معتبر وارد کنید.' : 'Enter a valid email address.';
    if (validity.typeMismatch && type === 'url') return fa ? 'یک نشانی وب معتبر وارد کنید.' : 'Enter a valid web address.';
    if (validity.tooShort && 'minLength' in field) {
      const length = field.minLength.toLocaleString(fa ? 'fa-IR' : 'en-US');
      return fa ? 'دست‌کم ' + length + ' نویسه وارد کنید.' : 'Enter at least ' + length + ' characters.';
    }
    return field.dataset.invalidMessage ?? (fa ? 'قالب یا مقدار این فیلد را بررسی کنید.' : 'Check the format or value of this field.');
  }

  function clear(field: Field) {
    const feedback = notices.get(field);
    if (!feedback) return;
    feedback.message.remove();
    for (const [attribute, previous] of feedback.attributes) {
      if (previous === null) field.removeAttribute(attribute);
      else field.setAttribute(attribute, previous);
    }
    notices.delete(field);
  }

  function display(field: Field, announce: boolean) {
    let feedback = notices.get(field);
    if (!feedback) {
      const message = documentRoot.createElement('span');
      message.className = 'field-warning';
      message.id = 'field-warning-' + ++nextId;
      if (announce) message.setAttribute('role', 'status');
      const labels = field.labels;
      const wrappingLabel = labels && [...labels].find(label => label.contains(field));
      const position = field.closest('[data-validation-anchor]') ?? wrappingLabel ?? field;
      position.after(message);
      const attributes: Notice['attributes'] = ['aria-invalid', 'aria-describedby'].map(name => [name, field.getAttribute(name)]);
      field.setAttribute('aria-invalid', 'true');
      field.setAttribute('aria-describedby', [attributes[1][1], message.id].filter(Boolean).join(' '));
      feedback = { message, attributes };
      notices.set(field, feedback);
    }
    feedback.message.textContent = fieldMessage(field);
  }

  function showPending() {
    let first: Field | undefined;
    const radios = new Map<HTMLFormElement | null, Set<string>>();
    for (const field of notices.keys()) if (!field.isConnected) clear(field);
    for (const field of pending) {
      if (!field.isConnected || field.validity.valid) continue;
      if (field.type === 'radio') {
        if (!radios.has(field.form)) radios.set(field.form, new Set());
        const names = radios.get(field.form)!;
        if (names.has(field.name)) continue;
        names.add(field.name);
      }
      display(field, !first);
      first ??= field;
    }
    pending.clear();
    first?.focus();
  }

  function invalid(event: Event) {
    const field = event.target;
    if (!isField(field) || !field.form?.matches(selector)) return;
    event.preventDefault();
    if (!pending.size) setTimeout(showPending, 0);
    pending.add(field);
  }

  function update(event: Event) {
    const field = event.target;
    if (!isField(field)) return;
    setTimeout(() => {
      for (const candidate of notices.keys()) {
        if (!candidate.isConnected || (candidate.form === field.form && candidate.validity.valid)) clear(candidate);
        else if (candidate === field) display(candidate, false);
      }
    }, 0);
  }

  function reset(event: Event) {
    for (const field of notices.keys()) if (field.form === event.target) clear(field);
  }

  documentRoot.addEventListener('invalid', invalid, options);
  documentRoot.addEventListener('input', update, options);
  documentRoot.addEventListener('change', update, options);
  documentRoot.addEventListener('reset', reset, options);
  return () => {
    controller.abort();
    pending.clear();
    for (const field of notices.keys()) clear(field);
  };
}

export function FieldWarnings() {
  useEffect(() => installFieldWarnings(document, "form"), []);
  return null;
}
