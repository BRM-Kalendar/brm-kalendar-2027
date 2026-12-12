'use strict';

function renderSettings() {
  const helpOpen = $('help-guide')?.open;
  const transferOpen = $('personal-transfer')?.open;
  const sync = window.BRM_SYNC.data;
  if(!euroFeed.data&&!euroFeed.failed)void loadEuropeanCalendar();
  const updates=$('calendar-updates')?.open;
  const checked=[
    [t('Regionalni kalendar · ACP','Regional calendar · ACP'),sync?.checkedAt, sync?.acpStatus==='failed'||window.BRM_SYNC.status!=='online',false,'ACP'],
    [t('Regionalni kalendar · LRM','Regional calendar · LRM'),sync?.lrmCheckedAt,sync?.lrmStatus==='failed'||window.BRM_SYNC.status!=='online',false,'LRM'],
    [t('ACP · Europski BRM','ACP · European BRMs'),euroFeed.data?.checkedAt,euroFeed.failed||euroFeed.data?.retained?.length,true],
    [t('LRM · Međunarodne vožnje','LRM · International rides'),extraStatus.world,extraStatus.worldFailed],
    [t('Prijave na brevete','Brevet entries'),extraStatus.reg,extraStatus.monitor?.status==='failed'||extraStatus.regFailed],
    [t('Rezultati','Results'),hrStats.feed?.checkedAt,hrStats.source!=='live']
  ];
  const status=(stamp,failed,snapshot)=>!stamp?t('Nema provjere','No check available'):failed?t('Spremljeni podaci','Saved data'):
    Date.now()-Date.parse(stamp)>7*86400000?t('Starije od 7 dana','Over 7 days old'):snapshot?t('Izdanje za sezonu 2027.','2027 season edition'):t('Provjereno','Checked');
  $('other').innerHTML = `
    <div class="settings-head">
      <h2>${t('Postavke','Settings')}</h2>
      <span class="muted" id="release-version">${BRM_RELEASE.version}</span>
    </div>
    <div class="settings-main">
    <details id="personal-transfer" class="panel ride-more" ${transferOpen ? 'open' : ''}><summary>${t('Prijenos osobnog plana i postavki','Transfer personal plan and settings')}</summary>
      <p>${t('Na drugi uređaj možeš prenijeti svoj plan, ručno evidentirane vožnje i postavke. Objavljene rezultate možeš ponovno učitati odabirom imena vozača.','Transfer your plan, manually recorded rides and settings to another device. Select a rider by name to load published results again.')}</p>
      <label><input id="restore-prefs" type="checkbox" ${(restorePreferenceChoice ?? usesFreshSettings()) ? 'checked' : ''}> ${t('Preuzmi postavke iz kopije','Restore settings from backup')}</label>
      <div class="row">${btn('backup',t('Izvezi sigurnosnu kopiju','Export backup'),'primary')}${btn('import',t('Uvezi sigurnosnu kopiju','Import backup'))}</div><p id="backup-summary" role="status">${importSummary ? backupSummaryText(importSummary) : ''}</p>${saveError?`<p class="danger">${t('Preglednik ne dopušta lokalno spremanje. Izvezi kopiju!','Browser blocked local storage. Export a backup!')}</p>`:''}
    </details>
    <details class="panel ride-more" id="calendar-updates" ${updates?'open':''}>
      <summary>${t('Ažuriranje kalendara','Calendar updates')}</summary>
      <p class="muted">${t('Posljednja uspješna provjera','Last successful check')}</p>
      <dl class="checked-sources">${checked.map(([label,stamp,failed,snapshot,source]) =>
        `<div><dt>${label}</dt><dd>${stamp ? esc(formatSync(stamp)) : '—'}<small>${status(stamp,failed,snapshot)}</small></dd>
        ${source ? '<dd class="source-change" id="sync'+source+'"></dd>' : ''}</div>`).join('')}
      </dl>
      <p class="muted" id="syncDetail"></p>
      ${btn('refreshData',t('Osvježi kalendar','Refresh calendar'))}
      <span id="refreshStatus" role="status"></span>
    </details>
    <details id="help-guide" class="panel ride-more" ${helpOpen?'open':''}>
      <summary>${t('Pomoć i upute','Help and instructions')}</summary>
      <div class="help-actions">
        <a class="link" id="settings-guide" href="BRM_2027_Korisnicke_upute.pdf" target="_blank" rel="noopener">${t('Korisničke upute (PDF)','User guide (PDF)')}</a>
        <button type="button" class="tool" id="settings-contact" aria-haspopup="dialog" aria-controls="contact-dialog">${t('Kontakt','Contact')}</button>
      </div>
      <p class="muted">${t('Za prvo otvaranje PDF-a potrebna je internetska veza.','An internet connection is required to open the PDF for the first time.')}</p>
    <section id="app-installation">
      <h3>${t('Instalacija aplikacije','Install app')}</h3>
      <p class="install-fallback">${t('Na Androidu otvori izbornik Chromea. Na iPhoneu u Safariju odaberi Dijeli pa Dodaj na početni zaslon.','On Android, use the Chrome menu. In Safari on iPhone, choose Share and Add to Home Screen.')}</p>
      <div id="install-actions"><span id="install-current" hidden></span></div>
    </section>
    </details>
    </div>`;
  $('settings-contact').onclick=openCalendarContact;
  renderBRMSync(state.prefs.lang==='en');
  window.dispatchEvent(new Event('brm-settings-rendered'));
}
