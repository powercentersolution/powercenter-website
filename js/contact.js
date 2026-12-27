document.addEventListener('DOMContentLoaded', () => {
    const form = document.getElementById('contactForm');
    const statusBox = document.getElementById('formStatus');
    const submitBtn = form ? form.querySelector('button[type="submit"]') : null;

    const fullNameInput = document.getElementById('fullName');
    const phoneInput = document.getElementById('phone');
    const messageInput = document.getElementById('message');

    const COMPANY_WHATSAPP = '201065344595';
    const ALLOWED_SERVICES = new Set([
        'تأجير مولد كهربائي',
        'شراء / استيراد مولد كهربائي',
        'رافعات شوكية (Forklifts) ولوادر (Loaders)',
        'عقد صيانة وتشغيل'
    ]);

    if (!form || !statusBox || !fullNameInput || !phoneInput || !messageInput) return;

    // قواعد السماح والمنع
    const NAME_ALLOWED_RE = /[\p{L}\p{M}\s]/u;
    const NAME_STRIP_RE = /[^\p{L}\p{M}\s]/gu;

    const PHONE_ALLOWED_RE = /[\d+٠-٩۰-۹]/;
    // تحويل الأرقام العربية (٠-٩) والفارسية إلى أرقام لاتينية
    const toLatinDigits = (value) =>
        String(value || '').replace(/[٠-٩۰-۹]/g, (d) => String(d.charCodeAt(0) & 0xf));
    const PHONE_STRIP_RE = /[^\d+]/g;

    // حروف عربية/إنجليزية + أرقام + مسافات فقط (يمنع أي رموز أو علامات ترقيم أو روابط)
    const MESSAGE_ALLOWED_RE = /[\p{L}\p{M}\p{N}\s]/u;
    const MESSAGE_STRIP_RE = /[^\p{L}\p{M}\p{N}\s]/gu;

    const setFieldError = (input, errorId, message) => {
        const errorEl = document.getElementById(errorId);
        if (message) {
            input.classList.add('is-invalid');
            input.setAttribute('aria-invalid', 'true');
            if (errorEl) {
                errorEl.textContent = message;
                errorEl.classList.add('visible');
            }
        } else {
            input.classList.remove('is-invalid');
            input.removeAttribute('aria-invalid');
            if (errorEl) {
                errorEl.textContent = '';
                errorEl.classList.remove('visible');
            }
        }
    };

    const showStatus = (message, linkHref, linkText) => {
        statusBox.className = 'form-status info';
        statusBox.replaceChildren();
        statusBox.appendChild(document.createTextNode(message + ' '));

        if (linkHref && /^https:\/\/wa\.me\/201065344595(\?|$)/.test(linkHref)) {
            const anchor = document.createElement('a');
            anchor.href = linkHref;
            anchor.target = '_blank';
            anchor.rel = 'noopener noreferrer';
            anchor.textContent = linkText || 'فتح WhatsApp';
            anchor.style.textDecoration = 'underline';
            anchor.style.fontWeight = '700';
            statusBox.appendChild(anchor);
        }
    };

    const normalizePhone = (value) => {
        let cleaned = toLatinDigits(value).replace(PHONE_STRIP_RE, '');
        // السماح بعلامة + في البداية فقط
        if (cleaned.includes('+')) {
            const hasLeadingPlus = cleaned.startsWith('+');
            cleaned = cleaned.replace(/\+/g, '');
            if (hasLeadingPlus) cleaned = '+' + cleaned;
        }
        return cleaned.slice(0, 20);
    };

    const attachLiveGuard = (input, errorId, config) => {
        let errorTimer = null;

        const flashError = (msg) => {
            setFieldError(input, errorId, msg);
            window.clearTimeout(errorTimer);
            errorTimer = window.setTimeout(() => {
                if (document.activeElement !== input || config.validateFinal(input.value) === '') {
                    setFieldError(input, errorId, '');
                }
            }, 3000);
        };

        // منع الحروف/الأرقام/الرموز قبل إدخالها (يشمل الكتابة واللصق في المتصفحات الداعمة)
        input.addEventListener('beforeinput', (e) => {
            if (e.inputType === 'insertText' || e.inputType === 'insertCompositionText') {
                const data = e.data || '';
                const invalidChar = [...data].some((ch) => !config.allowedChar.test(ch));
                if (invalidChar) {
                    e.preventDefault();
                    flashError(config.blockedMsg);
                }
            }
        });

        // تنظيف إضافي عند اللصق أو الإكمال التلقائي
        input.addEventListener('input', () => {
            const before = input.value;
            const after = config.sanitize(before);
            if (before !== after) {
                input.value = after;
                flashError(config.blockedMsg);
            } else {
                setFieldError(input, errorId, '');
            }
        });
    };

    attachLiveGuard(fullNameInput, 'fullNameError', {
        allowedChar: NAME_ALLOWED_RE,
        sanitize: (v) => String(v || '').replace(NAME_STRIP_RE, '').replace(/\s+/g, ' ').slice(0, 100),
        blockedMsg: 'غير مسموح بإدخال أرقام أو رموز في حقل الاسم؛ يُسمح بالحروف فقط.',
        validateFinal: (v) => {
            const trimmed = v.trim();
            if (trimmed.length < 2) return 'يرجى إدخال اسم صحيح (حرفان على الأقل).';
            if (NAME_STRIP_RE.test(trimmed)) return 'الاسم يجب أن يحتوي على حروف فقط بدون أرقام.';
            return '';
        }
    });

    // يجب أن يعمل قبل الحارس حتى لا يُعتبر التحويل إدخالًا غير مسموح
    phoneInput.addEventListener('input', () => {
        const converted = toLatinDigits(phoneInput.value);
        if (converted !== phoneInput.value) phoneInput.value = converted;
    });

    attachLiveGuard(phoneInput, 'phoneError', {
        allowedChar: PHONE_ALLOWED_RE,
        sanitize: normalizePhone,
        blockedMsg: 'غير مسموح بإدخال حروف أو رموز في رقم الهاتف؛ يُسمح بالأرقام فقط.',
        validateFinal: (v) => {
            const digitsOnly = v.replace(/\D/g, '');
            if (digitsOnly.length < 8) return 'يرجى إدخال رقم هاتف صحيح (8 أرقام على الأقل).';
            return '';
        }
    });

    attachLiveGuard(messageInput, 'messageError', {
        allowedChar: MESSAGE_ALLOWED_RE,
        sanitize: (v) => String(v || '').replace(MESSAGE_STRIP_RE, '').slice(0, 1000),
        blockedMsg: 'غير مسموح بإدخال رموز أو علامات ترقيم أو روابط في الرسالة؛ يُسمح بالحروف والأرقام فقط.',
        validateFinal: (v) => {
            const trimmed = v.trim();
            if (trimmed.length < 5) return 'يرجى كتابة تفاصيل واضحة للطلب (5 أحرف على الأقل).';
            if (MESSAGE_STRIP_RE.test(trimmed)) return 'الرسالة يجب أن تحتوي على حروف وأرقام فقط.';
            return '';
        }
    });

    let lastSubmitAt = 0;

    form.addEventListener('submit', (e) => {
        e.preventDefault();

        const now = Date.now();
        if (now - lastSubmitAt < 2500) {
            showStatus('يرجى الانتظار لحظات قبل إعادة إرسال الطلب.');
            return;
        }

        const name = fullNameInput.value.replace(NAME_STRIP_RE, '').replace(/\s+/g, ' ').trim().slice(0, 100);
        const phone = normalizePhone(phoneInput.value);
        const rawService = document.getElementById('serviceType')?.value || '';
        const service = ALLOWED_SERVICES.has(rawService) ? rawService : 'استفسار عام';
        const message = messageInput.value.replace(MESSAGE_STRIP_RE, '').replace(/\s+/g, ' ').trim().slice(0, 1000);

        fullNameInput.value = name;
        phoneInput.value = phone;
        messageInput.value = message;

        const nameErr =
            name.length < 2
                ? 'يرجى إدخال اسم صحيح (حرفان على الأقل).'
                : NAME_STRIP_RE.test(name)
                    ? 'الاسم يجب أن يحتوي على حروف فقط بدون أرقام.'
                    : '';

        const phoneErr =
            phone.replace(/\D/g, '').length < 8
                ? 'يرجى إدخال رقم هاتف صحيح (8 أرقام على الأقل).'
                : '';

        const msgErr =
            message.length < 5
                ? 'يرجى كتابة تفاصيل واضحة للطلب (5 أحرف على الأقل).'
                : MESSAGE_STRIP_RE.test(message)
                    ? 'الرسالة يجب أن تحتوي على حروف وأرقام فقط.'
                    : '';

        setFieldError(fullNameInput, 'fullNameError', nameErr);
        setFieldError(phoneInput, 'phoneError', phoneErr);
        setFieldError(messageInput, 'messageError', msgErr);

        if (nameErr || phoneErr || msgErr) {
            showStatus('يرجى تصحيح الأخطاء الموضحة أسفل الحقول قبل الإرسال.');
            return;
        }

        lastSubmitAt = now;

        const whatsappText = [
            'طلب عرض سعر - Power Center',
            `الاسم: ${name}`,
            `رقم الهاتف / WhatsApp: ${phone}`,
            `نوع الخدمة: ${service}`,
            `التفاصيل: ${message}`
        ].join('\n');

        const waUrl = `https://wa.me/${COMPANY_WHATSAPP}?text=${encodeURIComponent(whatsappText)}`;

        showStatus(
            'تم تجهيز رسالتك. إذا لم تُفتح المحادثة تلقائيًا أرسلها عبر',
            waUrl,
            'WhatsApp (اضغط هنا للإرسال)'
        );

        if (submitBtn) {
            submitBtn.disabled = true;
            window.setTimeout(() => {
                submitBtn.disabled = false;
            }, 2500);
        }

        const popup = window.open(waUrl, '_blank');
        if (popup) {
            popup.opener = null;
        } else {
            showStatus(
                'تم حظر النافذة المنبثقة من المتصفح؛ استخدم الرابط التالي لإرسال الطلب عبر',
                waUrl,
                'WhatsApp'
            );
        }
    });
});