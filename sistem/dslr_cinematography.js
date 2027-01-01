// ============================================================================
// DSLR CINEMATOGRAPHY PROMPTERS ENGINE (sistem/dslr_cinematography.js)
// Menerapkan aturan dari folder "DSLR cinematography Prompters":
// - Katalog lensa prime DSLR (14mm, 24mm, 35mm, 50mm, 85mm, 100mm, 200mm)
//   beserta FOV akurat, bukaan aperture (f/), shutter rule 180°, & ISO dinamis.
// - Generator prompt 7-blok siap salin dari kondisi live kamera/lokasi/waktu.
// - Overlay panduan komposisi Rule of Thirds (0 blur, 0 beban GPU!).
// ============================================================================

const KATALOG_LENSA_DSLR = {
  auto:    { id: 'auto',    mm: 35,  nama: 'Otomatis',          fov: null, aperture: 'f/2.8', deskripsi: 'Mengikuti mode POV kamera aktif.' },
  lensa14: { id: 'lensa14', mm: 14,  nama: '14mm Ultra-Wide',   fov: 76,   aperture: 'f/8.0', deskripsi: 'Lanskap megah, arsitektur & establishing shot.' },
  lensa24: { id: 'lensa24', mm: 24,  nama: '24mm Wide',         fov: 58,   aperture: 'f/5.6', deskripsi: 'Ruang kota luas, drone reveal & aksi.' },
  lensa35: { id: 'lensa35', mm: 35,  nama: '35mm Cinema',       fov: 42,   aperture: 'f/2.0', deskripsi: 'Dokumenter jalanan & walk-and-talk alami.' },
  lensa50: { id: 'lensa50', mm: 50,  nama: '50mm Standard',     fov: 35,   aperture: 'f/1.8', deskripsi: 'Proporsi mata manusia, dialog & potret.' },
  lensa85: { id: 'lensa85', mm: 85,  nama: '85mm Portrait',     fov: 24,   aperture: 'f/1.4', deskripsi: 'Kompresi latar indah & creamy bokeh.' },
  lensa100:{ id: 'lensa100',mm: 100, nama: '100mm Macro',       fov: 19,   aperture: 'f/2.8', deskripsi: 'Detail mikro objek & close-up intim.' },
  lensa200:{ id: 'lensa200',mm: 200, nama: '200mm Telephoto',   fov: 12,   aperture: 'f/4.0', deskripsi: 'Kompresi lapisan gedung & gunung dramatis.' }
};

const KATALOG_SENSOR_DSLR = {
  full_frame: { id: 'full_frame', label: 'Full-Frame 35mm', prompt: 'full-frame DSLR camera, 35mm sensor look' },
  super35:    { id: 'super35',    label: 'Super 35 / APS-C', prompt: 'Super 35 cinema camera, natural depth compression' },
  anamorphic: { id: 'anamorphic', label: 'Anamorphic 2.39:1', prompt: 'anamorphic prime lens, oval bokeh, subtle horizontal lens flare, 2.39:1' }
};

const ATURAN_EXPOSURE_DSLR = {
  dini_hari: { iso: 1600, kelvin: '7500K blue hour',      cahaya: 'cool deep blue pre-dawn sky contrasting warm 2800K streetlamps' },
  sunrise:   { iso: 400,  kelvin: '3400K golden sunrise', cahaya: 'low-angle warm sunrise sunlight casting long soft shadows and golden rim light' },
  pagi:      { iso: 200,  kelvin: '4800K crisp morning',  cahaya: 'soft directional morning sunlight through gentle atmospheric mist' },
  siang:     { iso: 100,  kelvin: '5600K daylight',       cahaya: 'balanced high-dynamic-range daylight with preserved cloud highlights and open shade fill' },
  sore:      { iso: 200,  kelvin: '4000K golden hour',    cahaya: 'warm golden late-afternoon directional sunlight with glowing volumetric light shafts' },
  sunset:    { iso: 640,  kelvin: '2900K amber sunset',   cahaya: 'dramatic orange-magenta sunset backlight creating crisp silhouettes and warm asphalt reflections' },
  malam:     { iso: 1250, kelvin: '2800K/5200K mixed',    cahaya: 'motivated practical streetlamps, vehicle headlights, and warm window reflections in cool night air' }
};

function ambilInfoLensaDSLR(idLensa = 'auto') {
  if (idLensa === 'lebar') return KATALOG_LENSA_DSLR.lensa24;
  if (idLensa === 'normal') return KATALOG_LENSA_DSLR.lensa50;
  if (idLensa === 'tele') return KATALOG_LENSA_DSLR.lensa85;
  return KATALOG_LENSA_DSLR[idLensa] || KATALOG_LENSA_DSLR.auto;
}

