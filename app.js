import * as logic from './logic.js';

const TOTAL_STEPS = 4;
const STEP_LABELS = ['Saldo', 'Local e Datas', 'Feriados', 'Roteiro'];

// --- Step Indicator (Mega clone) ---
function updateStepHeader(step) {
    for (let i = 1; i <= TOTAL_STEPS; i++) {
        ['desktop', 'mobile'].forEach(scope => {
            const dot = document.getElementById(`topbar-dot-${scope}-${i}`);
            const line = document.getElementById(`topbar-line-${scope}-${i}`);
            if (dot) {
                dot.classList.remove('is-done', 'is-active');
                if (i < step) dot.classList.add('is-done');
                else if (i === step) dot.classList.add('is-active');
            }
            if (line) {
                line.classList.toggle('is-done', i < step);
            }
        });
    }

    const labelText = step > 0 ? STEP_LABELS[step - 1] || '' : '';
    const desktopWrap = document.getElementById('topbar-steps-desktop');
    const mobileWrap = document.getElementById('topbar-steps-mobile');
    const desktopLabel = document.getElementById('topbar-step-label-desktop');
    const mobileLabel = document.getElementById('topbar-step-label-mobile');

    if (desktopLabel) desktopLabel.textContent = labelText;
    if (mobileLabel) mobileLabel.textContent = labelText;
    if (desktopWrap) desktopWrap.classList.toggle('is-visible', step > 0);
    if (mobileWrap) mobileWrap.classList.toggle('is-visible', step > 0);

    const appMain = document.getElementById('app-main');
    if (appMain) {
        appMain.classList.toggle('is-medium', step === 2 || step === 3);
        appMain.classList.toggle('is-wide', step === 4);
    }
}

function replayStepAnimation(el, dir = 1) {
    if (!el) return;
    el.classList.remove('step-enter', 'step-enter-forward', 'step-enter-backward');
    void el.offsetWidth;
    el.classList.add(dir < 0 ? 'step-enter-backward' : 'step-enter-forward');
}

function showStep(stepNumber, dir = 1) {
    state.step = stepNumber;
    for (let i = 1; i <= TOTAL_STEPS; i++) {
        const el = document.getElementById(`step-${i}`);
        if (el) el.classList.toggle('hidden', i !== stepNumber);
    }
    const target = document.getElementById(`step-${stepNumber}`);
    replayStepAnimation(target, dir);
    updateStepHeader(stepNumber);
    window.scrollTo({ top: 0, behavior: 'auto' });
}

function returnToWelcome() {
    const screen = document.getElementById('welcome-screen');
    const appBody = document.getElementById('app-body');
    const brandBtn = document.getElementById('topbar-brand-btn');
    if (!screen || !appBody) return;

    appBody.classList.add('app-body-hidden');
    appBody.classList.remove('app-body-visible');
    screen.classList.remove('fade-out');
    screen.style.display = '';
    screen.classList.remove('slide-in');
    void screen.offsetWidth;
    screen.classList.add('slide-in');
    if (brandBtn) brandBtn.disabled = true;
    state.step = 0;
    updateStepHeader(0);
    window.scrollTo({ top: 0, behavior: 'auto' });
}

// --- Welcome Screen ---
(function setupWelcome() {
    const screen = document.getElementById('welcome-screen');
    const cta = document.getElementById('welcome-cta');
    const appBody = document.getElementById('app-body');
    const brandBtn = document.getElementById('topbar-brand-btn');

    if (!screen || !cta || !appBody) return;

    cta.addEventListener('click', () => {
        screen.classList.remove('slide-in');
        screen.classList.add('fade-out');
        setTimeout(() => {
            screen.style.display = 'none';
            appBody.classList.remove('app-body-hidden');
            appBody.classList.add('app-body-visible');
            if (brandBtn) brandBtn.disabled = false;
            showStep(1, 1);
            if (typeof window.numeraInitAds === 'function') {
                window.numeraInitAds(appBody);
            }
        }, 240);
    });

    if (brandBtn) {
        brandBtn.addEventListener('click', () => {
            if (brandBtn.disabled) return;
            returnToWelcome();
        });
    }
})();

