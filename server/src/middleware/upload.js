const multer = require('multer');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');

const UPLOAD_DIR = path.join(__dirname, '..', '..', 'uploads');

// ImageKit is the configured media provider; local disk is used only for development without credentials.
const useImageKit = !!process.env.IMAGEKIT_PRIVATE_KEY;
if (!useImageKit) fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024, files: 5 },
  fileFilter: (_req, file, cb) => {
    const ok = /^(image\/(png|jpe?g|webp)|application\/pdf)$/.test(file.mimetype);
    cb(ok ? null : new Error('Only PNG, JPG, WEBP or PDF files are allowed'), ok);
  },
});

// ImageKit upload API (no SDK needed; uses Node 18+ fetch/FormData)
async function uploadToImageKit(f) {
  const ext = path.extname(f.originalname).toLowerCase().replace(/[^.a-z0-9]/g, '');
  const form = new FormData();
  form.append('file', new Blob([f.buffer], { type: f.mimetype }), 'upload' + ext);
  form.append('fileName', crypto.randomBytes(8).toString('hex') + ext);
  form.append('folder', '/sahulat');
  form.append('useUniqueFileName', 'true');
  const res = await fetch('https://upload.imagekit.io/api/v1/files/upload', {
    method: 'POST',
    headers: { Authorization: 'Basic ' + Buffer.from(process.env.IMAGEKIT_PRIVATE_KEY + ':').toString('base64') },
    body: form,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.url) throw new Error(data.message || 'ImageKit upload failed');
  return data.url;
}

// Stores uploaded files -> [{url, name}]
async function saveFiles(files = []) {
  const out = [];
  for (const f of files) {
    let url;
    if (useImageKit) {
      url = await uploadToImageKit(f);
    } else {
      const ext = path.extname(f.originalname).toLowerCase().replace(/[^.a-z0-9]/g, '');
      const name = crypto.randomBytes(12).toString('hex') + ext;
      fs.writeFileSync(path.join(UPLOAD_DIR, name), f.buffer);
      url = `/uploads/${name}`;
    }
    out.push({ url, name: String(f.originalname).slice(0, 120) });
  }
  return out;
}

module.exports = { upload, saveFiles, UPLOAD_DIR };
