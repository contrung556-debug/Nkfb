// API cho trang admin (admin.html). BẮT BUỘC gửi header x-admin-password đúng với
// biến môi trường ADMIN_PASSWORD thì mới cho làm gì cả.
const { supa } = require('./_supabase');

function randomKey() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // bỏ ký tự dễ nhầm (0/O, 1/I...)
  const part = () => Array.from({ length: 4 }, () => chars[Math.floor(Math.random() * chars.length)]).join('');
  return `${part()}-${part()}-${part()}`;
}

module.exports = async (req, res) => {
  if (req.headers['x-admin-password'] !== process.env.ADMIN_PASSWORD) {
    return res.status(401).json({ ok: false, reason: 'Sai mật khẩu admin' });
  }
  const db = supa();
  const action = (req.query && req.query.action) || (req.body && req.body.action);

  if (req.method === 'GET' && action === 'list') {
    const { data, error } = await db.from('licenses').select('*').order('created_at', { ascending: false });
    if (error) return res.status(500).json({ ok: false, reason: 'Lỗi máy chủ' });
    return res.status(200).json({ ok: true, items: data });
  }

  if (req.method === 'POST' && action === 'create') {
    const { label, days } = req.body || {};
    const expires_at = days ? new Date(Date.now() + Number(days) * 86400000).toISOString() : null;
    const { data, error } = await db.from('licenses')
      .insert({ key: randomKey(), label: label || null, expires_at }).select().single();
    if (error) return res.status(500).json({ ok: false, reason: 'Lỗi máy chủ' });
    return res.status(200).json({ ok: true, item: data });
  }

  if (req.method === 'POST' && action === 'revoke') {
    const { id, revoked } = req.body || {};
    const { error } = await db.from('licenses').update({ revoked: !!revoked }).eq('id', id);
    if (error) return res.status(500).json({ ok: false, reason: 'Lỗi máy chủ' });
    return res.status(200).json({ ok: true });
  }

  if (req.method === 'POST' && action === 'reset-device') {
    const { id } = req.body || {};
    const { error } = await db.from('licenses').update({ device: null }).eq('id', id);
    if (error) return res.status(500).json({ ok: false, reason: 'Lỗi máy chủ' });
    return res.status(200).json({ ok: true });
  }

  if (req.method === 'POST' && action === 'set-expiry') {
    const { id, days } = req.body || {}; // days = null nghĩa là không hết hạn
    const expires_at = days ? new Date(Date.now() + Number(days) * 86400000).toISOString() : null;
    const { error } = await db.from('licenses').update({ expires_at }).eq('id', id);
    if (error) return res.status(500).json({ ok: false, reason: 'Lỗi máy chủ' });
    return res.status(200).json({ ok: true });
  }

  if (req.method === 'POST' && action === 'delete') {
    const { id } = req.body || {};
    const { error } = await db.from('licenses').delete().eq('id', id);
    if (error) return res.status(500).json({ ok: false, reason: 'Lỗi máy chủ' });
    return res.status(200).json({ ok: true });
  }

  return res.status(400).json({ ok: false, reason: 'Hành động không hợp lệ' });
};