// --- Constants ---
const CAPITALS = {
    'AC': 'Rio Branco', 'AL': 'Maceió', 'AP': 'Macapá', 'AM': 'Manaus',
    'BA': 'Salvador', 'CE': 'Fortaleza', 'DF': 'Brasília', 'ES': 'Vitória',
    'GO': 'Goiânia', 'MA': 'São Luís', 'MT': 'Cuiabá', 'MS': 'Campo Grande',
    'MG': 'Belo Horizonte', 'PA': 'Belém', 'PB': 'João Pessoa', 'PR': 'Curitiba',
    'PE': 'Recife', 'PI': 'Teresina', 'RJ': 'Rio de Janeiro', 'RN': 'Natal',
    'RS': 'Porto Alegre', 'RO': 'Porto Velho', 'RR': 'Boa Vista', 'SC': 'Florianópolis',
    'SP': 'São Paulo', 'SE': 'Aracaju', 'TO': 'Palmas'
};

// --- Global State ---
const state = {
    step: 0,
    config: {
        start: null,
        end: null,
        uf: 'MA',
        city: 'São Luís',
        total: 30
    },
    data: {
        cities: {},
        municipalHolidays: {}
    },
    holidays: [],
    activeHolidays: {},
    selectedOps: [],
    saldo: 30,
    periods: 3,
    months: [],
    optionsVisible: 10
};

// --- Initialization ---
async function init() {
    try {
        const [citiesResp, holsResp] = await Promise.all([
            fetch('cidades.json').then(r => r.json()),
            fetch('feriados_municipais.json').then(r => r.json())
        ]);
        state.data.cities = citiesResp;
        state.data.municipalHolidays = holsResp;

        populateStates();
        setupEventListeners();

        const now = new Date();
        const nextYear = new Date();
        nextYear.setFullYear(now.getFullYear() + 1);

        const startInput = document.getElementById('input-start');
        const endInput = document.getElementById('input-end');
        setYmd(startInput, now);
        setYmd(endInput, nextYear);

        setTimeout(tryGeolocation, 1000);
    } catch (err) {
        console.error('Initialization failed:', err);
    }
}

function parseYmd(str) {
    if (!str) return null;
    const [y, m, d] = str.split('-').map(Number);
    return new Date(y, m - 1, d);
}

function setYmd(input, date) {
    if (!date) {
        input.value = '';
        return;
    }
    input.value = logic.toYmd(date);
}

function populateStates() {
    const selector = document.getElementById('select-state');
    const ufs = Object.keys(state.data.cities).sort();
    ufs.forEach(uf => {
        const opt = document.createElement('option');
        opt.value = uf;
        opt.textContent = uf;
        if (uf === 'MA') opt.selected = true;
        selector.appendChild(opt);
    });
    populateCities('MA', 'São Luís');
}

function populateCities(uf, defaultCity = null) {
    const selector = document.getElementById('select-city');
    selector.innerHTML = '<option value="">Selecione...</option>';
    if (!uf) return;

    const cities = state.data.cities[uf] || [];
    const targetCity = defaultCity || CAPITALS[uf] || cities[0];

    cities.sort().forEach(city => {
        const opt = document.createElement('option');
        opt.value = city;
        opt.textContent = city;
        if (targetCity && city.toLowerCase() === targetCity.toLowerCase()) opt.selected = true;
        selector.appendChild(opt);
    });
}

