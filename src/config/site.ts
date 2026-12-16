/** Адрес приёма заявок. Меняется только здесь. */
export const LEADS_ENDPOINT = 'https://ruscolor-leads.isteroid.workers.dev/';

/** Какая кнопка открыла форму → поле page в заявке. */
export const LEAD_PAGE_BY_LABEL: Record<string, string> = {
  'Получить образец': 'Образец',
  'Запросить КП': 'КП',
  'Написать технологу': 'Технолог',
};
