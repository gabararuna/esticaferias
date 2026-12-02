import * as logic from './logic.js';

const STEP_LABELS = ['Período', 'Feriados', 'Sugestões'];

// --- Step Header ---
function updateStepHeader(step) {
    [1, 2, 3].forEach(i => {
        const bar = document.getElementById(`bar-${i}`);
        if (bar) bar.classList.toggle('active', i <= step);

        ['desktop', 'mobile'].forEach(scope => {
            const topBarSeg = document.getElementById(`topbar-step-${scope}-${i}`);
            if (!topBarSeg) return;
            topBarSeg.classList.remove('is-done', 'is-active');
            if (i < step) topBarSeg.classList.add('is-done');
            else if (i === step) topBarSeg.classList.add('is-active');
        });
    });

    const labelText = step > 0 ? STEP_LABELS[step - 1] || '' : '';
    const desktopWrap = document.getElementById('topbar-steps-desktop');
    const mobileWrap = document.getElementById('topbar-steps-mobile');
    const desktopLabel = document.getElementById('topbar-step-label-desktop');
    const mobileLabel = document.getElementById('topbar-step-label-mobile');

    if (desktopLabel) desktopLabel.textContent = labelText;
    if (mobileLabel) mobileLabel.textContent = labelText;
    if (desktopWrap) desktopWrap.classList.toggle('is-visible', step > 0);
    if (mobileWrap) mobileWrap.classList.toggle('is-visible', step > 0);
}

function replayStepAnimation(el, dir = 1) {
    if (!el) return;
    el.classList.remove('step-enter', 'step-enter-forward', 'step-enter-backward', 'app-rise', 'app-rise-delay');
    void el.offsetWidth;
    el.classList.add(dir < 0 ? 'step-enter-backward' : 'step-enter-forward');
}

