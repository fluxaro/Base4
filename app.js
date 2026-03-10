// State
const state = {
  mode: 'encode',
  isUrlSafe: false,
  history: JSON.parse(localStorage.getItem('b64-history') || '[]'),
  currentPage: 'converter',
  filesProcessed: 0
};

// DOM Elements
const mainInput = document.getElementById('mainInput');
const mainOutput = document.getElementById('mainOutput');
const modeEncodeBtn = document.getElementById('modeEncode');
const modeDecodeBtn = document.getElementById('modeDecode');
const urlSafeToggle = document.getElementById('urlSafeToggle');
const inputSize = document.getElementById('inputSize');
const outputSize = document.getElementById('outputSize');
const validationError = document.getElementById('validationError');
const fileInput = document.getElementById('fileInput');
const previewArea = document.getElementById('previewArea');
const previewContent = document.getElementById('previewContent');
const fileZone = document.getElementById('fileZone');
const toast = document.getElementById('toast');
const toastMsg = document.getElementById('toastMsg');
const converterPage = document.getElementById('converterPage');
const historyPage = document.getElementById('historyPage');
const navConverter = document.getElementById('navConverter');
const navHistory = document.getElementById('navHistory');
const pageTitle = document.getElementById('pageTitle');
const pageSubtitle = document.getElementById('pageSubtitle');
const historySearch = document.getElementById('historySearch');
const historyTable = document.getElementById('historyTable');

// Stats
const statTotal = document.getElementById('statTotal');
const statEncode = document.getElementById('statEncode');
const statDecode = document.getElementById('statDecode');
const statFiles = document.getElementById('statFiles');

// Utilities
const formatBytes = (bytes) => {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
};

const showToast = (msg, duration = 2000) => {
  toastMsg.textContent = msg;
  toast.classList.remove('opacity-0', 'pointer-events-none', 'translate-y-2');
  setTimeout(() => {
    toast.classList.add('opacity-0', 'pointer-events-none', 'translate-y-2');
  }, duration);
};

const isValidBase64 = (str) => {
  if (str === "" || str.trim() === "") return true;
  try {
    const b64 = str.replace(/[-_]/g, (m) => (m === '-' ? '+' : '/')).replace(/\s/g, '');
    return btoa(atob(b64)) === b64;
  } catch (err) {
    return false;
  }
};

const updateStats = () => {
  const total = state.history.length;
  const encodes = state.history.filter(h => h.type === 'encode').length;
  const decodes = state.history.filter(h => h.type === 'decode').length;
  
  statTotal.textContent = total;
  statEncode.textContent = encodes;
  statDecode.textContent = decodes;
  statFiles.textContent = state.filesProcessed;
};

const updateHistory = (type, input, output, isFile = false) => {
  if (!input || !output) return;
  
  if (isFile) state.filesProcessed++;
  
  const entry = {
    id: Date.now(),
    type,
    input: input.length > 100 ? input.substring(0, 100) + '...' : input,
    fullInput: input,
    output: output.length > 100 ? output.substring(0, 100) + '...' : output,
    fullOutput: output,
    timestamp: new Date().toLocaleString(),
    isFile
  };
  
  state.history.unshift(entry);
  state.history = state.history.slice(0, 100);
  localStorage.setItem('b64-history', JSON.stringify(state.history));
  updateStats();
  renderHistory();
};

const renderHistory = () => {
  const query = historySearch.value.toLowerCase();
  const filtered = state.history.filter(h => 
    h.input.toLowerCase().includes(query) || 
    h.output.toLowerCase().includes(query)
  );
  
  if (filtered.length === 0) {
    historyTable.innerHTML = '<tr><td colspan="5" class="px-6 py-8 text-center text-slate-500 text-sm">No history found</td></tr>';
    return;
  }
  
  historyTable.innerHTML = filtered.map(item => `
    <tr class="hover:bg-slate-50 transition-colors">
      <td class="px-6 py-3">
        <span class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold ${item.type === 'encode' ? 'bg-blue-100 text-blue-800' : 'bg-emerald-100 text-emerald-800'}">
          ${item.type.toUpperCase()}
        </span>
      </td>
      <td class="px-6 py-3 text-sm text-slate-600 font-mono max-w-xs truncate">${item.input}</td>
      <td class="px-6 py-3 text-sm text-slate-600 font-mono max-w-xs truncate">${item.output}</td>
      <td class="px-6 py-3 text-sm text-slate-500">${item.timestamp}</td>
      <td class="px-6 py-3 text-sm">
        <button onclick="restoreHistory('${item.id}')" class="text-emerald-600 hover:text-emerald-700 font-medium mr-3">Restore</button>
        <button onclick="deleteHistory('${item.id}')" class="text-red-600 hover:text-red-700 font-medium">Delete</button>
      </td>
    </tr>
  `).join('');
};

