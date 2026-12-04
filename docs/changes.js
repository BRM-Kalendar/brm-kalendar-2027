window.BRMChanges = {
  recent(event) {
    const calendar=window.BRM_SYNC?.data?.changes?.[event.id];
    const cutoff=Date.now()-14*86400000;
    return [calendar,event.organizerChange].filter(item=>{
      if (!item || !(Date.parse(item.at)>cutoff)) return false;
      if (isCancelled43(event)) return item.kind==='cancelled' || (item.fields||[]).includes('cancelled');
      if (item.kind==='new') return Boolean(event.time || event.startLocation || event.route || registrationState(event)==='open');
      return item.kind==='changed' && Boolean(changedLabel43(event,item));
    }).sort((a,b)=>Date.parse(b.at)-Date.parse(a.at));
  },
  change(event) {
    return this.recent(event)[0];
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