function buatPromptDSLRSaatIni(konteks = {}) {
  const lensa = ambilInfoLensaDSLR(konteks.lensa || 'lensa35');
  const fase = konteks.waktuHari || 'siang';
  const exp = ATURAN_EXPOSURE_DSLR[fase] || ATURAN_EXPOSURE_DSLR.siang;
  const rasio = konteks.rasio === 'landscape' ? '16:9 widescreen' : 'vertical 9:16';
  const cuacaTeks = konteks.cuaca === 'hujan' ? 'gentle falling rain, wet reflective asphalt and puddles, soft overcast mist' : 'clear organic atmospheric haze and subtle depth separation';
  const namaLokasi = konteks.lokasi || 'Indonesian town street';
  const subjek = konteks.subjek || 'the main character';
  const modeKam = konteks.modeKamera || 'ikuti';
  const gerakMap = {
    orbit: 'gentle 30-degree arc orbit around the subject',
    keliling: 'smooth continuous 360-degree showcase orbit',
    ikuti: 'smooth stabilized gimbal follow shot keeping steady parallax',
    pov1: 'authentic eye-level first-person steadicam view',
    bahu: 'over-the-shoulder cinematic tracking shot',
    drone: 'slow ascending crane/drone reveal above rooftops',
    sinematik: 'slow steady dolly push-in on motorized slider',
    ikan: 'smooth underwater macro tracking shot with refractive water caustics'
  };
  const gerak = gerakMap[modeKam] || gerakMap.ikuti;
  const grade = (typeof PRESET_COLOR_GRADING !== 'undefined' && PRESET_COLOR_GRADING[konteks.presetGrading])
    ? PRESET_COLOR_GRADING[konteks.presetGrading].label
    : 'Natural DSLR';
  const tm = (konteks.toneMapper || 'aces').toUpperCase();

  const prompt = [
    `Shot on full-frame DSLR camera, ${lensa.mm}mm ${lensa.aperture} prime lens, 24fps, 180-degree shutter (1/50s) natural motion blur, ISO ${exp.iso}.`,
    `Featuring ${subjek} at ${namaLokasi}, rule of thirds composition with 3-layer depth (soft foreground elements, razor-sharp midground subject, creamy bokeh background).`,
    `Camera movement: ${gerak}.`,
    `Lighting & atmosphere: ${exp.cahaya} (${exp.kelvin}), ${cuacaTeks}, volumetric light rays, soft PCSS-style contact shadows, natural subsurface scattering on foliage and skin.`,
    `Materials & color: PBR micro-surface normal and roughness detail, Fresnel water reflections with caustics, ${tm} tone mapping, ${grade} color grading, subtle emissive bloom and halation, fine organic 35mm film grain, ${rasio}.`,
    `Avoid: plastic skin, flat front flash, blown-out clipped highlights, crushed pure blacks, robotic jerky camera motion, flickering lights, morphing artifacts, oversharpening, watermark.`
  ].join(' ');

  return {
    lensa,
    exposure: exp,
    prompt,
    ringkas: `${lensa.mm}mm ${lensa.aperture} • 24fps (1/50s) • ISO ${exp.iso} • ${tm} • ${grade}`
  };
}

function buatOverlayRuleOfThirds(doc, wadah) {
  if (!doc || !wadah) return { aturTampil: () => {}, apakahTampil: () => false };
  let el = doc.getElementById && doc.getElementById('gridRuleOfThirdsDSLR');
  if (!el) {
    el = doc.createElement('div');
    el.id = 'gridRuleOfThirdsDSLR';
    el.hidden = true;
    el.setAttribute('aria-hidden', 'true');
    el.style.cssText = 'position:absolute;inset:0;z-index:9;pointer-events:none;';
    el.innerHTML = `
      <div style="position:absolute;left:33.333%;top:0;bottom:0;width:1px;background:rgba(255,255,255,0.28);"></div>
      <div style="position:absolute;left:66.666%;top:0;bottom:0;width:1px;background:rgba(255,255,255,0.28);"></div>
      <div style="position:absolute;top:33.333%;left:0;right:0;height:1px;background:rgba(255,255,255,0.28);"></div>
      <div style="position:absolute;top:66.666%;left:0;right:0;height:1px;background:rgba(255,255,255,0.28);"></div>
      <div style="position:absolute;left:33.333%;top:33.333%;width:8px;height:8px;margin:-4px 0 0 -4px;border:1px solid rgba(251,191,36,0.55);border-radius:50%;"></div>
      <div style="position:absolute;left:66.666%;top:33.333%;width:8px;height:8px;margin:-4px 0 0 -4px;border:1px solid rgba(251,191,36,0.55);border-radius:50%;"></div>
      <div style="position:absolute;left:33.333%;top:66.666%;width:8px;height:8px;margin:-4px 0 0 -4px;border:1px solid rgba(251,191,36,0.55);border-radius:50%;"></div>
      <div style="position:absolute;left:66.666%;top:66.666%;width:8px;height:8px;margin:-4px 0 0 -4px;border:1px solid rgba(251,191,36,0.55);border-radius:50%;"></div>
      <div style="position:absolute;top:8px;left:50%;transform:translateX(-50%);font:600 9.5px/1 monospace;color:rgba(255,255,255,0.72);background:rgba(0,0,0,0.42);padding:2px 6px;border-radius:4px;">24FPS • 180° (1/50s) • RULE OF THIRDS</div>
    `;
    wadah.appendChild(el);
  }
  return {
    aturTampil: (v) => { el.hidden = !v; return !el.hidden; },
    apakahTampil: () => !el.hidden
  };
}

