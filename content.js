// Extra Bookmark Bars - content.js

let injectedBars = [];

function getBookmarkChildren(folderId) {
  return new Promise((resolve, reject) => {
    chrome.runtime.sendMessage({ type: 'GET_BOOKMARKS', folderId }, response => {
      if (chrome.runtime.lastError) {
        reject(chrome.runtime.lastError);
      } else if (response && response.success) {
        resolve(response.data);
      } else {
        reject(new Error(response ? response.error : 'Unknown error'));
      }
    });
  });
}

async function init() {
  const settings = await getSettings();
  if (!settings || !settings.bars || settings.bars.length === 0) return;

  removeBars();

  const wrapper = document.createElement('div');
  wrapper.id = 'extra-bookmark-bars-wrapper';

  for (let i = 0; i < settings.bars.length; i++) {
    const bar = settings.bars[i];
    if (!bar.enabled || !bar.folderId) continue;
    const barEl = await createBar(bar, i, settings);
    if (barEl) wrapper.appendChild(barEl);
  }

  if (wrapper.children.length === 0) return;

  // bodyの先頭に挿入（position:relativeなのでページを自然に押し下げる）
  if (document.body) {
    document.body.insertBefore(wrapper, document.body.firstChild);
  } else {
    document.documentElement.appendChild(wrapper);
  }

  injectedBars.push(wrapper);
}

function removeBars() {
  const existing = document.getElementById('extra-bookmark-bars-wrapper');
  if (existing) existing.remove();
  injectedBars = [];
}

async function createBar(barConfig, index, settings) {
  let bookmarks = [];
  try {
    bookmarks = await getBookmarkChildren(barConfig.folderId);
  } catch (e) {
    return null;
  }

  const bar = document.createElement('div');
  bar.className = 'extra-bookmark-bar';
  if (settings.theme === 'dark') bar.classList.add('extra-bookmark-bar--dark');

  for (const bm of bookmarks) {
    if (bm.url) {
      bar.appendChild(createBookmarkButton(bm, settings));
    } else {
      bar.appendChild(createFolderButton(bm, settings));
    }
  }

  return bar;
}

function createBookmarkButton(bm, settings) {
  const btn = document.createElement('a');
  btn.className = 'extra-bm-item';
  btn.href = bm.url;

  if (settings.showIcons !== false) {
    const favicon = document.createElement('img');
    favicon.className = 'extra-bm-favicon';
    try {
      favicon.src = `https://www.google.com/s2/favicons?domain=${new URL(bm.url).hostname}&sz=16`;
    } catch(e) {}
    favicon.onerror = () => { favicon.style.display = 'none'; };
    btn.appendChild(favicon);
  }

  if (settings.showLabels !== false) {
    const label = document.createElement('span');
    label.className = 'extra-bm-label';
    label.textContent = bm.title || bm.url;
    btn.appendChild(label);
  }

  btn.title = bm.title || bm.url;
  return btn;
}

function createFolderButton(bm, settings) {
  const wrapper = document.createElement('div');
  wrapper.className = 'extra-bm-folder';

  const btn = document.createElement('button');
  btn.className = 'extra-bm-item extra-bm-folder-btn';

  const label = document.createElement('span');
  label.className = 'extra-bm-label';
  label.textContent = '📁 ' + (bm.title || 'フォルダ');
  btn.appendChild(label);

  const arrow = document.createElement('span');
  arrow.className = 'extra-bm-arrow';
  arrow.textContent = '▾';
  btn.appendChild(arrow);

  const dropdown = document.createElement('div');
  dropdown.className = 'extra-bm-dropdown';

  getBookmarkChildren(bm.id).then(children => {
    for (const child of children) {
      if (child.url) {
        const item = document.createElement('a');
        item.className = 'extra-bm-dropdown-item';
        item.href = child.url;
        try {
          const fav = document.createElement('img');
          fav.className = 'extra-bm-favicon';
          fav.src = `https://www.google.com/s2/favicons?domain=${new URL(child.url).hostname}&sz=16`;
          fav.onerror = () => { fav.style.display = 'none'; };
          item.appendChild(fav);
        } catch(e) {}
        const lbl = document.createElement('span');
        lbl.textContent = child.title || child.url;
        item.appendChild(lbl);
        dropdown.appendChild(item);
      }
    }
  }).catch(() => {});

  btn.addEventListener('click', (e) => {
    e.stopPropagation();
    const isOpen = dropdown.classList.contains('open');
    document.querySelectorAll('.extra-bm-dropdown.open').forEach(d => d.classList.remove('open'));
    if (!isOpen) {
      const rect = btn.getBoundingClientRect();
      dropdown.style.left = rect.left + 'px';
      dropdown.style.top = rect.bottom + 'px';
      dropdown.classList.add('open');
    }
  });

  wrapper.appendChild(btn);
  wrapper.appendChild(dropdown);
  return wrapper;
}

document.addEventListener('click', () => {
  document.querySelectorAll('.extra-bm-dropdown.open').forEach(d => d.classList.remove('open'));
});

function getSettings() {
  return new Promise(resolve => {
    chrome.storage.sync.get('extraBookmarkBarsSettings', result => {
      resolve(result.extraBookmarkBarsSettings || { bars: [], theme: 'auto', showIcons: true, showLabels: true });
    });
  });
}

chrome.storage.onChanged.addListener((changes) => {
  if (changes.extraBookmarkBarsSettings) init();
});

init();
