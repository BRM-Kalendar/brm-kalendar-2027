window.BRMChanges = {
  change(event) {
    const calendar = window.BRM_SYNC?.data?.changes?.[event.id];
    const cutoff = Date.now() - 14 * 86400000;
    return [calendar, event.organizerChange].find(item =>
      item && ['new','changed','cancelled'].includes(item.kind) && Date.parse(item.at) > cutoff &&
      (item.kind !== 'changed' || changedLabel43(event,item)));
  },
  kind(event) {
    if (event.cancelled === true || ['cancelled','canceled'].includes(String(event.status || '').toLowerCase())) return 'cancelled';
    return this.change(event)?.kind || '';
  },
  badge(event, en = false) {
    const kind = this.kind(event);
    if (!kind) return '';
    if (kind==='changed') {
      const label=changedLabel43(event,this.change(event));
      return label ? `<span class="brm-change changed">${esc(label)}</span>` : '';
    }
    const labels = {new:en?'NEW':'NOVO',cancelled:en?'CANCELLED':'OTKAZANO'};
    return `<span class="brm-change ${kind}">${labels[kind]}</span>`;
  }
};
