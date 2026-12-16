import { matchTypes, validateFilter, type Settings, type TextFilter } from '../settings';

export function setupEditor(settings: Settings, save: () => void) {
  const form = document.querySelector<HTMLFormElement>('#editor')!;
  const list = document.querySelector('#filter-list')!;
  const template = document.querySelector<HTMLTemplateElement>('#filter-row')!;
  const type = document.querySelector<HTMLSelectElement>('#type')!;
  const text = document.querySelector<HTMLInputElement>('#text')!;
  const sensitive = document.querySelector<HTMLInputElement>('#case')!;
  const cancel = document.querySelector<HTMLButtonElement>('#cancel')!;
  const submit = document.querySelector<HTMLButtonElement>('#save')!;
  const error = document.querySelector<HTMLElement>('#filter-error')!;
  let editing: TextFilter | undefined;

  for (const [value, name] of Object.entries(matchTypes)) {
    type.add(new Option(name, value));
  }

  function draft(): TextFilter {
    return {
      type: type.value as TextFilter['type'],
      text: type.value === 'regex' ? text.value : text.value.trim(),
      caseSensitive: sensitive.checked,
      enabled: editing?.enabled ?? true,
    };
  }

  function validate() {
    const regex = type.value === 'regex';
    document.querySelector('#text-label')!.textContent = regex ? 'Pattern' : 'Text';
    text.placeholder = regex ? 'Pattern without /slashes/' : 'Word or phrase';
    const message = validateFilter(draft(), settings.filters, editing);
    error.textContent = message;
    error.hidden = !text.value || !message;
    text.setAttribute('aria-invalid', String(!error.hidden));
    submit.disabled = Boolean(message);
  }

  function edit(filter?: TextFilter) {
    editing = filter;
    type.value = filter?.type ?? 'contains';
    text.value = filter?.text ?? '';
    sensitive.checked = filter?.caseSensitive ?? false;
    cancel.hidden = !filter;
    submit.textContent = filter ? 'Save changes' : 'Add filter';
    for (const [i, button] of list.querySelectorAll('.edit').entries()) {
      button.setAttribute('aria-current', String(settings.filters[i] === filter));
    }
    validate();
    if (filter) text.focus();
  }

  function render() {
    list.replaceChildren();
    for (const filter of settings.filters) {
      const row = template.content.firstElementChild!.cloneNode(true) as HTMLLIElement;
      const toggle = row.querySelector('input')!;
      toggle.checked = filter.enabled;
      toggle.setAttribute('aria-label', 'Enable ' + filter.text);
      toggle.onchange = () => {
        filter.enabled = toggle.checked;
        validate();
        save();
      };
      row.querySelector('span')!.textContent = filter.text;
      row.querySelector('small')!.textContent =
        matchTypes[filter.type] + (filter.caseSensitive ? ' · Case sensitive' : '');
      row.querySelector<HTMLButtonElement>('.edit')!.onclick = () => edit(filter);
      const remove = row.querySelector<HTMLButtonElement>('.remove')!;
      remove.setAttribute('aria-label', 'Remove ' + filter.text);
      remove.onclick = () => {
        settings.filters.splice(settings.filters.indexOf(filter), 1);
        row.remove();
        if (editing === filter) edit();
        validate();
        save();
      };
      list.append(row);
    }
  }

  form.oninput = validate;
  cancel.onclick = () => edit();
  form.onsubmit = (e) => {
    e.preventDefault();
    validate();
    if (submit.disabled) return;
    const isNew = !editing;
    if (editing) Object.assign(editing, draft());
    else settings.filters.push(draft());
    save();
    render();
    edit();
    if (isNew) list.scrollTop = list.scrollHeight;
    text.focus();
  };
  return () => {
    render();
    edit();
  };
}
