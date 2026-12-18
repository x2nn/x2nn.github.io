(function() {
  'use strict';

  const trigger = document.getElementById('search-icon');
  const dialog = document.getElementById('search-dialog');
  const input = document.getElementById('search-input');
  const resultContent = document.getElementById('search-result');
  let entries = null;
  let loading = false;
  let activeIndex = -1;

  trigger.addEventListener('click', function() {
    dialog.showModal();
    document.body.classList.add('hidden');
    loadIndex();
  });
  dialog.addEventListener('close', function() {
    document.body.classList.remove('hidden');
    trigger.focus({ preventScroll: true });
  });
  dialog.addEventListener('click', function(event) {
    if (event.target === dialog) dialog.close();
  });
  document.getElementById('search-close-icon').addEventListener('click', function() {
    input.value = '';
    render('');
    dialog.close();
  });

  dialog.addEventListener('keydown', function(event) {
    if (event.key !== 'Tab') return;
    const controls = dialog.querySelectorAll('input, button, a[href]');
    const last = controls[controls.length - 1];
    if (event.shiftKey && event.target === input) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && event.target === last) {
      event.preventDefault();
      input.focus();
    }
  });

  async function loadIndex() {
    if (loading || entries) return;
    loading = true;
    setState('loading', '正在加载搜索索引…');
    try {
      const response = await fetch('/search.xml');
      if (!response.ok) throw new Error('HTTP ' + response.status);
      const xml = new DOMParser().parseFromString(await response.text(), 'application/xml');
      if (xml.querySelector('parsererror')) throw new Error('Invalid search index');
      entries = Array.from(xml.querySelectorAll('entry'), entry => ({
        title: entry.querySelector('title')?.textContent || 'Untitled',
        content: stripHtml(entry.querySelector('content')?.textContent || ''),
        url: entry.querySelector('url')?.textContent || ''
      }));
    } catch {
      setState('error', '搜索索引加载失败。');
      const retry = document.createElement('button');
      retry.type = 'button';
      retry.textContent = '重新加载';
      retry.addEventListener('click', function() {
        input.focus();
        loadIndex();
      });
      resultContent.firstElementChild.appendChild(retry);
      return;
    } finally {
      loading = false;
    }
    render(input.value);
  }

  input.addEventListener('input', function() {
    render(this.value);
  });

  input.addEventListener('keydown', function(event) {
    if (event.isComposing) return;
    var items = Array.from(resultContent.querySelectorAll('.search-result-item'));
    if (!items.length) {
      if (event.key === 'Enter') event.preventDefault();
      return;
    }

    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setActiveIndex(Math.min(activeIndex + 1, items.length - 1), items);
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      setActiveIndex(Math.max(activeIndex - 1, 0), items);
    } else if (event.key === 'Enter') {
      event.preventDefault();
      var activeItem = items[activeIndex] || items[0];
      var link = activeItem && activeItem.querySelector('a');
      if (link) window.location.href = link.href;
    }
  });

  resultContent.addEventListener('mousemove', function(event) {
    var item = event.target.closest && event.target.closest('.search-result-item');
    if (!item) return;
    var items = Array.from(resultContent.querySelectorAll('.search-result-item'));
    setActiveIndex(items.indexOf(item), items);
  });

  function render(rawQuery) {
    if (!entries) return;
    var query = rawQuery.trim().toLowerCase();
    activeIndex = -1;

    if (!query) {
      setState('idle', '输入关键词开始搜索');
      return;
    }

    var keywords = query.split(/[\s\-]+/).filter(Boolean);
    if (!keywords.length) {
      setState('idle', '输入关键词开始搜索');
      return;
    }

    const currentResults = entries.filter(function(data) {
      var title = data.title.trim().toLowerCase();
      var content = data.content.toLowerCase();
      return keywords.every(function(keyword) {
        return title.indexOf(keyword) >= 0 || content.indexOf(keyword) >= 0;
      });
    }).slice(0, 12);

    if (!currentResults.length) {
      setState('empty', '没有找到内容，请尝试更换检索词');
      return;
    }

    var list = document.createElement('ul');
    list.className = 'search-result-list';

    currentResults.forEach(function(data) {
      var item = document.createElement('li');
      item.className = 'search-result-item';

      var link = document.createElement('a');
      link.className = 'search-result-title';
      link.href = data.url;
      link.innerHTML = highlight(data.title.trim() || 'Untitled', keywords);
      item.appendChild(link);

      var excerpt = makeExcerpt(data.content, keywords);
      if (excerpt) {
        var abstract = document.createElement('p');
        abstract.className = 'search-result-abstract';
        abstract.innerHTML = highlight(excerpt, keywords);
        item.appendChild(abstract);
      }

      list.appendChild(item);
    });

    resultContent.innerHTML = '';
    resultContent.appendChild(list);
    setActiveIndex(0);
  }

  function setState(type, text) {
    resultContent.innerHTML = '';
    var state = document.createElement('div');
    state.className = 'local-search-empty local-search-' + type;
    state.setAttribute('role', 'status');
    state.textContent = text;
    resultContent.appendChild(state);
  }

  function setActiveIndex(index, items) {
    items = items || Array.from(resultContent.querySelectorAll('.search-result-item'));
    activeIndex = index;
    items.forEach(function(item, itemIndex) {
      item.classList.toggle('active', itemIndex === activeIndex);
    });
    if (items[activeIndex]) {
      items[activeIndex].scrollIntoView({ block: 'nearest' });
    }
  }

  function stripHtml(value) {
    return value.trim().replace(/<[^>]+>/g, '');
  }

  function escapeHtml(value) {
    return value.replace(/[&<>"']/g, function(match) {
      return {
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;'
      }[match];
    });
  }

  function escapeRegExp(value) {
    return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }

  function highlight(value, keywords) {
    var escaped = escapeHtml(value);
    keywords.forEach(function(keyword) {
      var re = new RegExp('(' + escapeRegExp(escapeHtml(keyword)) + ')', 'gi');
      escaped = escaped.replace(re, '<span class="search-keyword">$1</span>');
    });
    return escaped;
  }

  function makeExcerpt(content, keywords) {
    if (!content) return '';
    var lower = content.toLowerCase();
    var firstOccur = -1;
    keywords.some(function(keyword) {
      firstOccur = lower.indexOf(keyword);
      return firstOccur >= 0;
    });
    if (firstOccur < 0) firstOccur = 0;

    var start = Math.max(0, firstOccur - 24);
    var end = Math.min(content.length, firstOccur + 96);
    var prefix = start > 0 ? '...' : '';
    var suffix = end < content.length ? '...' : '';
    return prefix + content.slice(start, end) + suffix;
  }

})();
