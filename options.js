// options.js

let allFolders = [];

async function loadFolders() {
  const tree = await chrome.bookmarks.getTree();
  allFolders = [];
  function walk(nodes, depth) {
    for (const node of nodes) {
      if (!node.url) {
        // フォルダ
        allFolders.push({ id: node.id, title: node.title || '（無名）', depth });
        if (node.children) walk(node.children, depth + 1);
      }
    }
  }
  walk(tree, 0);
}

function buildFolderSelect(selectedId) {
  const sel = document.createElement('select');
  const blank = document.createElement('option');
  blank.value = '';
  blank.textContent = '— フォルダを選択 —';
  sel.appendChild(blank);

  for (const f of allFolders) {
    const opt = document.createElement('option');
    opt.value = f.id;
    opt.textContent = '\u00a0'.repeat(f.depth * 2) + f.title;
    if (f.id === selectedId) opt.selected = true;
    sel.appendChild(opt);
  }
  return sel;
}

async function loadSettings() {
  return new Promise(resolve => {
    chrome.storage.sync.get('extraBookmarkBarsSettings', result => {
      resolve(result.extraBookmarkBarsSettings || { bars: [], theme: 'auto', showIcons: true, showLabels: true });
    });
  });
}

async function saveSettings(settings) {
  return new Promise(resolve => {
    chrome.storage.sync.set({ extraBookmarkBarsSettings: settings }, resolve);
  });
}

let barCount = 0;

function addBarItem(bar) {
  barCount++;
  const index = barCount;

  const item = document.createElement('div');
  item.className = 'bar-item';
  item.dataset.index = index;

  const header = document.createElement('div');
  header.className = 'bar-header';

  const num = document.createElement('div');
  num.className = 'bar-num';
  num.textContent = `${index}段目`;

  const right = document.createElement('div');
  right.className = 'bar-header-right';

  // 有効/無効トグル
  const toggleLabel = document.createElement('label');
  toggleLabel.className = 'toggle';
  const toggleInput = document.createElement('input');
  toggleInput.type = 'checkbox';
  toggleInput.className = 'bar-enabled';
  toggleInput.checked = bar ? bar.enabled !== false : true;
  const toggleSlider = document.createElement('span');
  toggleSlider.className = 'toggle-slider';
  toggleLabel.appendChild(toggleInput);
  toggleLabel.appendChild(toggleSlider);

  const removeBtn = document.createElement('button');
  removeBtn.className = 'btn-remove';
  removeBtn.textContent = '削除';
  removeBtn.addEventListener('click', () => item.remove());

  right.appendChild(toggleLabel);
  right.appendChild(removeBtn);
  header.appendChild(num);
  header.appendChild(right);

  const body = document.createElement('div');
  body.className = 'bar-body';

  // フォルダ選択
  const fieldRow = document.createElement('div');
  fieldRow.className = 'field-row';

  const fieldLabel = document.createElement('div');
  fieldLabel.className = 'field-label';
  fieldLabel.textContent = '対象フォルダ';

  const folderWrap = document.createElement('div');
  folderWrap.className = 'folder-select-wrap';

  const sel = buildFolderSelect(bar ? bar.folderId : '');
  sel.className = 'bar-folder-select';
  folderWrap.appendChild(sel);

  fieldRow.appendChild(fieldLabel);
  fieldRow.appendChild(folderWrap);
  body.appendChild(fieldRow);

  item.appendChild(header);
  item.appendChild(body);

  document.getElementById('bars-list').appendChild(item);
}

function collectSettings() {
  const bars = [];
  document.querySelectorAll('.bar-item').forEach(item => {
    const folderId = item.querySelector('.bar-folder-select').value;
    const enabled = item.querySelector('.bar-enabled').checked;
    bars.push({ folderId, enabled });
  });

  return {
    bars,
    theme: document.getElementById('theme').value,
    showIcons: document.getElementById('show-icons').checked,
    showLabels: document.getElementById('show-labels').checked
  };
}

async function init() {
  await loadFolders();
  const settings = await loadSettings();

  // 表示設定を反映
  document.getElementById('show-icons').checked = settings.showIcons !== false;
  document.getElementById('show-labels').checked = settings.showLabels !== false;
  document.getElementById('theme').value = settings.theme || 'auto';

  // バーを反映
  if (settings.bars && settings.bars.length > 0) {
    for (const bar of settings.bars) {
      addBarItem(bar);
    }
  }

  // バー追加
  document.getElementById('add-bar-btn').addEventListener('click', () => {
    addBarItem(null);
  });

  // 保存
  document.getElementById('save-btn').addEventListener('click', async () => {
    const settings = collectSettings();
    await saveSettings(settings);
    const result = document.getElementById('save-result');
    result.textContent = '✓ 保存しました！ページを再読み込みすると反映されます。';
    setTimeout(() => { result.textContent = ''; }, 4000);
  });
}

init();