async function tryGeolocation() {
    if (!navigator.geolocation) return;

    navigator.geolocation.getCurrentPosition(async pos => {
        const { latitude, longitude } = pos.coords;
        try {
            const resp = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}&zoom=10`);
            const data = await resp.json();
            const addr = data.address || {};
            const stateFull = addr.state || '';
            const cityFound = addr.city || addr.town || addr.municipality || '';

            const UF_MAP = {
                'Acre': 'AC', 'Alagoas': 'AL', 'Amapá': 'AP', 'Amazonas': 'AM',
                'Bahia': 'BA', 'Ceará': 'CE', 'Distrito Federal': 'DF', 'Espírito Santo': 'ES',
                'Goiás': 'GO', 'Maranhão': 'MA', 'Mato Grosso': 'MT', 'Mato Grosso do Sul': 'MS',
                'Minas Gerais': 'MG', 'Pará': 'PA', 'Paraíba': 'PB', 'Paraná': 'PR',
                'Pernambuco': 'PE', 'Piauí': 'PI', 'Rio de Janeiro': 'RJ', 'Rio Grande do Norte': 'RN',
                'Rio Grande do Sul': 'RS', 'Rondônia': 'RO', 'Roraima': 'RR', 'Santa Catarina': 'SC',
                'São Paulo': 'SP', 'Sergipe': 'SE', 'Tocantins': 'TO'
            };

            const uf = UF_MAP[stateFull];
            if (uf) {
                document.getElementById('select-state').value = uf;
                populateCities(uf, cityFound);
            }
        } catch (e) {
            console.warn('Geolocation reverse mapping failed', e);
        }
    });
}

function syncDaysUI(val) {
    const daysLabel = document.getElementById('days-value');
    const daysRange = document.getElementById('input-days');
    const cltWarning = document.getElementById('clt-warning');
    const partialWarning = document.getElementById('partial-sale-warning');

    if (daysRange) daysRange.value = String(val);
    if (daysLabel) daysLabel.textContent = String(val);

    document.querySelectorAll('[data-days-preset]').forEach(btn => {
        btn.classList.toggle('is-active', Number(btn.dataset.daysPreset) === val);
    });

    if (cltWarning && partialWarning) {
        if (val < 20) {
            cltWarning.classList.remove('hidden');
            partialWarning.classList.add('hidden');
        } else if (val < 30 && val >= 21) {
            cltWarning.classList.add('hidden');
            partialWarning.classList.remove('hidden');
        } else {
            cltWarning.classList.add('hidden');
            partialWarning.classList.add('hidden');
        }
    }

    syncPeriodsUI(val);
}

// Disable splits the balance can't satisfy (e.g. 3 periods need ≥24 days) and fall back to the largest valid one.
function syncPeriodsUI(days) {
    const fits = n => logic.canSplit(days, n, logic.needs14(days));
    while (state.periods > 1 && !fits(state.periods)) state.periods--;
    document.querySelectorAll('[data-periods-preset]').forEach(btn => {
        const n = Number(btn.dataset.periodsPreset);
        btn.disabled = !fits(n);
        btn.classList.toggle('is-active', n === state.periods);
    });
}

function setupEventListeners() {
    const startInput = document.getElementById('input-start');
    const endInput = document.getElementById('input-end');
    const daysRange = document.getElementById('input-days');

    daysRange.oninput = e => {
        syncDaysUI(parseInt(e.target.value, 10));
    };

    document.querySelectorAll('[data-days-preset]').forEach(btn => {
        btn.addEventListener('click', () => {
            syncDaysUI(Number(btn.dataset.daysPreset));
        });
    });

    document.querySelectorAll('[data-periods-preset]').forEach(btn => {
        btn.addEventListener('click', () => {
            state.periods = Number(btn.dataset.periodsPreset);
            syncPeriodsUI(parseInt(daysRange.value, 10));
        });
    });

    document.getElementById('btn-back-1').onclick = () => returnToWelcome();
    document.getElementById('btn-next-1').onclick = () => showStep(2, 1);

    startInput.onchange = () => {
        const date = parseYmd(startInput.value);
        if (date) {
            const newEnd = new Date(date);
            newEnd.setFullYear(newEnd.getFullYear() + 1);
            setYmd(endInput, newEnd);
        }
        document.querySelectorAll('[data-period-preset]').forEach(b => b.classList.remove('is-active'));
    };

    endInput.onchange = () => {
        document.querySelectorAll('[data-period-preset]').forEach(b => b.classList.remove('is-active'));
    };

    document.querySelectorAll('[data-period-preset]').forEach(btn => {
        btn.addEventListener('click', () => {
            const mode = btn.dataset.periodPreset;
            const now = new Date();
            let sDate;
            let eDate;
            if (mode === '12m') {
                sDate = new Date(now);
                eDate = new Date(now);
                eDate.setFullYear(eDate.getFullYear() + 1);
            } else if (mode === 'this-year') {
                sDate = new Date(now.getFullYear(), 0, 1);
                eDate = new Date(now.getFullYear(), 11, 31);
            } else {
                sDate = new Date(now.getFullYear() + 1, 0, 1);
                eDate = new Date(now.getFullYear() + 1, 11, 31);
            }
            setYmd(startInput, sDate);
            setYmd(endInput, eDate);
            document.querySelectorAll('[data-period-preset]').forEach(b => b.classList.toggle('is-active', b === btn));
        });
    });

    document.getElementById('select-state').onchange = e => populateCities(e.target.value);

    document.getElementById('btn-back-2').onclick = () => showStep(1, -1);
    document.getElementById('btn-next-2').onclick = () => goToStep3();
}

// --- Step 3: Gerenciar Feriados ---
async function goToStep3() {
    const startInput = parseYmd(document.getElementById('input-start').value);
    const endInput = parseYmd(document.getElementById('input-end').value);
    const uf = document.getElementById('select-state').value;
    const city = document.getElementById('select-city').value;
    const total = parseInt(document.getElementById('input-days').value, 10);

    if (!startInput || !endInput || !uf || !city) {
        alert('Preencha todos os campos antes de continuar.');
        return;
    }

    state.config = { start: startInput, end: endInput, uf, city, total };
    state.saldo = total;
    state.selectedOps = [];
    state.months = [];

    const hols = await logic.getCompleteHolidays(
        startInput, endInput, uf, city, state.data.municipalHolidays
    );
    state.holidays = hols.sort((a, b) => a.date - b.date);

    renderStep3();
    showStep(3, 1);
}

function renderStep3() {
    const container = document.getElementById('step-3');
    const totalHols = state.holidays.length;

    container.innerHTML = `
        <p class="label-ui wizard-eyebrow">Passo 3 de 4</p>
        <h2 class="wizard-heading">Quais <span class="font-semibold">feriados</span> entram na conta?</h2>
        <p class="wizard-lead">Desmarque as datas em que você trabalha normalmente em ${state.config.city} (${state.config.uf}).</p>

        ${totalHols > 0 ? `
            <div class="glass-1 rounded-field px-4 py-3 mb-4 flex items-center justify-between gap-3">
                <span class="text-xs text-fg-2 font-medium">Feriados considerados</span>
                <span id="holidays-active-count" class="text-sm font-semibold text-positive num">${totalHols} de ${totalHols}</span>
            </div>
        ` : ''}

        <div class="grid grid-cols-1 md:grid-cols-2 gap-2.5 max-h-[460px] overflow-y-auto pr-1">
            ${totalHols > 0 ? state.holidays.map((h, i) => `
                <div class="surface-row flex items-center justify-between gap-3 px-4 py-3 stagger-item" style="--stagger-i: ${i}">
                    <div class="flex items-center gap-3 min-w-0">
                        <span class="holiday-date-pill num">${h.date.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })}</span>
                        <div class="min-w-0">
                            <div class="flex items-center gap-2 flex-wrap">
                                <span class="text-sm font-medium text-fg truncate">${h.name}</span>
                                ${h.facultativo ? `<span class="badge-warning">Ponto facultativo</span>` : ''}
                            </div>
                            <p class="text-xs text-fg-3 font-light mt-0.5 num">${h.date.getFullYear()} · ${h.type}</p>
                        </div>
                    </div>
                    <label class="premium-toggle shrink-0">
                        <input type="checkbox" value="${i}" checked class="hol-toggle" aria-label="Considerar ${h.name}">
                        <span class="toggle-slider"></span>
                    </label>
                </div>
            `).join('') : `
                <div class="md:col-span-2 surface-panel p-8 text-center">
                    <p class="text-fg-3 text-sm font-light">Nenhum feriado encontrado nesse intervalo.</p>
                </div>
            `}
        </div>

        <div class="step-actions">
            <button id="btn-back-3" type="button" class="btn-back">
                <i data-lucide="arrow-left" class="w-4 h-4" aria-hidden="true"></i>
                <span>Voltar</span>
            </button>
            <button id="btn-next-3" type="button" class="btn-primary-pill">
                <span>Montar melhor roteiro</span>
                <i data-lucide="arrow-right" class="w-4 h-4" aria-hidden="true"></i>
            </button>
        </div>
    `;

    const countEl = document.getElementById('holidays-active-count');
    container.querySelectorAll('.hol-toggle').forEach(cb => {
        cb.addEventListener('change', () => {
            if (!countEl) return;
            const checkedCount = container.querySelectorAll('.hol-toggle:checked').length;
            countEl.textContent = `${checkedCount} de ${totalHols}`;
        });
    });

    document.getElementById('btn-back-3').onclick = () => showStep(2, -1);

    document.getElementById('btn-next-3').onclick = () => {
        const toggles = container.querySelectorAll('.hol-toggle');
        const activeIdx = Array.from(toggles).filter(t => t.checked).map(t => parseInt(t.value, 10));
        state.activeHolidays = activeIdx.reduce((acc, idx) => {
            const h = state.holidays[idx];
            acc[h.date.toISOString().split('T')[0]] = h.name;
            return acc;
        }, {});

        goToStep4();
    };

    if (window.lucide) window.lucide.createIcons();
}

// --- Step 4: Roteiro e Sugestões ---
function goToStep4() {
    state.optionsVisible = 10;
    renderStep4();
    showStep(4, 1);
}

function renderStep4() {
    const container = document.getElementById('step-4');

    const rests = logic.getRestDays(state.config.start, state.config.end);
    const lengths = logic.getCltLengths(state.saldo, state.selectedOps, state.periods, state.config.total);

    const options = [];
    let curr = new Date(state.config.start);
    while (curr <= state.config.end) {
        if (logic.isValidStart(curr, state.activeHolidays, rests, state.selectedOps)) {
            for (const l of lengths) {
                const end = new Date(curr);
                end.setDate(end.getDate() + l - 1);

                if (end <= state.config.end) {
                    const { totalDays, actualStart, actualEnd } = logic.calcGain(curr, l, state.activeHolidays, rests, state.config.end);

                    const overlap = state.selectedOps.some(sel => {
                        return !(actualEnd < sel.actualStart || actualStart > sel.actualEnd);
                    });

                    if (!overlap) {
                        options.push({
                            start: new Date(curr),
                            end: new Date(end),
                            length: l,
                            total: totalDays,
                            gain: totalDays - l,
                            efficiency: (totalDays - l) / l,
                            actualStart,
                            actualEnd
                        });
                    }
                }
            }
        }
        const next = new Date(curr);
        next.setDate(next.getDate() + 1);
        curr = next;
    }

    options.sort((a, b) => b.efficiency - a.efficiency || b.gain - a.gain);

    // Month filter: an option belongs to the month its requested leave starts in.
    const monthOf = date => logic.toYmd(date).slice(0, 7);
    const monthGain = {};
    options.forEach(op => {
        const m = monthOf(op.start);
        monthGain[m] = Math.max(monthGain[m] ?? 0, op.gain);
    });
    state.months = state.months.filter(m => m in monthGain);
    const filteredOps = state.months.length
        ? options.filter(op => state.months.includes(monthOf(op.start)))
        : options;

    const monthCells = [];
    for (let d = new Date(state.config.start.getFullYear(), state.config.start.getMonth(), 1); d <= state.config.end; d.setMonth(d.getMonth() + 1)) {
        const key = monthOf(d);
        const gain = monthGain[key];
        const available = gain !== undefined;
        const active = state.months.includes(key);
        const name = d.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' });
        const short = d.toLocaleDateString('pt-BR', { month: 'short' }).replace('.', '');
        monthCells.push(`
            <button type="button" class="preset-pill month-cell ${active ? 'is-active' : ''}" data-month="${key}" aria-pressed="${active}"
                aria-label="${name}, ${available ? `até ${gain} dias extras` : 'sem opções'}" ${available ? '' : 'disabled'}>
                <span>${short} ${key.slice(2, 4)}</span>
                <span class="month-cell-gain num">${available ? `+${gain}` : '–'}</span>
            </button>
        `);
    }

    const usedDays = state.config.total - state.saldo;
    const totalFolga = state.selectedOps.reduce((acc, op) => acc + op.total, 0);
    const totalGanhoExtra = Math.max(0, totalFolga - usedDays);
    const abonoDays = 30 - state.config.total;
    const isDone = state.saldo < 0.1;

    const visibleOps = filteredOps.slice(0, state.optionsVisible);
    const remaining = filteredOps.length - state.optionsVisible;
    const hasMore = remaining > 0;

    const mainBodyHtml = isDone ? `
        <div class="p-6 mb-6 metrics-panel-done conclude-card">
            <div class="grid grid-cols-2 sm:grid-cols-4 gap-5 py-1">
                <div>
                    <span class="block label-ui text-fg-3 mb-1">Dias pedidos</span>
                    <span class="num text-2xl sm:text-3xl font-light text-fg">${usedDays} <span class="text-xs text-fg-3">dias</span></span>
                </div>
                <div>
                    <span class="block label-ui text-fg-3 mb-1">Folga total</span>
                    <span class="num text-2xl sm:text-3xl font-medium text-positive">${totalFolga} <span class="text-xs text-positive">dias</span></span>
                </div>
                <div>
                    <span class="block label-ui text-fg-3 mb-1">Dias ganhos</span>
                    <span class="num text-2xl sm:text-3xl font-medium text-positive">+${totalGanhoExtra} <span class="text-xs text-positive">dias</span></span>
                </div>
                <div>
                    <span class="block label-ui text-fg-3 mb-1">Abono</span>
                    <span class="num text-2xl sm:text-3xl font-light text-fg">${abonoDays} <span class="text-xs text-fg-3">dias</span></span>
                </div>
            </div>
            <div class="mt-4 pt-4 border-t numera-divider">
                <p class="text-xs text-fg-2 leading-relaxed font-light">
                    Você recebe o terço constitucional sobre <span class="num text-fg font-medium">30 dias</span>${abonoDays > 0 ? ` mais o pagamento de <span class="num text-fg font-medium">${abonoDays} dias</span> vendidos` : ''}.
                </p>
            </div>
        </div>

        <div class="mb-6">
            <p class="label-ui text-fg-3 mb-3">Roteiro selecionado · ${state.selectedOps.length} ${state.selectedOps.length === 1 ? 'período' : 'períodos'}</p>
            <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                ${state.selectedOps.map((op, i) => `
                    <div class="final-period-card stagger-item" style="--stagger-i: ${i}">
                        <div>
                            <div class="flex items-center justify-between gap-2 mb-2.5">
                                <span class="label-ui text-fg-3 num">Período ${i + 1}</span>
                                <div class="flex items-center gap-1.5">
                                    <span class="badge-positive num">+${op.gain} extras</span>
                                    <button type="button" class="remove-op" data-idx="${i}" aria-label="Remover período ${i + 1}" style="min-width:34px;min-height:34px;">
                                        <i data-lucide="trash-2" class="w-4 h-4"></i>
                                    </button>
                                </div>
                            </div>
                            <p class="num text-lg font-medium text-fg">
                                ${op.length} dias pedidos → ${op.total} dias livres
                            </p>
                        </div>

                        <div class="final-period-dates">
                            <p class="num text-xs text-fg-2 flex items-center gap-2">
                                <i data-lucide="building-2" class="w-3.5 h-3.5 text-fg-3 shrink-0" aria-hidden="true"></i>
                                <span>Pedido RH: ${op.start.toLocaleDateString('pt-BR')} a ${op.end.toLocaleDateString('pt-BR')}</span>
                            </p>
                            <p class="num text-xs text-fg-2 flex items-center gap-2">
                                <i data-lucide="calendar-heart" class="w-3.5 h-3.5 text-positive shrink-0" aria-hidden="true"></i>
                                <span>Folga real: ${op.actualStart.toLocaleDateString('pt-BR')} a ${op.actualEnd.toLocaleDateString('pt-BR')}</span>
                            </p>
                        </div>
                    </div>
                `).join('')}
            </div>
        </div>
    ` : `
        <div class="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div class="lg:col-span-5 lg:sticky lg:top-24 space-y-4">
                <div class="p-5 surface-card">
                    <div class="grid grid-cols-3 gap-4 py-1">
                        <div>
                            <span class="block label-ui text-fg-3 mb-1">Pedidos</span>
                            <span class="num text-2xl sm:text-3xl font-light text-fg">${usedDays} <span class="text-xs text-fg-3">dias</span></span>
                        </div>
                        <div>
                            <span class="block label-ui text-fg-3 mb-1">Folga real</span>
                            <span class="num text-2xl sm:text-3xl font-medium text-positive">${totalFolga} <span class="text-xs text-positive">dias</span></span>
                        </div>
                        <div>
                            <span class="block label-ui text-fg-3 mb-1">Saldo livre</span>
                            <span class="num text-2xl sm:text-3xl font-light text-fg">${state.saldo} <span class="text-xs text-fg-3">dias</span></span>
                        </div>
                    </div>
                </div>

                ${state.selectedOps.length > 0 ? `
                    <div class="space-y-2.5">
                        <p class="label-ui text-fg-3">Períodos selecionados</p>
                        ${state.selectedOps.map((op, i) => `
                            <div class="op-card op-card-selected">
                                <div class="min-w-0">
                                    <p class="num text-sm font-medium text-fg mb-1.5">
                                        ${op.length} dias pedidos · ${op.total} dias de folga
                                    </p>
                                    <div class="flex flex-col gap-1">
                                        <p class="num text-xs text-fg-2 flex items-center gap-1.5">
                                            <i data-lucide="building-2" class="w-3.5 h-3.5 text-fg-3" aria-hidden="true"></i>
                                            RH: ${op.start.toLocaleDateString('pt-BR')} a ${op.end.toLocaleDateString('pt-BR')}
                                        </p>
                                        <p class="num text-xs text-fg-2 flex items-center gap-1.5">
                                            <i data-lucide="calendar-heart" class="w-3.5 h-3.5 text-positive" aria-hidden="true"></i>
                                            Folga: ${op.actualStart.toLocaleDateString('pt-BR')} a ${op.actualEnd.toLocaleDateString('pt-BR')}
                                        </p>
                                    </div>
                                </div>
                                <button type="button" class="remove-op" data-idx="${i}" aria-label="Remover período">
                                    <i data-lucide="trash-2" class="w-4 h-4"></i>
                                </button>
                            </div>
                        `).join('')}
                    </div>
                ` : ''}

                ${options.length > 0 ? `
                    <div class="p-5 surface-card">
                        <div class="flex items-center justify-between gap-3 mb-3">
                            <p id="months-label" class="label-ui text-fg-3">Em quais meses você quer sair?</p>
                            <button id="btn-clear-months" type="button" class="month-clear" ${state.months.length ? '' : 'hidden'}>Limpar</button>
                        </div>
                        <div class="month-grid" role="group" aria-labelledby="months-label">${monthCells.join('')}</div>
                        <p class="text-xs text-fg-3 font-light mt-3">O número é o máximo de dias extras para férias que começam no mês.</p>
                    </div>
                ` : ''}
            </div>

            <div class="lg:col-span-7">
                <div class="space-y-3">
                    <p class="label-ui text-fg-3">Melhores combinações</p>
                    ${visibleOps.length > 0 ? `
                        <div id="options-grid" class="grid grid-cols-1 gap-2.5">
                            ${visibleOps.map((op, i) => `
                                <button type="button" class="select-op text-left op-card op-card-interactive stagger-item" style="--stagger-i: ${i}" data-idx="${i}">
                                    <div class="min-w-0">
                                        <div class="flex items-center gap-2.5 flex-wrap mb-1.5">
                                            <span class="num text-sm font-medium text-fg">${op.length} dias de férias → ${op.total} dias de folga</span>
                                            <span class="badge-positive num">+${op.gain} extras</span>
                                        </div>
                                        <div class="flex flex-col sm:flex-row sm:gap-5 gap-1">
                                            <p class="num text-xs text-fg-2 flex items-center gap-1.5">
                                                <i data-lucide="building-2" class="w-3.5 h-3.5 text-fg-3" aria-hidden="true"></i>
                                                Pedido RH: ${op.start.toLocaleDateString('pt-BR')} a ${op.end.toLocaleDateString('pt-BR')}
                                            </p>
                                            <p class="num text-xs text-fg-2 flex items-center gap-1.5">
                                                <i data-lucide="calendar-heart" class="w-3.5 h-3.5 text-positive" aria-hidden="true"></i>
                                                Descanso real: ${op.actualStart.toLocaleDateString('pt-BR')} a ${op.actualEnd.toLocaleDateString('pt-BR')}
                                            </p>
                                        </div>
                                    </div>
                                    <i data-lucide="plus-circle" class="w-5 h-5 op-card-icon" aria-hidden="true"></i>
                                </button>
                            `).join('')}
                        </div>
                        ${hasMore ? `
                            <button id="btn-show-more" type="button" class="btn-secondary-pill">
                                <i data-lucide="chevron-down" class="w-4 h-4" aria-hidden="true"></i>
                                <span>Mostrar mais ${Math.min(10, remaining)} opções</span>
                            </button>
                        ` : ''}
                    ` : `
                        <div class="surface-panel p-6 text-center">
                            <p class="text-sm text-fg-2 font-light">Nenhuma combinação válida cabe no intervalo restante. Remova um período ou ajuste as datas.</p>
                        </div>
                    `}
                </div>
            </div>
        </div>
    `;

    container.innerHTML = `
        <div class="flex flex-wrap items-end justify-between gap-4 mb-6">
            <div>
                <p class="label-ui wizard-eyebrow">Passo 4 de 4</p>
                <h2 class="wizard-heading" style="margin-bottom:0.35rem;">
                    ${isDone ? 'Roteiro <span class="font-semibold">finalizado</span>' : 'Monte seu <span class="font-semibold">roteiro</span>'}
                </h2>
                <p class="text-sm font-light text-fg-2">
                    ${isDone
                        ? 'Todos os seus dias foram distribuídos com o maior ganho de descanso.'
                        : `Escolha o período ${state.selectedOps.length + 1} de ${state.periods}. Clique em uma opção para adicionar ao roteiro.`}
                </p>
            </div>
            <div class="surface-panel px-4 py-2.5 text-right shrink-0">
                <span class="block label-ui text-fg-3">Saldo restante</span>
                <span class="num text-lg font-medium text-fg">${state.saldo} / ${state.config.total} dias</span>
            </div>
        </div>

        ${mainBodyHtml}

        <div class="step-actions">
            <button id="btn-back-4" type="button" class="btn-back">
                <i data-lucide="arrow-left" class="w-4 h-4" aria-hidden="true"></i>
                <span>Feriados</span>
            </button>
            <button id="btn-restart" type="button" class="btn-primary-pill">
                <i data-lucide="rotate-ccw" class="w-4 h-4" aria-hidden="true"></i>
                <span>Simular outro período</span>
            </button>
        </div>
    `;

    container.querySelectorAll('.select-op').forEach(btn => {
        btn.onclick = () => {
            const idx = parseInt(btn.dataset.idx, 10);
            const op = filteredOps[idx];
            state.selectedOps.push(op);
            state.selectedOps.sort((a, b) => a.start - b.start);
            state.saldo -= op.length;
            state.optionsVisible = 10;
            renderStep4();
        };
    });

    container.querySelectorAll('.remove-op').forEach(btn => {
        btn.onclick = () => {
            const idx = parseInt(btn.dataset.idx, 10);
            const op = state.selectedOps.splice(idx, 1)[0];
            state.saldo += op.length;
            state.optionsVisible = 10;
            renderStep4();
        };
    });

    const setMonths = (months, focusKey) => {
        state.months = months;
        state.optionsVisible = 10;
        // Without this the whole step replays its entrance on every filter click.
        container.classList.remove('step-enter-forward', 'step-enter-backward');
        renderStep4();
        // The re-render replaces the buttons, so hand keyboard focus back.
        container.querySelector(`[data-month="${focusKey}"]`)?.focus({ preventScroll: true });
    };

    container.querySelectorAll('[data-month]').forEach(btn => {
        btn.onclick = () => {
            const m = btn.dataset.month;
            setMonths(state.months.includes(m) ? state.months.filter(x => x !== m) : [...state.months, m], m);
        };
    });

    const clearMonthsBtn = document.getElementById('btn-clear-months');
    if (clearMonthsBtn) clearMonthsBtn.onclick = () => setMonths([], state.months[0]);

    const showMoreBtn = document.getElementById('btn-show-more');
    if (showMoreBtn) {
        showMoreBtn.onclick = () => {
            state.optionsVisible += 10;
            renderStep4();
        };
    }

    document.getElementById('btn-back-4').onclick = () => showStep(3, -1);

    document.getElementById('btn-restart').onclick = () => {
        state.selectedOps = [];
        state.saldo = 30;
        syncDaysUI(30);
        showStep(1, -1);
    };

    if (window.lucide) window.lucide.createIcons();
}

init();
