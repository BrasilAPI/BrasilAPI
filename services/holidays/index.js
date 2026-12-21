import NotFoundError from '@/errors/NotFoundError';

/**
 * Feriados estaduais por UF.
 *
 * Cada entrada tem `monthDay` (data fixa, MM-DD) ou `easterOffset` (dias
 * contados a partir do domingo de Páscoa). `since` indica o primeiro ano em
 * que o feriado vale. UFs sem feriado estadual em dia útil ficam com lista
 * vazia.
 *
 * Feriados estaduais que coincidem com datas já retornadas como nacionais por
 * esta API (Sexta-feira Santa, Carnaval e Corpus Christi) não são repetidos
 * aqui: Paixão de Cristo e Corpus Christi no DF, terça de Carnaval e Corpus
 * Christi no RJ.
 *
 * Fontes completas (norma, link e data da consulta) em
 * https://github.com/phsa7/feriados-municipais-br/tree/main/data/estados
 */
const stateHolidaysMap = {
  AC: [
    // Lei Estadual 3.137/2016
    { monthDay: '01-20', name: 'Dia do Católico', since: 2017 },
    // Lei Estadual 1.538/2004
    { monthDay: '01-23', name: 'Dia do Evangélico', since: 2005 },
    // Lei Estadual 1.411/2001
    { monthDay: '03-08', name: 'Dia Internacional da Mulher', since: 2002 },
    // Lei Estadual 14/1964
    { monthDay: '06-15', name: 'Aniversário do Estado do Acre' },
    // Lei Estadual 243/1968
    { monthDay: '09-05', name: 'Dia da Amazônia' },
    // Lei Estadual 57/1965
    { monthDay: '11-17', name: 'Tratado de Petrópolis' },
  ],
  AL: [
    // Lei Estadual 5.508/1993
    { monthDay: '06-24', name: 'São João' },
    // Lei Estadual 5.509/1993
    { monthDay: '06-29', name: 'São Pedro' },
    // Calendário estadual (Decreto 106.093/2025; Portaria JFAL 199/2025)
    { monthDay: '09-16', name: 'Emancipação Política de Alagoas' },
  ],
  AM: [
    // Lei Promulgada 25/1977
    {
      monthDay: '09-05',
      name: 'Elevação do Amazonas à Categoria de Província',
    },
  ],
  AP: [
    // Calendário estadual (Portaria SJAP-DIREF 2/2025)
    { monthDay: '03-19', name: 'Dia de São José, padroeiro do Amapá' },
    { monthDay: '05-15', name: 'Dia de Cabralzinho' },
    { monthDay: '09-13', name: 'Criação do Território Federal do Amapá' },
  ],
  // Constituição do Estado da Bahia, art. 6º, § 3º
  BA: [{ monthDay: '07-02', name: 'Independência da Bahia' }],
  // Constituição do Estado do Ceará (EC 73/2011)
  CE: [{ monthDay: '03-25', name: 'Data Magna do Ceará', since: 2012 }],
  // Lei Distrital 963/1995 (calendário oficial do GDF)
  DF: [{ monthDay: '11-30', name: 'Dia do Evangélico' }],
  // Decreto Estadual 133-S/2025: oito dias após a Páscoa
  ES: [{ easterOffset: 8, name: 'Nossa Senhora da Penha' }],
  // Sem feriado estadual em dia útil
  GO: [],
  // Lei Estadual 2.457/1964
  MA: [
    {
      monthDay: '07-28',
      name: 'Adesão do Maranhão à Independência',
      since: 1965,
    },
  ],
  // Constituição do Estado de Minas Gerais, art. 256
  MG: [{ monthDay: '04-21', name: 'Execução de Tiradentes (feriado em MG)' }],
  // Decreto Estadual "E" 46/2025
  MS: [{ monthDay: '10-11', name: 'Criação do Estado do Mato Grosso do Sul' }],
  // Sem feriado estadual em dia útil (20/11 já é nacional)
  MT: [],
  // Decreto Estadual 5.122/2025
  PA: [{ monthDay: '08-15', name: 'Adesão do Pará à Independência' }],
  // Lei Estadual 10.601/2015
  PB: [{ monthDay: '08-05', name: 'Fundação da Paraíba' }],
  // Lei Estadual 16.241/2017
  PE: [{ monthDay: '03-06', name: 'Revolução Pernambucana', since: 2018 }],
  // Lei Estadual 176/1937
  PI: [{ monthDay: '10-19', name: 'Dia do Piauí' }],
  // Sem feriado estadual em dia útil (19/12 não é feriado)
  PR: [],
  // Lei Estadual 5.198/2008 (consolidada na Lei 5.645/2010)
  RJ: [{ monthDay: '04-23', name: 'Dia de São Jorge', since: 2008 }],
  // Lei Estadual 8.913/2006
  RN: [
    {
      monthDay: '10-03',
      name: 'Mártires de Cunhaú e Uruaçu',
      since: 2007,
    },
  ],
  // Decreto Estadual 31.210/2026
  RO: [{ monthDay: '01-04', name: 'Criação do Estado de Rondônia' }],
  // Constituição do Estado de Roraima, art. 9º
  RR: [{ monthDay: '10-05', name: 'Criação do Estado de Roraima' }],
  // Decreto Estadual 36.180/1995
  RS: [{ monthDay: '09-20', name: 'Revolução Farroupilha' }],
  // Sem feriado estadual em dia útil: a Lei Estadual 18.531/2022 transfere a
  // Data Magna (11/08) para o domingo seguinte
  SC: [],
  // Constituição do Estado de Sergipe, art. 269 (EC 20/2000)
  SE: [{ monthDay: '07-08', name: 'Emancipação Política de Sergipe' }],
  // Lei Estadual 9.497/1997
  SP: [{ monthDay: '07-09', name: 'Revolução Constitucionalista de 1932' }],
  TO: [
    // Lei Estadual 4.509/2024
    { monthDay: '08-15', name: 'Dia do Senhor do Bonfim', since: 2025 },
    // Lei Estadual 627/1993
    {
      monthDay: '09-08',
      name: 'Nossa Senhora da Natividade, padroeira do Tocantins',
    },
    // Lei Estadual 98/1989
    { monthDay: '10-05', name: 'Criação do Estado do Tocantins' },
  ],
};

