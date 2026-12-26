// /api/admin/applications : job applications for the admin page. Requires ADMIN_PASSWORD.
//   GET                        -> list applications (newest first) and file storage use
//   GET    ?file=<id>          -> download the attached CV or certificate
//   PATCH  {id, status, note}  -> update status / private note
//   DELETE ?id=<id>            -> delete an application and its file
//   DELETE ?id=<id>&file=1     -> delete only the attached file (keeps the details)
import { send, readJson, clean, requireAdmin } from '../_lib/http.js';
import {
  storeReady, redis, hit, listApplications, getApplication, getApplicationFile, saveApplication,
  deleteApplication, deleteApplicationFile, countAppFiles, MAX_APP_FILES,
} from '../_lib/store.js';

const STATUSES = ['new', 'shortlisted', 'interview', 'hired', 'rejected'];

export default async function handler(req, res) {
  try {
    if (!await requireAdmin(req, res, { storeReady, redis, hit })) return;
    const q = new URL(req.url, 'http://x').searchParams;

    if (req.method === 'GET' && q.get('file')) {
      const id = clean(q.get('file'), 64);
      const f = id && await getApplicationFile(id);
      if (!f) return send(res, 404, { error: 'File not found' });
      const buf = Buffer.from(f.data, 'base64');
      res.statusCode = 200;
      res.setHeader('Content-Type', ['application/pdf', 'image/jpeg', 'image/png'].includes(f.type) ? f.type : 'application/octet-stream');
      res.setHeader('Content-Disposition', `attachment; filename="application-${id}.${f.ext || 'bin'}"`);
      res.setHeader('Content-Length', String(buf.length));
      res.setHeader('Cache-Control', 'no-store');
      res.setHeader('X-Content-Type-Options', 'nosniff');
      return res.end(buf);
    }

    if (req.method === 'GET') {
      const [items, files] = await Promise.all([listApplications(1000), countAppFiles()]);
      return send(res, 200, { items, files: { used: files, max: MAX_APP_FILES } });
    }

    if (req.method === 'PATCH') {
      const body = await readJson(req);
      const id = clean(body?.id, 64);
      const rec = id && await getApplication(id);
      if (!rec) return send(res, 404, { error: 'Application not found' });
      if (body.status !== undefined) {
        if (!STATUSES.includes(body.status)) return send(res, 400, { error: 'Invalid status' });
        rec.status = body.status;
      }
      if (body.note !== undefined) rec.note = clean(body.note, 2000);
      rec.updated_at = new Date().toISOString();
      await saveApplication(rec);
      return send(res, 200, { item: rec });
    }

    if (req.method === 'DELETE') {
      const id = clean(q.get('id'), 64);
      if (!id) return send(res, 400, { error: 'Missing id' });
      if (q.get('file') === '1') {
        const rec = await getApplication(id);
        await deleteApplicationFile(id);
        if (rec && rec.file) { rec.file = { ...rec.file, removed: true }; await saveApplication(rec); }
        return send(res, 200, { ok: true });
      }
      await deleteApplication(id);
      return send(res, 200, { ok: true });
    }

    res.setHeader('Allow', 'GET, PATCH, DELETE');
    return send(res, 405, { error: 'Method not allowed' });
  } catch (err) {
    console.error('applications api failed:', err.message);
    return send(res, 500, { error: 'Server error, please try again' });
  }
}
