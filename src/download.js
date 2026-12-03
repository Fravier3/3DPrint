const maxBytes = 140 * 1024 * 1024;

function fileName(url) {
  const filename = decodeURIComponent(new URL(url).pathname.split('/').pop());
  if (!filename || /[\/\\\u0000-\u001f]/.test(filename)) throw new Error('Nombre de archivo inválido');
  return filename;
}

async function getFile(url, signal, useBytes) {
  const response = await fetch(url, { signal });
  const contentType = response.headers.get('Content-Type') || '';
  if (!response.ok || !response.body || /html|json/i.test(contentType)) throw new Error('Archivo no disponible');
  const reader = response.body.getReader();
  const chunks = [];
  let size = 0;
  try {
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      useBytes(value.length);
      chunks.push(value);
      size += value.length;
    }
  } finally {
    reader.releaseLock();
  }
  if (!size) throw new Error('Archivo vacío');
  const bytes = new Uint8Array(size);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.length;
  }
  return bytes;
}

async function getBundle(urls, signal, useBytes) {
  const files = Object.create(null);
  let next = 0;
  async function fetchFiles() {
    while (next < urls.length) {
      const index = next++;
      const url = urls[index];
      const name = fileName(url);
      const bytes = await getFile(url, signal, useBytes);
      files[name in files ? (index + 1) + '-' + name : name] = bytes;
    }
  }
  const { zip } = await import('three/addons/libs/fflate.module.js');
  await Promise.all(Array.from({ length: Math.min(urls.length, 4) }, fetchFiles));
  return new Promise((resolve, reject) => {
    zip(files, { level: 0 }, (error, bytes) => error ? reject(error) : resolve(bytes));
  });
}

export async function saveDownload(option, id) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 240000);
  let size = 0;
  function useBytes(count) {
    size += count;
    if (size > maxBytes) throw new Error('Descarga demasiado grande');
  }
  try {
    const bundle = option.method === 'bundle';
    const bytes = bundle
      ? await getBundle(option.files, controller.signal, useBytes)
      : await getFile(option.url, controller.signal, useBytes);
    const blob = new Blob([bytes], { type: bundle ? 'application/zip' : 'application/octet-stream' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = bundle ? id + '.zip' : fileName(option.url);
    document.body.append(anchor);
    anchor.click();
    anchor.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
  } finally {
    clearTimeout(timeout);
    controller.abort();
  }
}
