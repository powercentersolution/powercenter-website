document.addEventListener('DOMContentLoaded', () => {
    const catalogGrid = document.getElementById('catalogGrid');
    const brandSelect = document.getElementById('filterBrand');
    const capacitySelect = document.getElementById('filterCapacity');
    const resetBtn = document.getElementById('resetFilters');
    const countEl = document.getElementById('catalogCount');
    const emptyNote = document.getElementById('catalogEmptyNote');

    const modal = document.getElementById('specsModal');
    const modalBody = document.getElementById('specsModalBody');
    const modalTitle = document.getElementById('specsModalTitle');
    const modalClose = document.getElementById('specsModalClose');

    const items = Array.isArray(window.POWER_CENTER_PRODUCTS) ? window.POWER_CENTER_PRODUCTS : [];
    const brands = Array.isArray(window.POWER_CENTER_BRAND_LIST) ? window.POWER_CENTER_BRAND_LIST : [];
    const brandMeta = window.POWER_CENTER_BRAND_META || {};
    const COMPANY_WHATSAPP = '201065344595';

    if (!catalogGrid || !brandSelect || !capacitySelect) return;

    // Optimised WebP copies live next to the original PNG files
    const toWebp = (name, suffix = '') => name.replace(/\.(png|webp)$/i, `${suffix}.webp`);

    // Populate Brand Filter
    brands.forEach((b) => {
        const opt = document.createElement('option');
        opt.value = b;
        opt.textContent = b;
        brandSelect.appendChild(opt);
    });

    // Populate Capacity Filter uniquely & sorted numerically
    const capacities = [...new Set(items.map((i) => i.capacity).filter(Boolean))].sort(
        (a, b) => parseInt(a, 10) - parseInt(b, 10)
    );
    capacities.forEach((cap) => {
        const opt = document.createElement('option');
        opt.value = cap;
        opt.textContent = cap.toUpperCase().replace('KVA', ' KVA');
        capacitySelect.appendChild(opt);
    });

    // Allowed values for WhatsApp messages
    const ALLOWED_BRAND_SET = new Set(brands);
    const ALLOWED_CAPACITY_SET = new Set(capacities);

    const cleanLabel = (value, fallback) =>
        String(value || '')
            .replace(/[\u0000-\u001F\u007F]/g, ' ')
            .replace(/\s+/g, ' ')
            .trim()
            .slice(0, 60) || fallback;

    const buildWaUrl = (item, inquiryType) => {
        const safeType = inquiryType === 'تأجير' ? 'تأجير' : 'شراء';
        const safeBrand = ALLOWED_BRAND_SET.has(item.brand) ? item.brandLabel : 'غير محدد';
        const safeCapacity = ALLOWED_CAPACITY_SET.has(item.capacity)
            ? item.capacityLabel
            : 'غير محدد';
        const safeModel = cleanLabel(item.model, 'يُرجى التواصل للاستفسار');

        const text = [
            `مرحباً Power Center، أرغب في الاستفسار عن (${safeType}) لمولد:`,
            `الماركة: ${safeBrand}`,
            `القدرة: ${safeCapacity}`,
            `الموديل: ${safeModel}`,
            // يحدد المعدة عندما لا تكون الماركة أو القدرة مؤكدة
            ...(item.title ? [`المعدة: ${item.title}`] : [])
        ].join('\n');

        return `https://wa.me/${COMPANY_WHATSAPP}?text=${encodeURIComponent(text)}`;
    };

    const buildBrandInquiryWaUrl = (brandName, capacityName) => {
        const lines = [
            'مرحباً Power Center، أرغب في الاستفسار عن التوافر والمواصفات والأسعار (بيع أو تأجير):'
        ];

        if (brandName && brandName !== 'all' && ALLOWED_BRAND_SET.has(brandName)) {
            lines.push(`الماركة: ${brandName}`);
        }
        if (capacityName && capacityName !== 'all' && ALLOWED_CAPACITY_SET.has(capacityName)) {
            lines.push(`القدرة المطلوبة: ${capacityName.toUpperCase().replace('KVA', ' KVA')}`);
        }

        return `https://wa.me/${COMPANY_WHATSAPP}?text=${encodeURIComponent(lines.join('\n'))}`;
    };

    const openSpecsModal = (item) => {
        if (!modal || !modalBody || !modalTitle) return;
        const s = item.specifications || {};
        modalTitle.textContent = item.title || `${item.brandLabel} — ${item.capacityLabel}`;

        const rows = [
            ['الشركة المصنعة', s.manufacturer],
            ['الموديل المرجعي', s.referenceModel],
            ['القدرة الأساسية (Prime kVA)', s.primePowerKva],
            ['القدرة الاحتياطية (Standby kVA)', s.standbyPowerKva],
            ['القدرة بالكيلووات (kW)', s.ratedPowerKw],
            ['مصنّع المحرك', s.engineManufacturer],
            ['موديل المحرك', s.engineModel],
            ['التردد (Hz)', s.frequencyHz],
            ['الجهد (V)', s.voltageV],
            ['نوع الوقود', s.fuelType],
            ['استهلاك الوقود (L/h)', s.fuelConsumptionLh],
            ['نظام التبريد', s.coolingSystem],
            ['مستوى الضوضاء', s.noiseLevel],
            ['الأبعاد والوزن', s.dimensionsWeight]
        ];

        const sourcesHtml =
            item.sources && item.sources.length
                ? `<div class="modal-sources"><strong>المصادر المرجعية:</strong><ul>${item.sources
                    .map(
                        (src) =>
                            `<li><a href="${src.url}" target="_blank" rel="noopener noreferrer">${src.label}</a></li>`
                    )
                    .join('')}</ul></div>`
                : `<p class="modal-note">لا توجد Datasheet موثقة متاحة علنياً لهذه المجموعة — يُرجى التواصل للاستفسار.</p>`;

        modalBody.innerHTML = `
      ${item.description ? `<p class="modal-note">${item.description}</p>` : ''}
      <p class="modal-note">المواصفات الفنية المعروضة مرجعية للتحقق ولا تغني عن تأكيد الموديل الفعلي مع الشركة.</p>
      <table class="specs-table">
        <tbody>
          ${rows
                .map(
                    ([k, v]) =>
                        `<tr><th>${k}</th><td class="${item.title && /[\u0600-\u06FF]/.test(v || '') ? '' : 'ltr-text'}">${v || 'يُرجى التواصل للاستفسار'}</td></tr>`
                )
                .join('')}
        </tbody>
      </table>
      ${sourcesHtml}
    `;

        modal.hidden = false;
        document.body.style.overflow = 'hidden';
    };

    const closeSpecsModal = () => {
        if (!modal) return;
        modal.hidden = true;
        document.body.style.overflow = '';
    };

    if (modalClose) modalClose.addEventListener('click', closeSpecsModal);
    if (modal) {
        modal.addEventListener('click', (e) => {
            if (e.target === modal) closeSpecsModal();
        });
    }
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && modal && !modal.hidden) closeSpecsModal();
    });

    const renderEmptyState = (selectedBrand, selectedCap) => {
        const brandHasNoData =
            selectedBrand !== 'all' &&
            (brandMeta[selectedBrand]?.hasData === false ||
                !items.some((i) => i.brand === selectedBrand));

        const title = brandHasNoData
            ? 'لا تتوفر بيانات حاليًا.'
            : 'لا توجد نتائج مطابقة للفلتر المحدد.';

        const bodyText = brandHasNoData
            ? 'لا توجد صور أو بيانات متاحة لهذه المعدات في الكتالوج حاليًا، لكن قد تتوفر وحدات منها للبيع أو التأجير. تواصل معنا للاستفسار عن التوافر والمواصفات والأسعار.'
            : 'لا توجد وحدات مطابقة لاختيار الفلاتر الحالي في الكتالوج، لكن قد تتوفر وحدات أخرى للبيع أو التأجير. تواصل معنا للاستفسار عن التوافر والمواصفات والأسعار.';

        const waUrl = buildBrandInquiryWaUrl(selectedBrand, selectedCap);

        catalogGrid.innerHTML = `
      <div class="catalog-empty-card" role="status" aria-live="polite">
        <span class="catalog-empty-card__tag">${brandHasNoData ? selectedBrand : 'تصفية الكتالوج'}</span>
        <h3>${title}</h3>
        <p>${bodyText}</p>
        <div class="catalog-empty-card__actions">
          <a href="${waUrl}" target="_blank" rel="noopener noreferrer" class="btn btn-whatsapp btn-sm">تواصل عبر <span class="ltr-text">WhatsApp</span></a>
          <a href="tel:+${COMPANY_WHATSAPP}" class="btn btn-primary btn-sm">اتصال مباشر</a>
          <button type="button" class="btn btn-outline-dark btn-sm empty-reset-btn">إعادة ضبط الفلاتر</button>
        </div>
      </div>
    `;

        const emptyReset = catalogGrid.querySelector('.empty-reset-btn');
        if (emptyReset && resetBtn) {
            emptyReset.addEventListener('click', () => resetBtn.click());
        }
    };

    const render = () => {
        const selectedBrand = brandSelect.value;
        const selectedCap = capacitySelect.value;

        const filtered = items.filter((item) => {
            const matchBrand = selectedBrand === 'all' || item.brand === selectedBrand;
            const matchCap = selectedCap === 'all' || item.capacity === selectedCap;
            return matchBrand && matchCap;
        });

        if (countEl) {
            countEl.textContent = `عرض ${filtered.length} من أصل ${items.length} مجموعة مولدات`;
        }

        if (emptyNote) {
            emptyNote.hidden = true;
            emptyNote.textContent = '';
        }

        catalogGrid.innerHTML = '';

        if (filtered.length === 0) {
            renderEmptyState(selectedBrand, selectedCap);
            return;
        }

        filtered.forEach((item, idx) => {
            let activeIndex = 0;
            const card = document.createElement('article');
            card.className = 'product-card';

            const itemName = item.title || `${item.brandLabel} ${item.capacityLabel}`;

            const thumbsHtml = item.images
                .map(
                    (imgName, i) => `
          <button type="button" class="gallery-thumb ${i === 0 ? 'is-active' : ''}" data-index="${i}" aria-label="صورة ${i + 1} لـ ${itemName}">
            <img src="${item.basePath}${toWebp(imgName, '-thumb')}" alt="${itemName} - زاوية ${i + 1}" width="80" height="60" loading="lazy">
          </button>`
                )
                .join('');

            const multiControls =
                item.images.length > 1
                    ? `
          <button type="button" class="gallery-nav gallery-prev" aria-label="الصورة السابقة">‹</button>
          <button type="button" class="gallery-nav gallery-next" aria-label="الصورة التالية">›</button>`
                    : '';

            card.innerHTML = `
        <div class="product-media product-gallery">
          <span class="product-badge">${item.availability}</span>
          <img class="gallery-main-img" src="${item.basePath}${toWebp(item.images[0])}" alt="${item.imageAlt || `صور فعلية لمولد ${item.brandLabel} قدرة ${item.capacityLabel} من أرض الواقع`}" width="600" height="800" ${idx === 0 ? 'fetchpriority="high"' : 'loading="lazy"'}>
          ${multiControls}
        </div>
        ${item.images.length > 1 ? `<div class="gallery-thumbs">${thumbsHtml}</div>` : ''}
        <div class="product-body">
          <span class="product-category">${item.photoNote}</span>
          <h2 class="product-title">${item.title || `<span class="ltr-text">${item.brandLabel}</span> — <span class="ltr-text">${item.capacityLabel}</span>`}</h2>
          <ul class="product-specs">
            <li><span>الموديل:</span><strong>${item.model}</strong></li>
            <li><span>القدرة الأساسية:</span><strong class="${item.title ? '' : 'ltr-text'}">${item.specifications.primePowerKva}</strong></li>
            <li><span>القدرة الاحتياطية:</span><strong class="${item.title ? '' : 'ltr-text'}">${item.specifications.standbyPowerKva}</strong></li>
          </ul>
          <div class="product-actions product-actions--catalog">
            <a href="${buildWaUrl(item, 'شراء')}" target="_blank" rel="noopener noreferrer" class="btn btn-primary btn-sm">استفسر عن الشراء</a>
            <a href="${buildWaUrl(item, 'تأجير')}" target="_blank" rel="noopener noreferrer" class="btn btn-whatsapp btn-sm">استفسر عن التأجير</a>
            <button type="button" class="btn btn-outline-dark btn-sm specs-trigger">المواصفات الفنية</button>
          </div>
        </div>
      `;

            const mainImg = card.querySelector('.gallery-main-img');
            const thumbs = card.querySelectorAll('.gallery-thumb');
            const prevBtn = card.querySelector('.gallery-prev');
            const nextBtn = card.querySelector('.gallery-next');

            const setSlide = (newIndex) => {
                activeIndex = (newIndex + item.images.length) % item.images.length;
                mainImg.src = `${item.basePath}${toWebp(item.images[activeIndex])}`;
                thumbs.forEach((t, i) => t.classList.toggle('is-active', i === activeIndex));
            };

            thumbs.forEach((t) => {
                t.addEventListener('click', () => setSlide(Number(t.dataset.index)));
            });
            if (prevBtn) prevBtn.addEventListener('click', () => setSlide(activeIndex - 1));
            if (nextBtn) nextBtn.addEventListener('click', () => setSlide(activeIndex + 1));

            const specsTrigger = card.querySelector('.specs-trigger');
            if (specsTrigger) specsTrigger.addEventListener('click', () => openSpecsModal(item));

            catalogGrid.appendChild(card);
        });
    };

    brandSelect.addEventListener('change', render);
    capacitySelect.addEventListener('change', render);
    if (resetBtn) {
        resetBtn.addEventListener('click', () => {
            brandSelect.value = 'all';
            capacitySelect.value = 'all';
            render();
        });
    }

    render();
});