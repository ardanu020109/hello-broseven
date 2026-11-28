/* Hello BroSeven! - semua isian tanggal tampil dd/mm/yyyy. Nilai yang dikirim ke server tetap yyyy-mm-dd. */
(function () {
    'use strict';

    var valueDesc = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value');

    function isoToDisplay(iso) {
        var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || '');
        return m ? m[3] + '/' + m[2] + '/' + m[1] : '';
    }

    function parseDisplay(txt) {
        var m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(txt);
        if (!m) { return null; }
        var d = +m[1], mo = +m[2], y = +m[3];
        var dt = new Date(y, mo - 1, d);
        if (dt.getFullYear() !== y || dt.getMonth() !== mo - 1 || dt.getDate() !== d) { return null; }
        return m[3] + '-' + m[2] + '-' + m[1];
    }

    function mask(raw) {
        var digits = raw.replace(/\D/g, '').slice(0, 8);
        var out = digits.slice(0, 2);
        if (digits.length > 2) { out += '/' + digits.slice(2, 4); }
        if (digits.length > 4) { out += '/' + digits.slice(4); }
        return out;
    }

    function fire(el) { el.dispatchEvent(new Event('change', { bubbles: true })); }

    function enhance(orig) {
        if (orig.dataset.hbDate === '1' || orig.classList.contains('hb-date-picker') || orig.hasAttribute('data-no-hbdate')) { return; }
        orig.dataset.hbDate = '1';

        var wrap = document.createElement('div');
        wrap.className = 'input-group hb-date';

        var text = document.createElement('input');
        text.type = 'text';
        text.className = orig.className;
        text.placeholder = 'dd/mm/yyyy';
        text.maxLength = 10;
        text.setAttribute('inputmode', 'numeric');
        text.autocomplete = 'off';
        text.required = orig.required;
        text.disabled = orig.disabled;
        if (orig.getAttribute('aria-label')) { text.setAttribute('aria-label', orig.getAttribute('aria-label')); }
        if (orig.id) {
            text.id = orig.id + '_display';
            var label = document.querySelector('label[for="' + orig.id + '"]');
            if (label) { label.htmlFor = text.id; }
        }

        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'btn btn-outline-secondary';
        btn.setAttribute('aria-label', 'Pilih tanggal dari kalender');
        btn.innerHTML = '<i class="bi bi-calendar3"></i>';
        btn.disabled = orig.disabled;

        var picker = document.createElement('input');
        picker.type = 'date';
        picker.className = 'hb-date-picker';
        picker.tabIndex = -1;
        picker.setAttribute('aria-hidden', 'true');

        wrap.appendChild(text);
        wrap.appendChild(btn);
        wrap.appendChild(picker);
        orig.parentNode.insertBefore(wrap, orig);

        var initial = valueDesc.get.call(orig);
        orig.removeAttribute('required');
        orig.type = 'hidden';

        function validate() {
            var t = text.value, msg = '';
            if (t !== '') {
                var iso = parseDisplay(t);
                if (!iso) {
                    msg = t.length < 10 ? 'Isi tanggal lengkap dengan format dd/mm/yyyy.' : 'Tanggal tidak valid.';
                } else {
                    var min = orig.getAttribute('min'), max = orig.getAttribute('max');
                    if (min && iso < min) { msg = 'Tanggal tidak boleh sebelum ' + isoToDisplay(min) + '.'; }
                    else if (max && iso > max) { msg = 'Tanggal tidak boleh setelah ' + isoToDisplay(max) + '.'; }
                }
            }
            text.setCustomValidity(msg);
        }

        function render() {
            text.value = isoToDisplay(valueDesc.get.call(orig));
            validate();
        }

        // Skrip lain yang mengisi orig.value ikut memperbarui tampilan
        Object.defineProperty(orig, 'value', {
            configurable: true,
            get: function () { return valueDesc.get.call(orig); },
            set: function (v) { valueDesc.set.call(orig, v); render(); }
        });

        text.addEventListener('input', function () {
            var masked = mask(text.value);
            if (masked !== text.value) { text.value = masked; }
            var next = parseDisplay(masked) || '';
            if (next !== valueDesc.get.call(orig)) {
                valueDesc.set.call(orig, next);
                fire(orig);
            }
            validate();
        });

        btn.addEventListener('click', function () {
            if (text.disabled) { return; }
            picker.min = orig.getAttribute('min') || '';
            picker.max = orig.getAttribute('max') || '';
            picker.value = valueDesc.get.call(orig);
            try { picker.showPicker(); } catch (e) { picker.focus(); picker.click(); }
        });

        picker.addEventListener('change', function () {
            if (picker.value) { orig.value = picker.value; fire(orig); }
        });

        // min, max, dan disabled yang diubah skrip lain
        new MutationObserver(function () {
            text.disabled = orig.disabled;
            btn.disabled = orig.disabled;
            validate();
        }).observe(orig, { attributes: true, attributeFilter: ['min', 'max', 'disabled'] });

        valueDesc.set.call(orig, initial);
        render();
    }

    function run() {
        document.querySelectorAll('input[type="date"]').forEach(enhance);
    }

    window.HBDates = { enhance: enhance, run: run };
    run();
})();