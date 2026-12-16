const fileInput = document.getElementById('templateFile');
const fileName = document.getElementById('fileName');
const status = document.getElementById('importStatus');

const normalizeCategory = value => String(value || '').trim();
const uniqueCategories = values => {
  const result = [];
  const seen = new Set();
  values.forEach(value => {
    const name = normalizeCategory(value);
    const key = name.toLocaleLowerCase('ru-RU');
    if (name && !seen.has(key)) {
      seen.add(key);
      result.push(name);
    }
  });
  return result;
};

fileInput.addEventListener('change', async () => {
  const file = fileInput.files?.[0];
  if (!file) return;
  fileName.textContent = 'Выбран файл: ' + file.name;
  status.textContent = 'Проверяю файл…';
  try {
    const data = JSON.parse(await file.text());
    const incoming = Array.isArray(data) ? data : data.templates;
    if (!Array.isArray(incoming) || !incoming.every(t =>
      t && typeof t.category === 'string' && typeof t.diagnosis === 'string'
      && (t.diagnosisCode === undefined || typeof t.diagnosisCode === 'string')
      && ['complaints', 'anamnesis', 'examination', 'treatment'].every(k => t[k] === undefined || typeof t[k] === 'string')
    )) throw new Error('Файл не похож на JSON-шаблоны SMP Card Assistant.');

    const templates = incoming.map((t, i) => ({
      id: typeof t.id === 'string' && t.id.trim() ? t.id : 'imported-' + i,
      category: normalizeCategory(t.category) || 'Без категории',
      diagnosis: t.diagnosis.trim(),
      diagnosisCode: typeof t.diagnosisCode === 'string' ? t.diagnosisCode.trim().toUpperCase() : '',
      complaints: t.complaints || '',
      anamnesis: t.anamnesis || '',
      examination: t.examination || '',
      treatment: t.treatment || '',
      extensionFields: t.extensionFields && typeof t.extensionFields === 'object' && !Array.isArray(t.extensionFields)
        ? Object.fromEntries(Object.entries(t.extensionFields).filter(([, value]) =>
            typeof value === 'string' || typeof value === 'boolean' ||
            (Array.isArray(value) && value.every(item => typeof item === 'string'))))
        : {}
    }));

    const declaredCategories = !Array.isArray(data) && Array.isArray(data.categories)
      ? data.categories.filter(value => typeof value === 'string')
      : [];
    const categories = uniqueCategories([...declaredCategories, ...templates.map(template => template.category)]);

    await chrome.storage.local.set({
      smpImportedTemplates: templates,
      smpImportedCategories: categories
    });
    status.textContent = 'Успешно загружено шаблонов: ' + templates.length +
      '. Категорий: ' + categories.length +
      '. Пустые категории из Windows-редактора также сохранены. Вернись в расширение.';
  } catch (error) {
    status.textContent = 'Ошибка импорта: ' + (error?.message || error);
  }
});

document.getElementById('backToPopup').addEventListener('click', () => window.close());
