const input = document.querySelector('#fileInput');
const uploadButton = document.querySelector('#uploadButton');
const dropZone = document.querySelector('#dropZone');
const fileList = document.querySelector('#fileList');
const emptyState = document.querySelector('#emptyState');
const dialog = document.querySelector('#shareDialog');
const shareName = document.querySelector('#shareFileName');
const shareLink = document.querySelector('#shareLink');
const toast = document.querySelector('#toast');
let files = [];

const formatSize = bytes => bytes < 1024 ? `${bytes} B` : bytes < 1048576 ? `${(bytes / 1024).toFixed(1)} KB` : `${(bytes / 1048576).toFixed(1)} MB`;
const typeLabel = name => (name.split('.').pop() || 'FILE').slice(0, 4).toUpperCase();
const notify = message => { toast.textContent = message; toast.classList.add('show'); setTimeout(() => toast.classList.remove('show'), 2300); };

function render() {
  fileList.innerHTML = '';
  emptyState.hidden = files.length > 0;
  document.querySelector('#fileCount').textContent = files.length;
  document.querySelector('#sharedCount').textContent = files.filter(file => file.shared).length;
  document.querySelector('#storageUsed').textContent = formatSize(files.reduce((sum, file) => sum + file.size, 0));
  files.forEach(file => {
    const row = document.createElement('article'); row.className = 'file-row';
    row.innerHTML = `<div class="file-type">${typeLabel(file.name)}</div><div class="file-info"><div class="file-name" title="${file.name}">${file.name}</div><div class="file-meta">${formatSize(file.size)} · Added ${file.added}</div></div><div class="file-actions"><button class="icon-button" data-action="download" data-id="${file.id}">Download</button><button class="icon-button" data-action="share" data-id="${file.id}">Share</button><button class="icon-button" data-action="delete" data-id="${file.id}">Delete</button></div>`;
    fileList.append(row);
  });
}
async function addFiles(selected) {
  const chosen = [...selected];
  if (chosen.some(file => file.size > 5 * 1024 * 1024)) return notify('For safety, each file must be 5 MB or smaller.');
  const form = new FormData(); chosen.forEach(file => form.append('files', file));
  try {
    const response = await fetch('/api/files', { method: 'POST', body: form });
    if (!response.ok) throw new Error();
    await loadFiles(); notify(`${chosen.length} file${chosen.length > 1 ? 's' : ''} uploaded to private S3 storage.`);
  } catch { notify('Upload failed. Check that the local server is running.'); }
}
async function loadFiles() {
  try { const response = await fetch('/api/files'); if (!response.ok) throw new Error(); files = await response.json(); render(); }
  catch { notify('Could not reach S3. Check the server and .env file.'); }
}
uploadButton.onclick = () => input.click(); dropZone.onclick = () => input.click();
input.onchange = event => { addFiles(event.target.files); input.value = ''; };
['dragenter','dragover'].forEach(event => dropZone.addEventListener(event, e => { e.preventDefault(); dropZone.classList.add('drag'); }));
['dragleave','drop'].forEach(event => dropZone.addEventListener(event, e => { e.preventDefault(); dropZone.classList.remove('drag'); }));
dropZone.addEventListener('drop', event => addFiles(event.dataTransfer.files));
fileList.onclick = event => {
  const button = event.target.closest('button'); if (!button) return;
  const file = files.find(item => item.id === button.dataset.id); if (!file) return;
  if (button.dataset.action === 'delete') fetch(`/api/files/${encodeURIComponent(file.id)}`, { method: 'DELETE' }).then(loadFiles).then(() => notify('File deleted from S3.'));
  if (button.dataset.action === 'download') location.href = `/api/files/${encodeURIComponent(file.id)}/download?name=${encodeURIComponent(file.name)}`;
  if (button.dataset.action === 'share') fetch(`/api/files/${encodeURIComponent(file.id)}/share`).then(response => response.json()).then(data => { file.shared = true; shareName.textContent = file.name; shareLink.value = data.url; render(); dialog.showModal(); }).catch(() => notify('Could not create the share link.'));
};
document.querySelector('#closeDialog').onclick = () => dialog.close();
document.querySelector('#copyButton').onclick = async () => { await navigator.clipboard.writeText(shareLink.value); notify('Demo link copied.'); };
document.querySelector('#clearButton').onclick = async () => { await Promise.all(files.map(file => fetch(`/api/files/${encodeURIComponent(file.id)}`, { method: 'DELETE' }))); await loadFiles(); notify('All S3 files deleted.'); };
loadFiles();