window.restoreHistory = (id) => {
  const entry = state.history.find(h => h.id == id);
  if (entry) {
    mainInput.value = entry.fullInput;
    processInput();
    switchPage('converter');
  }
};

window.deleteHistory = (id) => {
  state.history = state.history.filter(h => h.id != id);
  localStorage.setItem('b64-history', JSON.stringify(state.history));
  updateStats();
  renderHistory();
};

// Core Logic
const processInput = () => {
  const value = mainInput.value;
  inputSize.textContent = formatBytes(new Blob([value]).size);
  validationError.classList.add('hidden');
  mainInput.classList.remove('ring-red-500');
  
  if (!value) {
    mainOutput.value = '';
    outputSize.textContent = '0 B';
    return;
  }
  
  try {
    if (state.mode === 'encode') {
      let encoded = btoa(unescape(encodeURIComponent(value)));
      if (state.isUrlSafe) {
        encoded = encoded.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
      }
      mainOutput.value = encoded;
    } else {
      if (!isValidBase64(value)) {
        validationError.classList.remove('hidden');
        mainInput.classList.add('ring-2', 'ring-red-500');
        return;
      }
      let b64 = value.replace(/-/g, '+').replace(/_/g, '/');
      while (b64.length % 4) b64 += '=';
      mainOutput.value = decodeURIComponent(escape(atob(b64)));
    }
    outputSize.textContent = formatBytes(new Blob([mainOutput.value]).size);
  } catch (e) {
    console.error(e);
  }
};

const handleFileUpload = (e) => {
  const files = e.target.files || e.dataTransfer.files;
  if (!files.length) return;
  const file = files[0];
  const reader = new FileReader();
  
  reader.onload = (event) => {
    const result = event.target.result;
    let base64 = result.split(',')[1];
    if (state.isUrlSafe) {
      base64 = base64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    }
    mainInput.value = `[File: ${file.name} - ${formatBytes(file.size)}]`;
    mainOutput.value = base64;
    outputSize.textContent = formatBytes(base64.length);
    
    previewArea.classList.remove('hidden');
    if (file.type.startsWith('image/')) {
      previewContent.innerHTML = `<img src="${result}" class="max-h-24 rounded border border-slate-200">`;
    } else {
      previewContent.innerHTML = `<div class="p-3 text-slate-500 text-xs flex flex-col items-center"><svg class="w-6 h-6 mb-1" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z"></path></svg><span>${file.name}</span></div>`;
    }
    updateHistory('encode', `File: ${file.name}`, base64, true);
  };
  reader.readAsDataURL(file);
};

// Page Navigation
const switchPage = (page) => {
  state.currentPage = page;
  
  if (page === 'converter') {
    converterPage.classList.remove('hidden');
    historyPage.classList.add('hidden');
    navConverter.classList.add('sidebar-active');
    navHistory.classList.remove('sidebar-active');
    pageTitle.textContent = 'Base64 Converter';
    pageSubtitle.textContent = 'Encode and decode Base64 strings instantly';
  } else {
    converterPage.classList.add('hidden');
    historyPage.classList.remove('hidden');
    navConverter.classList.remove('sidebar-active');
    navHistory.classList.add('sidebar-active');
    pageTitle.textContent = 'Conversion History';
    pageSubtitle.textContent = 'View and manage all your conversions';
    renderHistory();
  }
};

