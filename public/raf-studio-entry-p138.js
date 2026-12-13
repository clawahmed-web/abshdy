/* P138: the Design Studio reachable from the public pages.
   The button only appears for the owner or staff allowed to design; everyone else
   just sees the design that was saved. */
(() => {
  'use strict';
  // The admin page mounts its own studio button; only the public pages need this one.
  if (document.querySelector('main.admin-layout') || /(^|\/)admin(\.html)?$/.test(location.pathname)) return;
  const GROUP = 'designStudio';
  const ready = fn => document.readyState === 'loading'
    ? document.addEventListener('DOMContentLoaded', fn, { once: true })
    : fn();

  function savedDesign() {
    try {
      const data = (window.__RAF_SEED__ || {})['el3rab-v2-site-data'] || {};
      return (data.settings || {})[GROUP] || null;
    } catch (_) { return null; }
  }
  async function who() {
    try {
      const r = await fetch('/api/access/me', { credentials: 'include', headers: { accept: 'application/json' } });
      if (!r.ok) return null;
      const j = await r.json();
      return j && j.ok ? j : null;
    } catch (_) { return null; }
  }
  function allowed(j) {
    if (!j) return false;
    if (j.role === 'owner') return true;
    const e = j.employee || {};
    return j.role === 'employee' && (e.accessMode === 'full' || (e.permissions || []).includes('themesPanel'));
  }
  async function saveToServer(design) {
    const get = await fetch('/api/admin/settings', { credentials: 'include', headers: { accept: 'application/json' } });
    if (!get.ok) return { ok: false };
    const state = await get.json().catch(() => null);
    const rev = state && state.groups && state.groups[GROUP] ? state.groups[GROUP].revision : undefined;
    const post = await fetch('/api/admin/settings', {
      method: 'POST',
      credentials: 'include',
      headers: { 'content-type': 'application/json', accept: 'application/json' },
      body: JSON.stringify({ group: GROUP, expectedRevision: rev, value: design })
    });
    return { ok: post.ok };
  }

  ready(async () => {
    const api = window.RAF_DESIGN_STUDIO_P122;
    if (!api) return;
    const design = savedDesign();
    if (design) api.setDesign(design);

    const me = await who();
    if (!allowed(me)) return;

    const name = me.role === 'owner' ? 'owner' : (me.employee && me.employee.username) || 'staff';
    const entry = document.createElement('button');
    entry.id = 'rafStudioEntry';
    entry.type = 'button';
    entry.className = 'raf-studio-entry';
    entry.textContent = 'استوديو التصميم';
    entry.hidden = true;
    entry.addEventListener('click', () => {
      api.setSaver(saveToServer);
      api.openFor(name);
      entry.classList.add('is-on');
    });
    document.body.append(entry);
    entry.hidden = false;
  });
})();
