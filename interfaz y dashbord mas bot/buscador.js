(() => {
  'use strict';

  const formatCount = new Intl.NumberFormat('es-ES', { useGrouping: 'always' });
  const fullListSize = 250;
  const nearbyRows = 4;

  function create(prefix, { readModel, onCountry, onSelect, onDraft }) {
    const country = document.getElementById(prefix + '-country');
    const input = document.getElementById(prefix + '-select');
    const options = document.getElementById(prefix + '-options');
    const popover = options.parentElement;
    const count = popover.querySelector('.locality-count');
    const list = document.createElement('div');
    list.className = 'locality-list';
    list.setAttribute('role', 'presentation');
    options.append(list);
    let results = [];
    let active = -1;
    let rowHeight = 0;
    let firstRendered = -1, lastRendered = -1;
    let currentId;
    let place;
    let currentCountry;

    function clearActive() {
      active = -1;
      input.removeAttribute('aria-activedescendant');
    }

    function close() {
      popover.hidden = true;
      input.setAttribute('aria-expanded', 'false');
      clearActive();
    }

    function fitPopover() {
      const field = input.getBoundingClientRect();
      const viewport = window.visualViewport;
      const top = viewport?.offsetTop ?? 0;
      const above = field.top - top;
      const below = top + (viewport?.height ?? window.innerHeight) - field.bottom;
      const aboveField = below < 200 && above > below;
      popover.toggleAttribute('data-open-above', aboveField);
      const available = Math.max(64, (aboveField ? above : below) - count.offsetHeight - 16);
      popover.style.setProperty('--locality-space', `${available}px`);
    }

    function renderRows() {
      const first = rowHeight ? Math.max(0, Math.floor(options.scrollTop / rowHeight) - nearbyRows) : 0;
      const last = rowHeight
        ? Math.min(results.length, Math.ceil((options.scrollTop + options.clientHeight) / rowHeight) + nearbyRows)
        : results.length;
      if (first === firstRendered && last === lastRendered) return;
      firstRendered = first;
      lastRendered = last;
      if (active >= 0 && (active < first || active >= last)) clearActive();

      const model = readModel();
      const rows = document.createDocumentFragment();
      for (let index = first; index < last; index++) {
        const locality = results[index];
        const option = document.createElement('div');
        option.id = options.id + '-' + index;
        option.className = 'locality-option';
        option.setAttribute('role', 'option');
        option.setAttribute('aria-selected', String(index === active));
        option.setAttribute('aria-posinset', index + 1);
        option.setAttribute('aria-setsize', results.length);
        option.dataset.index = index;
        if (rowHeight) option.style.insetBlockStart = `${index * rowHeight}px`;
        const title = document.createElement('strong');
        title.textContent = locality.name;
        const info = document.createElement('span');
        const duplicate = model.find(locality.name, locality.country_code).length > 1;
        info.textContent = duplicate ? locality.country + ' · ' + locality.group + ' · ' + locality.lat.toFixed(3) + ', ' + locality.lng.toFixed(3)
          : locality.country;
        option.append(title, info);
        rows.append(option);
      }
      if (!results.length) {
        const message = document.createElement('div');
        message.className = 'locality-option-message';
        message.setAttribute('role', 'option');
        message.setAttribute('aria-disabled', 'true');
        message.textContent = 'No encontramos comunidades con ese nombre.';
        rows.append(message);
      }
      list.replaceChildren(rows);
    }

    function highlight(index) {
      document.getElementById(options.id + '-' + active)?.setAttribute('aria-selected', 'false');
      active = index;
      if (rowHeight) {
        const top = index * rowHeight;
        if (top < options.scrollTop) options.scrollTop = top;
        else if (top + rowHeight > options.scrollTop + options.clientHeight) {
          options.scrollTop = Math.ceil(top + rowHeight - options.clientHeight);
        }
        renderRows();
      }
      const item = document.getElementById(options.id + '-' + index);
      item.setAttribute('aria-selected', 'true');
      input.setAttribute('aria-activedescendant', item.id);
      if (!rowHeight) {
        const row = item.getBoundingClientRect(), viewport = options.getBoundingClientRect();
        if (row.top < viewport.top) options.scrollTop += row.top - viewport.top;
        else if (row.bottom > viewport.bottom) options.scrollTop += row.bottom - viewport.bottom;
      }
    }

    function show(browseSelection = false) {
      const model = readModel();
      if (!model) return close();
      const selected = browseSelection && place && input.value === place.name;
      results = model.suggest(selected ? '' : input.value.trim(), country.value, Infinity);
      clearActive();
      count.textContent = `${formatCount.format(results.length)} ${results.length === 1 ? 'comunidad' : 'comunidades'}`;
      popover.hidden = false;
      input.setAttribute('aria-expanded', 'true');
      fitPopover();

      const windowed = results.length > fullListSize;
      options.classList.toggle('locality-options-windowed', windowed);
      rowHeight = 0;
      if (windowed) {
        // Keep the full scroll range while drawing only the nearby options.
        const sample = document.createElement('div');
        sample.className = 'locality-option';
        list.replaceChildren(sample);
        rowHeight = sample.getBoundingClientRect().height;
      }
      list.style.blockSize = rowHeight ? `${results.length * rowHeight}px` : '';
      options.scrollTop = 0;
      firstRendered = lastRendered = -1;
      renderRows();
      if (selected) {
        const index = results.indexOf(place);
        if (index >= 0) highlight(index);
      }
    }

    function apply(index) {
      const match = results[index];
      if (!match) return;
      input.value = match.name;
      close();
      onSelect(match.id);
    }

    country.addEventListener('change', () => onCountry(country.value));
    input.addEventListener('focus', () => show(true));
    input.addEventListener('click', () => { if (popover.hidden) show(true); });
    input.addEventListener('blur', close);
    input.addEventListener('input', () => {
      onDraft(input.value !== place?.name);
      show();
    });
    options.addEventListener('scroll', () => {
      if (!popover.hidden && rowHeight) renderRows();
    }, { passive: true });
    function resizePopover() {
      if (popover.hidden) return;
      fitPopover();
      renderRows();
    }
    window.addEventListener('resize', resizePopover);
    window.visualViewport?.addEventListener('resize', resizePopover);
    options.addEventListener('pointerdown', (event) => {
      if (event.target.closest('[data-index]')) event.preventDefault();
    });
    options.addEventListener('click', (event) => {
      const option = event.target.closest('[data-index]');
      if (option) apply(Number(option.dataset.index));
    });
    input.addEventListener('keydown', (event) => {
      if (event.isComposing || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
      if (event.key === 'Escape' && !popover.hidden) {
        event.preventDefault();
        close();
        return;
      }
      if (event.key === 'Enter' && !popover.hidden) {
        event.preventDefault();
        if (active >= 0 || results.length === 1) apply(active < 0 ? 0 : active);
        return;
      }
      const { key } = event;
      const jumping = active >= 0 && ['Home', 'End'].includes(key);
      if (!jumping && !['ArrowDown', 'ArrowUp'].includes(key)) return;
      event.preventDefault();
      if (popover.hidden) show(true);
      if (!results.length || popover.hidden) return;
      const last = results.length - 1;
      const next = key === 'Home' ? 0 : key === 'End' ? last : key === 'ArrowDown'
        ? Math.min(last, active + 1) : active < 0 ? last : Math.max(0, active - 1);
      highlight(next);
    });

    return {
      populate(countries) {
        country.length = 1;
        for (const record of [...countries.values()].sort((a, b) => a.name.localeCompare(b.name, 'es'))) {
          country.add(new Option(record.name, record.code));
        }
        country.disabled = false;
        input.disabled = false;
      },
      update(selected, filter) {
        const nextId = selected?.id ?? '';
        if (filter !== currentCountry || nextId !== currentId) {
          input.value = selected?.name ?? '';
          country.value = filter;
          close();
        }
        currentId = nextId;
        currentCountry = filter;
        place = selected;
      },
      hasSelection: () => Boolean(place && input.value === place.name),
    };
  }

  window.AmbientiaPicker = { create };
})();
