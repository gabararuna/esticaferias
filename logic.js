/**
 * Core Logic for Estica Férias
 * Ported from Python/Streamlit implementation
 */

export const toYmd = (date) => {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

export const getEaster = (year) => {
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31);
  const day = ((h + l - 7 * m + 114) % 31) + 1;
  return new Date(year, month - 1, day);
};

export const getMoveableHolidays = (year) => {
  const easter = getEaster(year);
  const addDays = (date, days) => {
    const d = new Date(date);
    d.setDate(d.getDate() + days);
    return d;
  };

  return [
    { date: addDays(easter, -48), name: "Carnaval (Segunda-feira)",  facultativo: true  },
    { date: addDays(easter, -47), name: "Carnaval (Terça-feira)",    facultativo: true  },
    { date: addDays(easter, -46), name: "Quarta-Feira de Cinzas",    facultativo: true  },
    { date: addDays(easter, -2),  name: "Sexta-Feira Santa",         facultativo: false },
    { date: easter,               name: "Páscoa",                    facultativo: true  },
    { date: addDays(easter, 60),  name: "Corpus Christi",            facultativo: true  },
  ];
};

export const getFixedHolidays = (year) => {
  return [
    { m: 1,  d: 1,  name: "Confraternização Universal"    },
    { m: 4,  d: 21, name: "Tiradentes"                    },
    { m: 5,  d: 1,  name: "Dia do Trabalho"               },
    { m: 9,  d: 7,  name: "Independência do Brasil"       },
    { m: 10, d: 12, name: "Nossa Senhora Aparecida"        },
    { m: 11, d: 2,  name: "Finados"                       },
    { m: 11, d: 15, name: "Proclamação da República"      },
    { m: 11, d: 20, name: "Dia da Consciência Negra"      },
    { m: 12, d: 25, name: "Natal"                         },
  ].map(h => ({
    date: new Date(year, h.m - 1, h.d),
    name: h.name,
    facultativo: false
  }));
};

export const getCompleteHolidays = async (startDate, endDate, state, city, municipalHols) => {
  const hols = [];
  const years = [];
  for (let y = startDate.getFullYear(); y <= endDate.getFullYear(); y++) {
    years.push(y);
  }

  const seen = new Set();
  const addHol = (date, name, type, facultativo = false) => {
    const key = toYmd(date);
    if (date >= startDate && date <= endDate && !seen.has(key)) {
      hols.push({ date: new Date(date), name, type, facultativo });
      seen.add(key);
    }
  };

  // Parse a JSON value: plain string or "~Name" (ponto facultativo)
  const parseEntry = (raw) => {
    if (typeof raw === 'object' && raw !== null) {
      return { name: raw.name, facultativo: !!raw.pf };
    }
    const facultativo = raw.startsWith('~');
    return { name: facultativo ? raw.slice(1) : raw, facultativo };
  };

  years.forEach(year => {
    getFixedHolidays(year).forEach(h => addHol(h.date, h.name, "Nacional", h.facultativo));
    getMoveableHolidays(year).forEach(h => addHol(h.date, h.name, "Nacional (Móvel)", h.facultativo));

    // ES: Nossa Senhora da Penha (Monday 8 days after Easter, Lei Estadual 11.010/2019)
    if (state === 'ES') {
      const easter = getEaster(year);
      const penha = new Date(easter);
      penha.setDate(penha.getDate() + 8);
      addHol(penha, "Nossa Senhora da Penha", "Estadual", false);
    }

    const addHolsFromData = (data, type) => {
      Object.entries(data).forEach(([dtStr, raw]) => {
        const { name, facultativo } = parseEntry(raw);
        const parts = dtStr.split('/');
        if (parts.length === 2) {
          const d = parseInt(parts[0]);
          const m = parseInt(parts[1]);
          addHol(new Date(year, m - 1, d), name, type, facultativo);
        } else if (parts.length === 3) {
          const d = parseInt(parts[0]);
          const m = parseInt(parts[1]);
          const y = parseInt(parts[2]);
          if (y === year) addHol(new Date(y, m - 1, d), name, type, facultativo);
        }
      });
    };

    addHolsFromData(municipalHols[state]?.['_estado'] || {}, "Estadual");
    addHolsFromData(municipalHols[state]?.[city] || {}, "Municipal");
  });

  return hols.sort((a, b) => a.date - b.date);
};

export const getRestDays = (start, end) => {
  const rests = new Set();
  let curr = new Date(start);
  while (curr <= end) {
    if (curr.getDay() === 0 || curr.getDay() === 6) { // 0=Sun, 6=Sat
      rests.add(toYmd(curr));
    }
    const next = new Date(curr);
    next.setDate(next.getDate() + 1);
    curr = next;
  }
  return rests;
};

export const isValidStart = (date, hols, rests, selectedOps = []) => {
  const dStr = (d, offset = 0) => {
    const d2 = new Date(d);
    d2.setDate(d2.getDate() + offset);
    return toYmd(d2);
  };

  const isHoliday = (d) => !!hols[d];
  const isRest = (d) => rests.has(d);

  // Can't start on holiday or rest day
  if (isHoliday(dStr(date)) || isRest(dStr(date))) return false;
  // CLT Art. 135: can't start on the day immediately before DSR (e.g., Saturday)
  if (isRest(dStr(date, 1))) return false;
  // Convention: can't start 1 or 2 days before a national holiday
  if (isHoliday(dStr(date, 1))) return false;
  if (isHoliday(dStr(date, 2))) return false;

  for (const op of selectedOps) {
    if (date >= op.start && date <= op.end) return false;
  }
  return true;
};

export const calcGain = (start, length, hols, rests, maxDate) => {
  const officialEnd = new Date(start);
  officialEnd.setDate(officialEnd.getDate() + length - 1);

  const isNonWork = (d) => hols[toYmd(d)] || rests.has(toYmd(d));

  let actualStart = new Date(start);
  while (true) {
    const prev = new Date(actualStart);
    prev.setDate(prev.getDate() - 1);
    if (isNonWork(prev)) {
      actualStart = prev;
    } else {
      break;
    }
  }

  let actualEnd = new Date(officialEnd);
  while (actualEnd < maxDate) {
    const next = new Date(actualEnd);
    next.setDate(next.getDate() + 1);
    if (isNonWork(next)) {
      actualEnd = next;
    } else {
      break;
    }
  }

  const totalDays = Math.round((actualEnd - actualStart) / (1000 * 60 * 60 * 24)) + 1;
  return { totalDays, actualStart, actualEnd };
};

// CLT Art. 134 §1: até 3 períodos, cada um com no mínimo 5 dias e um deles com no mínimo 14.
// Can `days` be split into exactly `parts` periods (≥5 each, one ≥14 if need14)?
export const canSplit = (days, parts, need14) => {
  if (parts === 0) return days === 0 && !need14;
  return days >= 5 * parts + (need14 ? 9 : 0);
};

// The 14-day rule only applies when the total balance can hold it (saldo proporcional < 14 is exempt).
export const needs14 = (total, selectedOps = []) =>
  total >= 14 && !selectedOps.some(op => op.length >= 14);

export const getCltLengths = (saldo, selectedOps = [], periods = 3, total = saldo) => {
  const left = periods - selectedOps.length;
  if (left <= 0) return [];
  const need14 = needs14(total, selectedOps);
  const opts = [];
  for (let l = 5; l <= saldo; l++) {
    if (canSplit(saldo - l, left - 1, need14 && l < 14)) opts.push(l);
  }
  return opts;
};
