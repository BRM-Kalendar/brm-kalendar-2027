'use strict';

let restorePreferenceChoice = null;
let importSummary = null;

function usesFreshSettings() {
  const local = {...defaults.prefs, seasonSource:'log'};
  return !Object.keys(state.records).length && !state.extra.length && !Object.keys(state.prefs.rc12AwardStarts || {}).length &&
    Object.keys(local).every(key => (state.prefs[key] ?? local[key]) === local[key]);
}

function backupSummaryText({added, present, conflicting, restorePrefs}) {
  const counts = t(
    `Nove vožnje: ${added}. Već evidentirane: ${present}. Sa sukobom: ${conflicting}.`,
    `New rides: ${added}. Already recorded: ${present}. Conflicting: ${conflicting}.`
  );
  return counts + ' ' + (restorePrefs
    ? t('Postavke iz kopije.', 'Settings from backup.')
    : t('Postavke ovog uređaja.', 'Settings from this device.'));
}

function sameBackupValue(a, b) {
  if (a === b) return true;
  if (!a || !b || typeof a !== 'object' || typeof b !== 'object' || Array.isArray(a) !== Array.isArray(b)) return false;
  const keys = Object.keys(a);
  return keys.length === Object.keys(b).length && keys.every(k => Object.hasOwn(b,k) && sameBackupValue(a[k],b[k]));
}

function prepareBackupImport(backup, restorePrefs) {
  const object = value => value !== null && typeof value === 'object' && !Array.isArray(value);
  const validKey = id => id && !Object.hasOwn(Object.prototype,id);
  const statuses = new Set(sts().map(([status]) => status));
  const types = ['brm','lrm','fleche','pbp','perm','br','ultra','other'];
  const date = value => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value);
  if (!object(backup) || backup.schema !== 2 || !object(backup.records) || !Array.isArray(backup.extra) || !object(backup.prefs)) throw Error('schema');
  const incomingEvents = new Map();
  for (const event of backup.extra) {
    if (!object(event) || typeof event.id !== 'string' || !event.id.startsWith('own:') ||
        typeof event.t !== 'string' || !date(event.date) || !Number.isFinite(event.k) || event.k <= 0 ||
        !types.includes(event.type) || !Object.hasOwn(ISO_COUNTRIES,event.c) || incomingEvents.has(event.id)) throw Error('ride');
    incomingEvents.set(event.id,event);
  }
  for (const [id, record] of Object.entries(backup.records)) {
    if (!validKey(id) || !object(record) || !statuses.has(record.status)) throw Error('record');
  }
  const checks = {
    lang: value => ['hr','en'].includes(value), dark: value => typeof value === 'boolean',
    awardCandidate: value => typeof value === 'string', confirmedAwardRider: value => typeof value === 'string',
    statisticsRider: value => typeof value === 'string', seasonSource: value => ['log','published'].includes(value),
    srYear: value => /^\d{4}$/.test(String(value)) && ['string','number'].includes(typeof value),
    rcStartContext: value => typeof value==='string' && /^\d{4}-(0[1-9]|1[0-2])\|(log|published\|.+)$/.test(value),
    rcStart: value => typeof value === 'string' && /^\d{4}-(0[1-9]|1[0-2])$/.test(value),
    rc12AwardStarts: value => object(value) && Object.entries(value).every(([key,month]) =>
      /^\d{4}\|[^|]+\|[1-9]\d*$/.test(key) && typeof month==='string' && /^\d{4}-(0[1-9]|1[0-2])$/.test(month) &&
      month>='2024-01' && seriesMonth(month,11)<=key.slice(0,4)+'-12'),
    longAwardPeriods: value => object(value) && Object.entries(value).every(([key,start]) =>
      /^.+\|(5000|10000)$/.test(key) && date(start)),
    r5Start: date, r10Start: date
  };
  const prefs = {...state.prefs};
  if(restorePrefs && !Object.hasOwn(backup.prefs,'rcStartContext'))delete prefs.rcStartContext;
  for (const [key, validate] of Object.entries(checks)) {
    if (!Object.hasOwn(backup.prefs,key)) continue;
    const value = backup.prefs[key];
    if (!validate(value)) throw Error('preferences');
    if (restorePrefs) prefs[key] = key === 'srYear' ? Number(value) : value;
  }

  // Older exports kept one alternative per ride. Preserve that shape until a second distinct version exists.
  const conflicts = Object.create(null);
  function archive(id, alternative) {
    const saved = conflicts[id];
    if (!saved) { conflicts[id] = alternative; return; }
    const versions = Array.isArray(saved) ? saved : [saved];
    if (!versions.some(v => sameBackupValue(v,alternative))) conflicts[id] = [...versions,alternative];
  }
  for (const previous of [state.importConflicts, backup.importConflicts]) {
    if (previous == null) continue;
    if (!object(previous)) throw Error('conflicts');
    for (const [id, entry] of Object.entries(previous)) {
      if (!validKey(id)) throw Error('conflict id');
      for (const version of Array.isArray(entry) ? entry : [entry]) {
        if (!object(version)) throw Error('conflict record');
        archive(id,version);
      }
    }
  }

  const records = {...state.records};
  const events = new Map(state.extra.map(e => [e.id,e]));
  const summary = {added:0, present:0, conflicting:0, restorePrefs};
  for (const id of new Set([...Object.keys(backup.records), ...incomingEvents.keys()])) {
    const existing = Object.hasOwn(records,id) || events.has(id);
    const local = records[id], incoming = backup.records[id];
    let conflict = false;
    if (incoming && local && !sameBackupValue(local,incoming)) {
      conflict = true;
      const completed = local.status === 'planned' && incoming.status === 'done';
      records[id] = completed ? incoming : local;
      archive(id,completed ? local : incoming);
    } else if (incoming) {
      records[id] = incoming;
    }
    const event = incomingEvents.get(id);
    if (event && events.has(id) && !sameBackupValue(events.get(id),event)) {
      conflict = true;
      archive(id,{event});
    } else if (event) {
      events.set(id,event);
    }
    if (conflict) summary.conflicting++;
    else if (existing) summary.present++;
    else summary.added++;
  }
  const next = {...state, records, extra:[...events.values()], prefs, importConflicts:conflicts, migratedV4:true,
    eventSnapshots:{...validSnapshots(backup.eventSnapshots),...state.eventSnapshots}};
  return {next, summary};
}
