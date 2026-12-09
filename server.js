require('dotenv').config();
const path = require('path');
const express = require('express');
const multer = require('multer');
const { S3Client, ListObjectsV2Command, PutObjectCommand, GetObjectCommand, DeleteObjectCommand } = require('@aws-sdk/client-s3');
const { getSignedUrl } = require('@aws-sdk/s3-request-presigner');

const required = ['AWS_REGION', 'S3_BUCKET', 'AWS_ACCESS_KEY_ID', 'AWS_SECRET_ACCESS_KEY'];
const missing = required.filter(name => !process.env[name]);
if (missing.length) {
  console.error(`Missing ${missing.join(', ')}. Add these values to .env before starting.`);
  process.exit(1);
}

const app = express();
const port = 5500;
const bucket = process.env.S3_BUCKET;
const s3 = new S3Client({ region: process.env.AWS_REGION });
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 5 * 1024 * 1024, files: 10 } });

const safeName = name => name.replace(/[^a-zA-Z0-9._ -]/g, '_');
const toFile = item => ({ id: item.Key, name: item.Key.replace(/^uploads\//, '').replace(/^\d+-/, ''), size: item.Size, added: item.LastModified?.toLocaleDateString() || '', shared: false });

app.use(express.static(path.join(__dirname)));
app.get('/api/files', async (_req, res, next) => {
  try {
    const data = await s3.send(new ListObjectsV2Command({ Bucket: bucket, Prefix: 'uploads/' }));
    res.json((data.Contents || []).map(toFile).sort((a, b) => b.id.localeCompare(a.id)));
  } catch (error) { next(error); }
});
app.post('/api/files', upload.array('files', 10), async (req, res, next) => {
  try {
    await Promise.all(req.files.map(file => s3.send(new PutObjectCommand({
      Bucket: bucket, Key: `uploads/${Date.now()}-${safeName(file.originalname)}`, Body: file.buffer, ContentType: file.mimetype
    }))));
    res.status(201).json({ count: req.files.length });
  } catch (error) { next(error); }
});
app.get('/api/files/:key/download', async (req, res, next) => {
  try {
    const url = await getSignedUrl(s3, new GetObjectCommand({ Bucket: bucket, Key: req.params.key, ResponseContentDisposition: `attachment; filename="${safeName(req.query.name || 'download')}"` }), { expiresIn: 300 });
    res.redirect(url);
  } catch (error) { next(error); }
});
app.get('/api/files/:key/share', async (req, res, next) => {
  try { res.json({ url: await getSignedUrl(s3, new GetObjectCommand({ Bucket: bucket, Key: req.params.key }), { expiresIn: 3600 }) }); }
  catch (error) { next(error); }
});
app.delete('/api/files/:key', async (req, res, next) => {
  try { await s3.send(new DeleteObjectCommand({ Bucket: bucket, Key: req.params.key })); res.sendStatus(204); }
  catch (error) { next(error); }
});
app.use((error, _req, res, _next) => {
  console.error(error);
  const message = error.code === 'LIMIT_FILE_SIZE' ? 'Each file must be 5 MB or smaller.' : 'AWS request failed. Check your .env values and bucket permissions.';
  res.status(500).json({ message });
});
app.listen(port, () => console.log(`CloudKeep is running at http://localhost:${port}`));