function addDays(dateString, days) {
  const date = new Date(`${dateString}T12:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().substr(0, 10);
}

function getStateHolidays(year, state, easterDate) {
  if (!state) {
    return [];
  }

  const definition = stateHolidaysMap[state];

  if (!definition) {
    throw new Error('Estado inválido');
  }
  return definition
    .filter((holiday) => !holiday.since || year >= holiday.since)
    .map((holiday) => ({
      date:
        holiday.easterOffset === undefined
          ? `${year}-${holiday.monthDay}`
          : addDays(easterDate, holiday.easterOffset),
      name: holiday.name,
      type: 'state',
      state,
    }));
}

/**
 * Converte uma data em string para o nome do dia da semana em português
 * @param {string} dateString - Data no formato YYYY-MM-DD
 * @returns {string} Nome do dia da semana
 */
export function getWeekdayName(dateString) {
  const weekdays = [
    'domingo',
    'segunda-feira',
    'terça-feira',
    'quarta-feira',
    'quinta-feira',
    'sexta-feira',
    'sábado',
  ];

  const date = new Date(`${dateString}T12:00:00`);
  return weekdays[date.getDay()];
}

/**
 * Tabela da lua cheia de Páscoa, valida entre 1900 e 2199, inclusive.
 * Contendo mês (indexado em 0) e dia.
 */
function getPascalFullMoonDates() {
  return [
    [3, 14],
    [3, 3],
    [2, 23],
    [3, 11],
    [2, 31],
    [3, 18],
    [3, 8],
    [2, 28],
    [3, 16],
    [3, 5],
    [2, 25],
    [3, 13],
    [3, 2],
    [2, 22],
    [3, 10],
    [2, 30],
    [3, 17],
    [3, 7],
    [2, 27],
  ];
}

/**
 * @param Date date
 * @return string
 */
function formatDate(date) {
  return date.toISOString().substr(0, 10);
}

/**
 * Cálculo de feriados móveis baseados na Páscoa
 *
 * @see https://en.wikipedia.org/wiki/Computus
 */
export function getEasterHolidays(year) {
  if (year < 1900 || year > 2199) {
    throw new NotFoundError({
      name: 'NotFoundError',
      message: 'Ano fora do intervalo suportado entre 1900 e 2199.',
      type: 'feriados_range_error',
    });
  }

  const pascalFullMoonMonthDay = getPascalFullMoonDates();
  const [refMonth, refDay] = pascalFullMoonMonthDay[year % 19];
  const movingDate = new Date(year, refMonth, refDay);
  const holidays = [];
  movingDate.setDate(movingDate.getDate() + 7 - movingDate.getDay());
  const easterDate = formatDate(movingDate);
  holidays.push({
    date: easterDate,
    name: 'Páscoa',
    type: 'national',
    weekday: getWeekdayName(easterDate),
  });
  movingDate.setDate(movingDate.getDate() - 2);
  const goodFridayDate = formatDate(movingDate);
  holidays.push({
    date: goodFridayDate,
    name: 'Sexta-feira Santa',
    type: 'national',
    weekday: getWeekdayName(goodFridayDate),
  });
  movingDate.setDate(movingDate.getDate() - 46);
  holidays.push({
    date: formatDate(movingDate),
    name: 'Carnaval',
    type: 'national',
    weekday: getWeekdayName(formatDate(movingDate)),
  });
  movingDate.setDate(movingDate.getDate() + 1);
  const carnavalDate = formatDate(movingDate);
  holidays.push({
    date: carnavalDate,
    name: 'Carnaval',
    type: 'national',
    weekday: getWeekdayName(carnavalDate),
  });
  movingDate.setDate(movingDate.getDate() + 107);
  const corpusChristiDate = formatDate(movingDate);
  holidays.push({
    date: corpusChristiDate,
    name: 'Corpus Christi',
    type: 'national',
    weekday: getWeekdayName(corpusChristiDate),
  });
  return holidays;
}

/**
 * Combina feriados móveis e fixos.
 *
 * Lei n° 6.802 de 30/06/1980
 * - Nossa Senhora Aparecida
 * Lei n° 662 de 06/04/1949
 * - Confraternização mundial
 * - Tiradentes
 * - Dia do trabalho
 * - Independência do Brasil
 * - Finados
 * - Proclamação da República
 * - Natal
 *
 * Referência de https://github.com/pagarme/business-calendar/tree/master/src/brazil
 */
export function getNationalHolidays(year) {
  const fixedHolidays = [
    ['01-01', 'Confraternização mundial'],
    ['04-21', 'Tiradentes'],
    ['05-01', 'Dia do trabalho'],
    ['09-07', 'Independência do Brasil'],
    ['10-12', 'Nossa Senhora Aparecida'],
    ['11-02', 'Finados'],
    ['11-15', 'Proclamação da República'],
    ['12-25', 'Natal'],
  ];

  if (year >= 2024) {
    fixedHolidays.splice(fixedHolidays.length - 1, 0, [
      '11-20',
      'Dia da consciência negra',
    ]);
  }

  return fixedHolidays.map(([date, name]) => {
    const fullDate = `${year}-${date}`;
    return {
      date: fullDate,
      name,
      type: 'national',
      weekday: getWeekdayName(fullDate),
    };
  });
}

function sortByDate(holidays) {
  return holidays.sort((a, b) => {
    if (a.date > b.date) {
      return 1;
    }
    if (a.date < b.date) {
      return -1;
    }
    return 0;
  });
}

export default function getHolidays(year, state) {
  const easterHolidays = getEasterHolidays(year);
  const nationalHolidays = getNationalHolidays(year);
  const easterDate = easterHolidays.find((h) => h.name === 'Páscoa').date;
  const stateHolidays = getStateHolidays(year, state, easterDate);

  return sortByDate([...easterHolidays, ...nationalHolidays, ...stateHolidays]);
}