// --- Welcome Screen ---
(function setupWelcome() {
    const screen = document.getElementById('welcome-screen');
    const cta = document.getElementById('welcome-cta');
    const appBody = document.getElementById('app-body');
    const brandBtn = document.getElementById('topbar-brand-btn');
    const appHeader = document.getElementById('app-header');
    const step1 = document.getElementById('step-1');

    if (!screen || !cta || !appBody) return;

    cta.addEventListener('click', () => {
        screen.classList.remove('slide-in');
        screen.classList.add('fade-out');
        setTimeout(() => {
            screen.style.display = 'none';
            appBody.classList.remove('app-body-hidden');
            appBody.classList.add('app-body-visible');
            if (brandBtn) brandBtn.disabled = false;
            updateStepHeader(1);
            if (appHeader) {
                appHeader.classList.remove('app-rise');
                void appHeader.offsetWidth;
                appHeader.classList.add('app-rise');
            }
            if (step1) {
                step1.classList.remove('step-enter', 'step-enter-forward', 'step-enter-backward', 'app-rise-delay');
                void step1.offsetWidth;
                step1.classList.add('app-rise-delay');
            }
            if (typeof window.numeraInitAds === 'function') {
                window.numeraInitAds(appBody);
            }
        }, 240);
    });

    if (brandBtn) {
        brandBtn.addEventListener('click', () => {
            if (brandBtn.disabled) return;
            appBody.classList.add('app-body-hidden');
            appBody.classList.remove('app-body-visible');
            screen.classList.remove('fade-out');
            screen.style.display = '';
            screen.classList.remove('slide-in');
            void screen.offsetWidth;
            screen.classList.add('slide-in');
            brandBtn.disabled = true;
            updateStepHeader(0);
            window.scrollTo({ top: 0, behavior: 'auto' });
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
    step: 1,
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
        console.error("Initialization failed:", err);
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

// Hero section was removed — welcome screen handles the landing presentation.
function toggleHero() {}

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
        if (city.toLowerCase() === targetCity.toLowerCase()) opt.selected = true;
        selector.appendChild(opt);
    });
}

async function tryGeolocation() {
    if (!navigator.geolocation) return;

    navigator.geolocation.getCurrentPosition(async (pos) => {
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
        } catch (e) { console.warn("Geolocation reverse mapping failed", e); }
    });
}

function setupEventListeners() {
    const startInput = document.getElementById('input-start');
    const endInput = document.getElementById('input-end');
    const daysRange = document.getElementById('input-days');
    const daysLabel = document.getElementById('days-value');
    const cltWarning = document.getElementById('clt-warning');
    const partialWarning = document.getElementById('partial-sale-warning');

    startInput.onchange = () => {
        const date = parseYmd(startInput.value);
        if (date) {
            const newEnd = new Date(date);
            newEnd.setFullYear(newEnd.getFullYear() + 1);
            setYmd(endInput, newEnd);
        }
    };

    document.getElementById('select-state').onchange = (e) => populateCities(e.target.value);

    daysRange.oninput = (e) => {
        const val = parseInt(e.target.value);
        daysLabel.textContent = val;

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
    };

    document.getElementById('btn-next-1').onclick = () => goToStep2();
}

// --- Step Transitions ---

async function goToStep2() {
    const startInput = parseYmd(document.getElementById('input-start').value);
    const endInput = parseYmd(document.getElementById('input-end').value);
    const uf = document.getElementById('select-state').value;
    const city = document.getElementById('select-city').value;
    const total = parseInt(document.getElementById('input-days').value);

    if (!startInput || !endInput || !uf || !city) {
        alert("Preencha todos os campos!");
        return;
    }

    state.config = { start: startInput, end: endInput, uf, city, total };
    state.saldo = total;

    const hols = await logic.getCompleteHolidays(
        startInput, endInput, uf, city, state.data.municipalHolidays
    );
    state.holidays = hols.sort((a, b) => a.date - b.date);

    state.step = 2;
    toggleHero(false);
    updateStepHeader(2);
    renderStep2();
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

function renderStep2() {
    const container = document.getElementById('step-2');
    container.classList.remove('hidden');
    document.getElementById('step-1').classList.add('hidden');
    replayStepAnimation(container);

    container.innerHTML = `
        <div class="flex items-center justify-between gap-4 mb-6">
            <div class="flex items-center gap-4">
                <div class="step-badge num">02</div>
                <h3 class="text-xl font-medium text-fg">Gerenciar Feriados</h3>
            </div>
            <button id="btn-back-2" type="button" class="btn-ghost">
                <i data-lucide="arrow-left" class="w-4 h-4"></i> Voltar
            </button>
        </div>

        <p class="text-sm text-fg-2 mb-8 font-light">Desmarque os feriados que você deseja desconsiderar no cálculo.</p>

        <div class="space-y-3 mb-10">
            ${state.holidays.length > 0 ? state.holidays.map((h, i) => `
                <div class="surface-row flex items-center justify-between p-4 sm:p-5">
                    <div class="flex flex-col gap-1.5">
                        <div class="flex items-center gap-2 flex-wrap">
                            <span class="text-sm font-medium text-fg">${h.name}</span>
                            ${h.facultativo ? `<span class="badge-warning">Ponto Facultativo</span>` : ''}
                        </div>
                        <span class="label-ui num text-fg-3">${h.date.toLocaleDateString('pt-BR')} • ${h.type}</span>
                    </div>
                    <label class="premium-toggle ml-4 shrink-0">
                        <input type="checkbox" value="${i}" checked class="hol-toggle">
                        <span class="toggle-slider"></span>
                    </label>
                </div>
            `).join('') : '<p class="text-center py-10 text-fg-3 text-sm italic font-light">Nenhum feriado encontrado neste período.</p>'}
        </div>

        <button id="btn-next-2" type="button" class="w-full glass-btn btn-primary label-ui">
            Avançar
        </button>
    `;

    document.getElementById('btn-back-2').onclick = () => {
        state.step = 1;
        toggleHero(true);
        updateStepHeader(1);
        document.getElementById('step-2').classList.add('hidden');
        const step1 = document.getElementById('step-1');
        step1.classList.remove('hidden');
        replayStepAnimation(step1, -1);
    };

    document.getElementById('btn-next-2').onclick = () => {
        const toggles = document.querySelectorAll('.hol-toggle');
        const activeIdx = Array.from(toggles).filter(t => t.checked).map(t => parseInt(t.value));
        state.activeHolidays = activeIdx.reduce((acc, idx) => {
            const h = state.holidays[idx];
            acc[h.date.toISOString().split('T')[0]] = h.name;
            return acc;
        }, {});

        goToStep3();
    };

    if (window.lucide) window.lucide.createIcons();
}

function goToStep3() {
    state.step = 3;
    state.optionsVisible = 10;
    updateStepHeader(3);
    renderStep3();
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

function renderStep3() {
    const container = document.getElementById('step-3');
    container.classList.remove('hidden');
    document.getElementById('step-2').classList.add('hidden');
    replayStepAnimation(container);

    const rests = logic.getRestDays(state.config.start, state.config.end);
    const lengths = logic.getCltLengths(state.saldo, state.selectedOps);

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

    const usedDays = state.config.total - state.saldo;
    const totalFolga = state.selectedOps.reduce((acc, op) => acc + op.total, 0);
    const abonoDays = 30 - state.config.total;

    const isDone = state.saldo < 0.1;

    let metricsHtml = '';
    if (isDone) {
        metricsHtml = `
            <div class="p-6 metrics-panel-done space-y-6 animate-fade-in">
                <h4 class="label-ui text-positive text-center">Planejamento Finalizado</h4>
                <div class="grid grid-cols-3 gap-4 py-2">
                     <div class="text-center">
                         <span class="block label-ui text-fg-3 mb-1">Solicitado</span>
                         <span class="num text-2xl font-light text-fg">${usedDays} <span class="text-xs font-light text-fg-3">dias</span></span>
                     </div>
                     <div class="text-center">
                         <span class="block label-ui text-fg-3 mb-1">Folga Real</span>
                         <span class="num text-2xl font-medium text-positive">${totalFolga} <span class="text-xs font-light text-positive">dias</span></span>
                     </div>
                     <div class="text-center">
                         <span class="block label-ui text-fg-3 mb-1">Abono</span>
                         <span class="num text-2xl font-light text-fg">${abonoDays} <span class="text-xs font-light text-fg-3">dias</span></span>
                     </div>
                </div>
                <div class="pt-4 border-t numera-divider text-center">
                    <p class="text-xs text-fg-2 leading-relaxed font-light italic">
                         Você receberá o Terço Constitucional sobre <span class="num">30</span> dias + pagamento dos <span class="num">${abonoDays}</span> dias de abono.
                    </p>
                </div>
            </div>
        `;
    } else {
        metricsHtml = `
            <div class="p-6 surface-panel space-y-6">
                <h4 class="label-ui text-fg-3 text-center">Planejamento Atual</h4>
                <div class="grid grid-cols-2 gap-8 py-2">
                     <div class="text-center">
                         <span class="block label-ui text-fg-3 mb-1">Total Solicitado</span>
                         <span class="num text-3xl font-light text-fg">${usedDays} <span class="text-sm font-light text-fg-3">dias</span></span>
                     </div>
                     <div class="text-center">
                         <span class="block label-ui text-fg-3 mb-1">Descanso Efetivo</span>
                         <span class="num text-3xl font-light text-positive">${totalFolga} <span class="text-sm font-light text-positive">dias</span></span>
                     </div>
                </div>
            </div>
        `;
    }

    container.innerHTML = `
        <div class="glass-card p-6 sm:p-10 space-y-8 ${isDone ? 'conclude-card' : ''}">
            <div class="flex flex-wrap justify-between items-center gap-4">
                <div class="flex items-center gap-4">
                    <div class="step-badge num">03</div>
                    <h3 class="text-xl font-medium text-fg">${isDone ? 'Resultado Final' : 'Definir Períodos'}</h3>
                </div>
                <div class="text-right">
                    <span class="block label-ui text-fg-3 mb-1">Saldo Remanescente</span>
                    <span class="num text-xl font-medium text-fg">${state.saldo} / ${state.config.total} dias</span>
                </div>
            </div>

            ${metricsHtml}

            ${state.selectedOps.length > 0 ? `
                <div class="space-y-4">
                    <div class="flex items-center justify-between">
                         <span class="label-ui text-fg-3">Roteiro Selecionado</span>
                    </div>
                    ${state.selectedOps.map((op, i) => `
                        <div class="op-card op-card-selected">
                            <div>
                                <p class="num text-sm font-medium text-fg">${op.length} dias de férias</p>
                                <div class="flex flex-col gap-1 mt-2">
                                    <p class="num text-xs text-fg-2 flex items-center gap-2">
                                        <i data-lucide="building-2" class="w-3.5 h-3.5 text-fg-3"></i>
                                        RH: ${op.start.toLocaleDateString('pt-BR')} — ${op.end.toLocaleDateString('pt-BR')}
                                    </p>
                                    <p class="num text-xs text-fg-2 flex items-center gap-2">
                                        <i data-lucide="calendar-heart" class="w-3.5 h-3.5 text-positive"></i>
                                        Folga real: ${op.actualStart.toLocaleDateString('pt-BR')} — ${op.actualEnd.toLocaleDateString('pt-BR')}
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

            ${!isDone ? (() => {
                const visibleOps = options.slice(0, state.optionsVisible);
                const remaining = options.length - state.optionsVisible;
                const hasMore = remaining > 0;
                return `
                <div class="space-y-6">
                    <h4 class="label-ui text-fg-3 text-center">Melhores Sugestões</h4>
                    <div id="options-grid" class="grid grid-cols-1 gap-3.5">
                        ${visibleOps.map((op, i) => `
                            <button type="button" class="select-op text-left op-card op-card-interactive stagger-item" style="--stagger-i: ${i}" data-idx="${i}">
                                <div>
                                    <div class="flex items-center gap-3 flex-wrap mb-2">
                                        <span class="num text-sm font-medium text-fg">Tire ${op.length} dias e folgue ${op.total}!</span>
                                        <span class="badge-positive num">+${op.gain} extra</span>
                                    </div>
                                    <div class="flex flex-col gap-1">
                                        <p class="num text-xs text-fg-2 flex items-center gap-2">
                                            <i data-lucide="building-2" class="w-3.5 h-3.5 text-fg-3"></i>
                                            Sugestão RH: ${op.start.toLocaleDateString('pt-BR')} — ${op.end.toLocaleDateString('pt-BR')}
                                        </p>
                                        <p class="num text-xs text-fg-2 flex items-center gap-2">
                                            <i data-lucide="calendar-heart" class="w-3.5 h-3.5 text-positive"></i>
                                            Período de folga: ${op.actualStart.toLocaleDateString('pt-BR')} — ${op.actualEnd.toLocaleDateString('pt-BR')}
                                        </p>
                                    </div>
                                </div>
                                <i data-lucide="plus-circle" class="w-5 h-5 op-card-icon"></i>
                            </button>
                        `).join('')}
                    </div>
                    ${hasMore ? `
                        <button id="btn-show-more" type="button" class="glass-btn w-full label-ui">
                            <i data-lucide="chevron-down" class="w-4 h-4"></i>
                            Mostrar mais ${Math.min(10, remaining)} opções
                        </button>
                    ` : ''}
                </div>
                `;
            })() : ''}

            <div class="pt-8 border-t numera-divider flex gap-4">
                <button id="btn-restart" type="button" class="flex-1 glass-btn label-ui">
                    Resetar e Recalcular
                </button>
            </div>
        </div>
    `;

    container.querySelectorAll('.select-op').forEach(btn => {
        btn.onclick = () => {
            const idx = parseInt(btn.dataset.idx);
            const op = options[idx];
            state.selectedOps.push(op);
            state.selectedOps.sort((a, b) => a.start - b.start);
            state.saldo -= op.length;
            state.optionsVisible = 10;
            renderStep3();
        };
    });

    container.querySelectorAll('.remove-op').forEach(btn => {
        btn.onclick = () => {
            const idx = parseInt(btn.dataset.idx);
            const op = state.selectedOps.splice(idx, 1)[0];
            state.saldo += op.length;
            state.optionsVisible = 10;
            renderStep3();
        };
    });

    const showMoreBtn = document.getElementById('btn-show-more');
    if (showMoreBtn) {
        showMoreBtn.onclick = () => {
            state.optionsVisible += 10;
            renderStep3();
        };
    }

    document.getElementById('btn-restart').onclick = () => {
        state.step = 1;
        toggleHero(true);
        updateStepHeader(1);
        state.selectedOps = [];
        state.saldo = 30;
        document.getElementById('step-3').classList.add('hidden');
        const step1 = document.getElementById('step-1');
        step1.classList.remove('hidden');
        replayStepAnimation(step1, -1);
    };

    if (window.lucide) window.lucide.createIcons();
}

init();
