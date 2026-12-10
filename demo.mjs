import { sourceNames, compare } from './dist/analyzer.mjs';

const byId = id => document.getElementById(id);
const form = byId('form');
const results = byId('results');
const status = byId('status');

function clear() {
  results.hidden = true;
  status.textContent = '';
  status.classList.remove('error');
}

function list(id, names) {
  byId(id).replaceChildren(...(names.length ? names : ['لا يوجد']).map(name => {
    const item = document.createElement('li');
    item.dir = 'auto';
    item.textContent = name;
    return item;
  }));
}

form.addEventListener('input', clear);
form.addEventListener('reset', clear);
form.addEventListener('submit', event => {
  event.preventDefault();
  clear();
  try {
    const used = sourceNames(byId('source').value, byId('language').value);
    const result = compare(used, byId('template').value);
    list('missing', result.missing);
    list('unused', result.unused);
    status.textContent = `تم الفحص. المتغيرات المستخدمة مباشرةً: ${used.size}.`;
    results.hidden = false;
  } catch {
    status.classList.add('error');
    status.textContent = 'تعذّر تحليل الكود. راجع الصياغة ونوع الملف المحدد.';
  }
});
