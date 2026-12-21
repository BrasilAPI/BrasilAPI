import { describe, test, expect } from 'vitest';
import getHolidays from '../../services/holidays';

const stateHolidays = (year, state) =>
  getHolidays(year, state)
    .filter((holiday) => holiday.type === 'state')
    .map(({ date, name }) => ({ date, name }));

describe('getHolidays - mapa de feriados estaduais', () => {
  test('SP retorna 9 de julho, e não o aniversário da capital', () => {
    expect(stateHolidays(2026, 'SP')).toEqual([
      { date: '2026-07-09', name: 'Revolução Constitucionalista de 1932' },
    ]);
  });

  test('ES calcula Nossa Senhora da Penha oito dias após a Páscoa', () => {
    // Páscoa: 05/04/2026 e 20/04/2025
    expect(stateHolidays(2026, 'ES')).toEqual([
      { date: '2026-04-13', name: 'Nossa Senhora da Penha' },
    ]);
    expect(stateHolidays(2025, 'ES')).toEqual([
      { date: '2025-04-28', name: 'Nossa Senhora da Penha' },
    ]);
  });

  test('ES funciona com o ano em texto, como chega na rota', () => {
    expect(stateHolidays('2026', 'ES')).toEqual([
      { date: '2026-04-13', name: 'Nossa Senhora da Penha' },
    ]);
  });

  test.each(['GO', 'MT', 'PR', 'SC'])(
    '%s é uma UF válida sem feriado estadual em dia útil',
    (uf) => {
      expect(stateHolidays(2026, uf)).toEqual([]);
    }
  );

  test('respeita o ano em que o feriado passou a valer', () => {
    expect(stateHolidays(2024, 'TO').map((h) => h.date)).toEqual([
      '2024-09-08',
      '2024-10-05',
    ]);
    expect(stateHolidays(2025, 'TO').map((h) => h.date)).toEqual([
      '2025-08-15',
      '2025-09-08',
      '2025-10-05',
    ]);
  });

  test('não repete feriados já retornados como nacionais', () => {
    ['DF', 'RJ'].forEach((uf) => {
      const dates = getHolidays(2026, uf).map((h) => h.date);
      expect(new Set(dates).size).toBe(dates.length);
    });
  });

  test('todas as 27 UFs são aceitas', () => {
    const ufs =
      'AC AL AM AP BA CE DF ES GO MA MG MS MT PA PB PE PI PR RJ RN RO RR RS SC SE SP TO'.split(
        ' '
      );
    ufs.forEach((uf) => {
      expect(() => getHolidays(2026, uf)).not.toThrow();
    });
  });
});
