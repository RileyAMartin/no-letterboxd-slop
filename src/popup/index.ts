import { defaults, units } from '../settings';
import { readSettings, saveSettings, type PageStatus } from '../storage';
import { setupEditor } from './editor';

const settings = await readSettings();
const home = document.querySelector<HTMLElement>('#settings')!;
const editor = document.querySelector<HTMLElement>('#filters')!;
const open = document.querySelector<HTMLButtonElement>('#open-filters')!;
const back = document.querySelector<HTMLButtonElement>('#back')!;
const enabled = document.querySelector<HTMLInputElement>('#enabled')!;
const emoji = document.querySelector<HTMLInputElement>('#emoji')!;
const count = document.querySelector<HTMLElement>('#count')!;
const showAll = document.querySelector<HTMLButtonElement>('#show-all')!;
const hide = document.querySelector<HTMLButtonElement>('#hide')!;
const hideTip = document.querySelector<HTMLElement>('#hide-tip')!;
const dialog = document.querySelector<HTMLDialogElement>('#reset-dialog')!;
const resetEditor = setupEditor(settings, save);
let status: PageStatus | undefined;

function updateStatus() {
  showAll.hidden = !settings.enabled || !status || (!status.hidden && !status.showingAll);
  showAll.textContent = status?.showingAll ? 'Restore filters' : 'Show all';
  if (!settings.enabled) count.textContent = 'Filtering off';
  else if (!status) count.textContent = 'Open a film or review list';
  else if (status.showingAll) count.textContent = 'Showing all reviews';
  else
    count.textContent =
      status.hidden + (status.hidden === 1 ? ' review' : ' reviews') + ' hidden on this page';
  document.querySelector<HTMLElement>('#regex-error')!.hidden =
    !status?.regexError || !settings.enabled;
}

function save() {
  document.querySelector('#total')!.textContent = String(settings.filters.length);
  updateStatus();
  void saveSettings(settings).catch(() => {
    document.querySelector<HTMLElement>('#save-error')!.hidden = false;
  });
}

function render() {
  enabled.checked = settings.enabled;
  emoji.checked = settings.emojiOnly;
  document.querySelector('#total')!.textContent = String(settings.filters.length);
  for (const mode of ['collapse', 'hide'] as const) {
    const button = document.querySelector<HTMLButtonElement>('#' + mode)!;
    button.setAttribute('aria-pressed', String(settings.display === mode));
    button.onclick = () => {
      settings.display = mode;
      render();
      save();
    };
  }
  const panel = document.querySelector('#minimums')!;
  const template = document.querySelector<HTMLTemplateElement>('#minimum')!;
  const error = document.querySelector<HTMLElement>('#number-error')!;
  panel.replaceChildren();
  for (const unit of units) {
    const limit = settings.minimums[unit];
    const row = template.content.firstElementChild!.cloneNode(true) as HTMLElement;
    const check = row.querySelector('input')!;
    const number = row.querySelector<HTMLInputElement>('[type=number]')!;
    const label = 'Minimum ' + unit;
    row.querySelector('span')!.textContent = label;
    number.setAttribute('aria-label', label);
    check.checked = limit.enabled;
    number.disabled = !limit.enabled;
    number.valueAsNumber = limit.value;
    check.onchange = () => {
      limit.enabled = check.checked;
      number.disabled = !limit.enabled;
      save();
    };
    number.oninput = () => {
      error.hidden = number.validity.valid;
      if (!number.validity.valid) return;
      limit.value = number.valueAsNumber;
      save();
    };
    number.onblur = () => {
      number.valueAsNumber = limit.value;
      error.hidden = true;
    };
    panel.append(row);
  }
  updateStatus();
}

hide.onmouseenter = hide.onfocus = () => {
  hideTip.hidden = false;
};
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && hideTip.checkVisibility({ visibilityProperty: true })) {
    event.preventDefault();
    hideTip.hidden = true;
  }
});

enabled.onchange = () => {
  settings.enabled = enabled.checked;
  save();
};
emoji.onchange = () => {
  settings.emojiOnly = emoji.checked;
  save();
};
open.onclick = () => {
  resetEditor();
  home.hidden = true;
  editor.hidden = false;
  back.focus();
};
back.onclick = () => {
  editor.hidden = true;
  home.hidden = false;
  open.focus();
};
document.querySelector<HTMLButtonElement>('#reset')!.onclick = () => {
  dialog.returnValue = '';
  dialog.showModal();
};
dialog.onclose = () => {
  if (dialog.returnValue !== 'reset') return;
  Object.assign(settings, defaults());
  render();
  save();
};

document.querySelector('#version')!.textContent = 'v' + chrome.runtime.getManifest().version;
render();
const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
if (tab?.id) {
  const port = chrome.tabs.connect(tab.id, { name: 'popup' });
  port.onMessage.addListener((newStatus: PageStatus) => {
    status = newStatus;
    updateStatus();
  });
  port.onDisconnect.addListener(() => {
    void chrome.runtime.lastError;
    status = undefined;
    updateStatus();
  });
  showAll.onclick = () => port.postMessage('toggle-reveal');
}
