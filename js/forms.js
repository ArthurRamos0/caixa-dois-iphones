function form(title, fields, onSave, onDelete) {
    const dialog = $('#dlg');

    const fieldsHtml = fields
        .map((field) => {
            let control;

            if (field.t === 'select') {
                control = `<select name="${field.k}">${field.o
                    .map((option) => {
                        const value = option.v ?? option;
                        const label = option.l ?? option;
                        const selected = value == field.d ? ' selected' : '';

                        return `<option value="${esc(value)}"${selected}>${esc(label)}</option>`;
                    })
                    .join('')}</select>`;
            } else {
                const numberAttributes =
                    field.t === 'number'
                        ? ` step="0.01" min="${field.min ?? 0}"${field.max != null ? ` max="${field.max}"` : ''} inputmode="decimal"`
                        : '';
                const dataListAttributes = field.list
                    ? ` list="dl-${field.k}" autocomplete="off"`
                    : '';
                const fileAttributes =
                    field.t === 'file' ? ' accept="image/*"' : '';
                const required = field.r !== false ? ' required' : '';

                control = `<input name="${field.k}" type="${field.t || 'text'}"
        ${numberAttributes}${dataListAttributes}${fileAttributes}${required}
        value="${esc(field.d)}">`;

                if (field.list) {
                    control += `<datalist id="dl-${field.k}">
          ${field.list.map((item) => `<option value="${item}">`).join('')}
        </datalist>`;
                }
            }

            return `<label>${field.l}${control}</label>`;
        })
        .join('');

    dialog.innerHTML = `
    <form method="dialog" class="data-form">
      <h3 style="margin:0;font-size:18px;color:var(--tx)">${esc(title)}</h3>
      ${fieldsHtml}
      <div class="row modal-actions" style="margin-top:20px;justify-content:flex-end">
        ${
            onDelete
                ? '<button type="button" class="b r" id="del" style="margin-right:auto">Excluir</button>'
                : ''
        }
        <button type="button" class="b g" id="form-cancel">Cancelar</button>
        <button class="b">Salvar</button>
      </div>
    </form>`;

    dialog
        .querySelector('#form-cancel')
        .addEventListener('click', () => dialog.close());

    dialog.querySelector('form').onsubmit = async (event) => {
        event.preventDefault();
        const formElement = event.target;
        if (formElement.dataset.submitting === 'true') return;
        formElement.dataset.submitting = 'true';
        const submitButton = formElement.querySelector(
            'button:not([type="button"])',
        );
        if (submitButton) submitButton.disabled = true;

        const data = Object.fromEntries(new FormData(formElement));
        const candidate = JSON.parse(JSON.stringify(appState));

        try {
            for (const key in data) {
                if (data[key] instanceof File) {
                    if (data[key].size > 10_000_000)
                        throw new Error('imagem excessivamente grande');
                    data[key] = data[key].size ? await shrink(data[key]) : '';
                }
            }

            if (onSave(candidate, data) === false) return;
            if (!validateState(candidate))
                throw new Error('dados inválidos ou incompletos');
            if (!saveStoredState(candidate)) return;

            appState = candidate;
            dialog.close();
            render();
            toast('Salvo', 'success');
        } catch (error) {
            toast('Erro: ' + error.message, 'error');
        } finally {
            delete formElement.dataset.submitting;
            if (submitButton) submitButton.disabled = false;
        }
    };

    if (onDelete) {
        dialog.querySelector('#del').addEventListener('click', () => {
            const succeeded = ask(
                'Excluir definitivamente?',
                (candidate) => onDelete(candidate),
                'Exclusão concluída',
            );
            if (succeeded) dialog.close();
        });
    }

    dialog.showModal();
}

function renderPhoneFields(phone = {}) {
    return [
        createSelectField('model', 'Modelo', MODELS, phone.model, true),
        createSelectField('cap', 'Armazenamento', CAPACITIES, phone.cap),
        createSelectField('color', 'Cor', COLORS, phone.color),
        createNumberField([
            'bat',
            'Saúde da bateria (%)',
            { r: false, d: phone.bat ?? '', max: 100 },
        ]),
        createSelectField(
            'cond',
            'Estado de conservação',
            CONDITIONS,
            phone.cond || 'Seminovo',
            true,
        ),
        createNumberField(['cost', 'Valor pago (R$)', { d: phone.cost ?? '' }]),
        createDateField(phone.date),
        createTextField('acc', 'Acessórios que vieram junto', phone.acc),
        createTextField('obs', 'Observações (opcional)', phone.obs),
        {
            k: 'photo',
            l:
                'Foto do aparelho (opcional)' +
                (phone.photo
                    ? ' – já tem foto; escolha outra para trocar'
                    : ''),
            t: 'file',
            r: false,
        },
    ];
}

const normalizePhoneForm = (data, existingPhoto) => {
    const cost = moneyToCents(data.cost);
    if (!Number.isSafeInteger(cost) || cost < 0)
        throw new Error(
            'valor pago inválido ou com mais de duas casas decimais',
        );

    const battery = data.bat === '' ? '' : Number(data.bat);
    if (
        battery !== '' &&
        (!Number.isFinite(battery) || battery < 0 || battery > 100)
    )
        throw new Error('saúde da bateria inválida');
    if (!validDate(data.date)) throw new Error('data inválida');

    const result = {
        ...data,
        model: String(data.model || '').trim(),
        cap: String(data.cap || '').trim(),
        color: String(data.color || '').trim(),
        cond: String(data.cond || '').trim(),
        acc: String(data.acc || '').trim(),
        obs: String(data.obs || '').trim(),
        cost: centsToMoney(cost),
        bat: battery,
    };

    if (!result.model || !result.cond)
        throw new Error('modelo e conservação são obrigatórios');
    if (!result.photo) {
        if (existingPhoto) result.photo = existingPhoto;
        else delete result.photo;
    }
    return result;
};
