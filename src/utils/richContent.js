import DOMPurify from 'dompurify';

// Notes used to be plain text (paragraphs split by blank lines). The new editor
// stores HTML, so every reader of `content` goes through these helpers.

export const isHtml = (content = '') => /^\s*<[a-z][\s\S]*>/i.test(content);

const escapeHtml = (text) =>
  text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

export function plainToHtml(content = '') {
  if (isHtml(content)) return content;
  return content
    .split(/\n{2,}/)
    .map(p => p.trim())
    .filter(Boolean)
    .map(p => `<p>${escapeHtml(p).replace(/\n/g, '<br>')}</p>`)
    .join('');
}

// Only YouTube embeds may survive as iframes.
const YOUTUBE_SRC = /^https:\/\/(www\.)?(youtube\.com|youtube-nocookie\.com)\/embed\//;

DOMPurify.addHook('uponSanitizeElement', (node, data) => {
  if (data.tagName === 'iframe' && !YOUTUBE_SRC.test(node.getAttribute('src') || '')) {
    node.parentNode?.removeChild(node);
  }
});

DOMPurify.addHook('afterSanitizeAttributes', (node) => {
  if (node.tagName === 'A' && node.getAttribute('href')) {
    node.setAttribute('target', '_blank');
    node.setAttribute('rel', 'noopener noreferrer');
  }
});

export function sanitizeHtml(html = '') {
  return DOMPurify.sanitize(plainToHtml(html), {
    ADD_TAGS: ['iframe'],
    ADD_ATTR: ['allow', 'allowfullscreen', 'frameborder', 'target', 'data-type', 'data-checked', 'data-youtube-video'],
  });
}

export function toPlainText(content = '') {
  if (!isHtml(content)) return content;
  const doc = new DOMParser().parseFromString(content, 'text/html');
  return doc.body.textContent || '';
}

export function countWords(text = '') {
  const t = text.trim();
  return t ? t.split(/\s+/).length : 0;
}

// ~220 words per minute for Spanish news copy
export const readingMinutes = (words) => Math.max(1, Math.round(words / 220));

// Shrinks uploaded photos so base64 notes stay reasonably small.
export function compressImage(file, maxSize = 1600, quality = 0.85) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = reject;
    reader.onload = () => {
      if (file.type === 'image/gif' || file.type === 'image/svg+xml') return resolve(reader.result);
      const img = new Image();
      img.onerror = reject;
      img.onload = () => {
        const scale = Math.min(1, maxSize / Math.max(img.width, img.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL(file.type === 'image/png' ? 'image/png' : 'image/jpeg', quality));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}
