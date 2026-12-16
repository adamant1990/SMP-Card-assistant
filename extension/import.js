const fileInput = document.getElementById('templateFile');
const fileName = document.getElementById('fileName');
const status = document.getElementById('importStatus');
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
      id: typeof t.id === 'string' ? t.id : 'imported-' + i,
      category: t.category, diagnosis: t.diagnosis,
      diagnosisCode: typeof t.diagnosisCode === 'string' ? t.diagnosisCode.trim().toUpperCase() : '',
      complaints: t.complaints || '', anamnesis: t.anamnesis || '',
      examination: t.examination || '', treatment: t.treatment || '',
      extensionFields: t.extensionFields && typeof t.extensionFields === 'object' && !Array.isArray(t.extensionFields)
        ? Object.fromEntries(Object.entries(t.extensionFields).filter(([, value]) =>
            typeof value === 'string' || typeof value === 'boolean' ||
            (Array.isArray(value) && value.every(item => typeof item === 'string'))))
        : {}
    }));
    await chrome.storage.local.set({smpImportedTemplates: templates});
    status.textContent = 'Успешно загружено шаблонов: ' + templates.length + '. Вернись в расширение: список диагнозов обновлён.';
  } catch (error) { status.textContent = 'Ошибка импорта: ' + (error?.message || error); }
});
document.getElementById('backToPopup').addEventListener('click', () => window.close());