// Event Listeners
mainInput.addEventListener('input', () => {
  processInput();
  clearTimeout(state.historyTimer);
  state.historyTimer = setTimeout(() => {
    if (mainInput.value && mainOutput.value && !mainInput.value.startsWith('[File:')) {
      updateHistory(state.mode, mainInput.value, mainOutput.value);
    }
  }, 2000);
});

modeEncodeBtn.addEventListener('click', () => {
  state.mode = 'encode';
  document.getElementById('inputTitle').textContent = "Text Input";
  modeEncodeBtn.className = "px-4 py-2 rounded text-sm font-semibold transition-colors bg-white text-emerald-600 shadow-sm";
  modeDecodeBtn.className = "px-4 py-2 rounded text-sm font-semibold transition-colors text-slate-600 hover:text-slate-900";
  processInput();
});

modeDecodeBtn.addEventListener('click', () => {
  state.mode = 'decode';
  document.getElementById('inputTitle').textContent = "Base64 Input";
  modeDecodeBtn.className = "px-4 py-2 rounded text-sm font-semibold transition-colors bg-white text-emerald-600 shadow-sm";
  modeEncodeBtn.className = "px-4 py-2 rounded text-sm font-semibold transition-colors text-slate-600 hover:text-slate-900";
  processInput();
});

urlSafeToggle.addEventListener('change', (e) => {
  state.isUrlSafe = e.target.checked;
  processInput();
});

document.getElementById('clearAll').addEventListener('click', () => {
  mainInput.value = '';
  mainOutput.value = '';
  previewArea.classList.add('hidden');
  processInput();
});

document.getElementById('removeFile').addEventListener('click', () => {
  previewArea.classList.add('hidden');
  mainInput.value = '';
  mainOutput.value = '';
  processInput();
});

fileInput.addEventListener('change', handleFileUpload);

document.getElementById('copyBtn').addEventListener('click', () => {
  if (!mainOutput.value) return;
  navigator.clipboard.writeText(mainOutput.value).then(() => {
    showToast("Copied to clipboard!");
  });
});

document.getElementById('downloadBtn').addEventListener('click', () => {
  if (!mainOutput.value) return;
  const blob = new Blob([mainOutput.value], { type: 'text/plain' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `base64-${Date.now()}.txt`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
  showToast("Downloaded!");
});

document.getElementById('clearHistory').addEventListener('click', () => {
  if (confirm('Clear all history?')) {
    state.history = [];
    state.filesProcessed = 0;
    localStorage.setItem('b64-history', '[]');
    updateStats();
    renderHistory();
    showToast("History cleared");
  }
});

document.getElementById('exportHistory').addEventListener('click', () => {
  const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(state.history, null, 2));
  const downloadAnchorNode = document.createElement('a');
  downloadAnchorNode.setAttribute("href", dataStr);
  downloadAnchorNode.setAttribute("download", "b64_history.json");
  document.body.appendChild(downloadAnchorNode);
  downloadAnchorNode.click();
  downloadAnchorNode.remove();
  showToast("History exported!");
});

historySearch.addEventListener('input', renderHistory);

navConverter.addEventListener('click', () => switchPage('converter'));
navHistory.addEventListener('click', () => switchPage('history'));

// Keyboard Shortcuts
window.addEventListener('keydown', (e) => {
  if (e.ctrlKey && e.key === 'e') {
    e.preventDefault();
    modeEncodeBtn.click();
  }
  if (e.ctrlKey && e.key === 'd') {
    e.preventDefault();
    modeDecodeBtn.click();
  }
});

// Drag & Drop
['dragenter', 'dragover', 'dragleave', 'drop'].forEach(eventName => {
  fileZone.addEventListener(eventName, (e) => {
    e.preventDefault();
    e.stopPropagation();
  }, false);
});

fileZone.addEventListener('dragover', () => {
  fileZone.classList.add('border-emerald-500', 'bg-emerald-50');
});

fileZone.addEventListener('dragleave', () => {
  fileZone.classList.remove('border-emerald-500', 'bg-emerald-50');
});

fileZone.addEventListener('drop', (e) => {
  fileZone.classList.remove('border-emerald-500', 'bg-emerald-50');
  handleFileUpload(e);
});

// Initialize
updateStats();
renderHistory();
