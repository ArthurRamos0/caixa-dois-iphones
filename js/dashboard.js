/* ================================================================
   CAIXA DOIS – INDICADORES E GRÁFICOS
   Responsável pelos KPIs, gráfico mensal e tratamento de imagens.
   ================================================================ */

/* ---------------------------------------------------------------
   1. CARD DE INDICADOR
   --------------------------------------------------------------- */
const KPI = (label, value, colors, subtitle, extraClass) => {
    const icons = {
        'Total desembolsado': '↓',
        Faturamento: '↗',
        'Lucro realizado': '◆',
        'Investido em estoque': '◫',
        Comprados: '＋',
        Vendidos: '✓',
        Disponíveis: '◉',
    };

    return `
  <div class="card ${extraClass || 'kpi-mini'}"
    ${extraClass === 'big' ? 'style="--c:var(--' + colors[1] + ')"' : ''}>
    <div class="kpi-top">
      <div class="k">${label}</div>
      <span class="kpi-icon">${icons[label] || '•'}</span>
    </div>
    <div class="v ${colors[0] || ''}">${value}</div>
    ${subtitle ? `<div class="k kpi-sub">${subtitle}</div>` : ''}
  </div>`;
};

/* ---------------------------------------------------------------
   2. DADOS E GRÁFICO MENSAL
   --------------------------------------------------------------- */
function chart() {
    const months = [];
    const now = new Date();

    for (let i = 5; i >= 0; i--) {
        const date = new Date(now.getFullYear(), now.getMonth() - i, 1);
        months.push(
            `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`,
        );
    }

    const data = months.map((month) => {
        const sales = S.ph.filter(
            (phone) => phone.sale && phone.sale.date.slice(0, 7) === month,
        );

        return {
            m: month,
            v: [
                centsToMoney(
                    sumCents(S.ph, (phone) => {
                        const purchase =
                            phone.date.slice(0, 7) === month
                                ? moneyToCents(phone.cost)
                                : 0;
                        const expenses = sumCents(phone.exp || [], (expense) =>
                            (expense.d || phone.date).slice(0, 7) === month
                                ? moneyToCents(expense.v)
                                : 0,
                        );
                        const total = purchase + expenses;
                        if (!Number.isSafeInteger(total))
                            throw new Error(
                                'total mensal fora do limite seguro',
                            );
                        return total;
                    }),
                ),
                centsToMoney(
                    sumCents(sales, (phone) => moneyToCents(phone.sale.v)),
                ),
                centsToMoney(
                    sumCents(sales, (phone) => {
                        const expenseCents = sumCents(
                            phone.exp || [],
                            (expense) => moneyToCents(expense.v),
                        );
                        const costCents =
                            moneyToCents(phone.cost) + expenseCents;
                        return safeSubtractCents(
                            moneyToCents(phone.sale.v),
                            costCents,
                        );
                    }),
                ),
            ],
        };
    });

    const maxValue = Math.max(
        1,
        ...data.flatMap((item) => item.v.map(Math.abs)),
    );

    const colors = ['--rd', '--pr', '--gn'];
    CH = data;

    const bars = data
        .map(
            (item, index) => `
    <g class="mo" data-month-index="${index}" tabindex="0" role="button"
      aria-label="Ver detalhes de ${item.m.slice(5)}/${item.m.slice(0, 4)}">
      <rect x="${index * 60 + 2}" y="8" width="56" height="136" fill="transparent" />
      ${item.v
          .map((value, series) => {
              const height =
                  value === 0 ? 0 : (Math.abs(value) / maxValue) * 64;

              return `<rect
          x="${index * 60 + 12 + series * 15}"
          y="${value < 0 ? 86 : 86 - height}"
          width="11"
          height="${height}"
          rx="3"
          fill="var(${colors[series]})"
          aria-hidden="true" />`;
          })
          .join('')}
      <text x="${index * 60 + 38}" y="166" text-anchor="middle"
        font-size="11" font-weight="600" fill="var(--mu)">${item.m.slice(5)}/${item.m.slice(2, 4)}</text>
    </g>`,
        )
        .join('');

    return `
    <div class="chart-wrap">
    <svg viewBox="0 0 360 178" role="img" aria-label="Evolução mensal">
      ${bars}
      <line x1="0" x2="360" y1="86" y2="86" stroke="var(--bd)" stroke-width="1" />
    </svg>
    </div>
    <div class="lg">
      <span><i style="background:var(--rd)"></i>Gastos</span>
      <span><i style="background:var(--pr)"></i>Faturamento</span>
      <span><i style="background:var(--gn)"></i>Lucro</span>
    </div>
    <div id="tip" class="tip">Toque em um mês para ver os valores</div>`;
}

let CH = [];

/* ---------------------------------------------------------------
   3. DETALHE DO MÊS SELECIONADO
   --------------------------------------------------------------- */
function tip(index) {
    const element = $('#tip');
    const month = CH[index];

    if (!element || !month) return;

    const names = ['Gastos', 'Faturamento', 'Lucro'];
    const variables = ['--rd', '--pr', '--gn'];

    element.replaceChildren();
    const title = document.createElement('b');
    title.textContent = month.m.slice(5) + '/' + month.m.slice(0, 4);
    element.append(title, document.createElement('br'));

    month.v.forEach((value, series) => {
        const span = document.createElement('span');
        span.style.color = `var(${variables[series]})`;
        span.append(document.createTextNode(names[series] + ' '));
        const strong = document.createElement('b');
        strong.textContent = R(value);
        span.append(strong);
        element.append(span);
        if (series < month.v.length - 1)
            element.append(document.createTextNode(' · '));
    });

    document.querySelectorAll('.mo').forEach((graphic, graphicIndex) => {
        graphic.style.opacity = graphicIndex === index ? 1 : 0.45;
    });
}

/* ---------------------------------------------------------------
   4. REDUÇÃO DE IMAGENS ANTES DO ARMAZENAMENTO
   --------------------------------------------------------------- */
const shrink = (file) =>
    new Promise((resolve, reject) => {
        if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
            reject(new Error('tipo de imagem inválido'));
            return;
        }
        if (file.size > 10_000_000) {
            reject(new Error('imagem excessivamente grande'));
            return;
        }
        const reader = new FileReader();

        reader.onload = () => {
            const image = new Image();

            image.onload = () => {
                const scale = Math.min(
                    1,
                    640 / Math.max(image.width, image.height),
                );

                const canvas = document.createElement('canvas');
                canvas.width = Math.round(image.width * scale);
                canvas.height = Math.round(image.height * scale);

                canvas
                    .getContext('2d')
                    .drawImage(image, 0, 0, canvas.width, canvas.height);

                resolve(canvas.toDataURL('image/jpeg', 0.72));
            };

            image.onerror = () => reject(new Error('imagem inválida'));
            image.src = reader.result;
        };

        reader.onerror = () => reject(new Error('falha ao ler a foto'));
        reader.readAsDataURL(file);
    });

function bindChartInteractions() {
    document.querySelectorAll('.mo[data-month-index]').forEach((group) => {
        const show = () => tip(Number(group.dataset.monthIndex));
        group.addEventListener('mouseenter', show);
        group.addEventListener('focus', show);
        group.addEventListener('click', show);
        group.addEventListener('keydown', (event) => {
            if (event.key === 'Enter' || event.key === ' ') {
                event.preventDefault();
                show();
            }
        });
    });
}
