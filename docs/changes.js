window.BRMChanges = {
  change(event) {
    const calendar = window.BRM_SYNC?.data?.changes?.[event.id];
    const cutoff = Date.now() - 14 * 86400000;
    return [calendar, event.organizerChange].find(item =>
      item && ['new','changed','cancelled'].includes(item.kind) && Date.parse(item.at) > cutoff);
  },
  kind(event) {
    if (event.cancelled === true || ['cancelled','canceled'].includes(String(event.status || '').toLowerCase())) return 'cancelled';
    return this.change(event)?.kind || '';
  },
  badge(event, en = false) {
    const kind = this.kind(event);
    if (!kind) return '';
    const labels = {new:en?'NEW':'NOVO',changed:en?'CHANGED':'IZMIJENJENO',cancelled:en?'CANCELLED':'OTKAZANO'};
    return `<span class="brm-change ${kind}">${labels[kind]}</span>`;
  }
};
