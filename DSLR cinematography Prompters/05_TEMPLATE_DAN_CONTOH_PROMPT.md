# 05. Template Master & Contoh Prompt Siap Pakai

## 1. Rumus Master Prompt (7 Blok Wajib)

Susun setiap prompt secara berurutan agar AI mudah membaca prioritas visual:

```text
[1. FORMAT & KAMERA] + [2. SHOT SIZE & KOMPOSISI] + [3. SUBJEK & AKSI TUNGGAL] +
[4. LINGKUNGAN & 3 LAPIS KEDALAMAN] + [5. PENCAHAYAAN & ATMOSFER] +
[6. WARNA, OPTIK & MOTION BLUR] + [7. NEGATIVE / LARANGAN]
```

### Template Kosong (Tinggal Isi)

```text
Shot on full-frame DSLR camera, [FOCAL LENGTH] prime lens at [APERTURE], 24fps, 180-degree shutter natural motion blur.
[SHOT SIZE & ANGLE], [COMPOSITION RULE], featuring [SUBJEK + PAKAIAN/CIRI] doing [SATU AKSI JELAS].
Layered depth: [FOREGROUND BURAM], sharp [MIDGROUND SUBJEK], soft bokeh [BACKGROUND LOKASI].
Camera movement: [SATU GERAKAN KAMERA FISIK].
Lighting: [SUMBER CAHAYA NYATA + ARAH + SUHU WARNA/WAKTU], [ATMOSFER/PARTIKEL], high dynamic range with natural shadow detail.
Color & optics: [PALET/EMULSI FILM], realistic skin and material textures, subtle halation, fine organic 35mm grain, [RASIO ASPEK].
Avoid: plastic skin, CGI look, oversharpening, excessive HDR, flickering, morphing, robotic camera motion, text/watermark.
```

---

## 2. Contoh Prompt Siap Salin

### A. Portrait / Lifestyle (Golden Hour — 9:16 Reels/TikTok)
```text
Shot on full-frame DSLR camera, 85mm f/1.8 prime lens, 24fps, 180-degree shutter natural motion blur. Medium close-up at eye level, rule of thirds composition, an Indonesian barista gently pouring steamed milk into a ceramic cup of coffee, calm natural expression. Foreground blurred wooden counter edge and steam rising near the lens, sharp midground on the barista's hands and cup, warm creamy bokeh café interior behind. Camera movement: slow steady dolly push-in on a motorized slider. Golden hour sunlight streaming from a side window at camera left, backlit steam glowing softly, floating dust motes, preserved highlight roll-off. Warm Kodak Portra 400 color grade, realistic skin pores and fabric texture, subtle halation, fine 35mm film grain, vertical 9:16. Avoid: plastic skin, waxy hands, oversaturated colors, excessive HDR, flickering, warped cup, robotic camera, watermark.
```

### B. Malam Hujan / Jalanan Kota (Cinematic Moody — 16:9)
```text
Shot on full-frame DSLR camera, 35mm f/1.4 prime lens, 24fps, ISO 1250, 180-degree shutter natural motion blur. Wide-to-medium tracking shot, low eye-level perspective, a young commuter holding a clear umbrella walking away along a wet Indonesian city sidewalk at night. Foreground out-of-focus bokeh streetlights and falling raindrops illuminated by passing headlights, sharp midground on the glistening umbrella and wet jacket, blurred neon shop signs reflecting across dark asphalt behind. Camera movement: smooth stabilized gimbal follow shot keeping steady distance behind the subject. Motivated practical lighting from amber sodium streetlamps (2800K) contrasting cool cyan reflections (5600K) on rain-soaked pavement, thin evening mist. Subtle teal and amber cinema color grade, rich shadow detail, natural water reflections, fine organic low-light grain, 16:9 widescreen. Avoid: crushed pure blacks, blown-out white neon, digital chroma noise, flickering, deformed umbrella, jerky handheld, watermark.
```

### C. Makro Produk / Makanan (Commercial Detail — 1:1 / 9:16)
```text
Shot on full-frame DSLR camera, 100mm f/2.8 macro prime lens, 60fps smooth slow motion, crisp shutter detail. Extreme close-up, diagonal leading line composition, freshly roasted espresso slowly pouring from a stainless portafilter into a pre-warmed thick glass cup, golden crema swirling smoothly. Shallow focus razor-sharp on the falling coffee stream and micro-bubbles, dark blurred textured slate background. Camera movement: static locked-off tripod with imperceptible micro-slider drift. Soft directional overhead diffused key light from camera right, warm crisp rim light catching the glass rim and delicate steam wisps. True-to-life commercial color grade, rich appetizing amber and espresso browns, realistic condensation and metal micro-scratches, subtle specular highlights, fine clean grain. Avoid: fake glossy plastic liquid, CGI sheen, flat front flash, overexposure, flickering, text/logo overlay.
```

### D. Lanskap & Arsitektur Megah (Drone / Crane — 16:9)
```text
Shot on Super 35 cinema camera, 24mm f/8 prime lens, 24fps, deep focus sharp from foreground to horizon. Extreme wide establishing shot, leading line following a winding mountain road toward mist-covered hills and a traditional town valley at sunrise. Foreground dark pine tree silhouettes framing the left edge, crisp midground valley with waking sunlight touching rooftops, majestic distant mountain peaks layered in soft aerial haze. Camera movement: slow ascending crane reveal shot rising steadily above the canopy. Low-angle sunrise golden light (3500K) casting long soft shadows and delicate volumetric god rays through valley mist, high dynamic range with detailed clouds. Cinematic earthy color grade, natural rolled-off greens, subtle atmospheric depth, fine 35mm grain, 16:9. Avoid: overly saturated neon green grass, flat noon lighting, clipped white sky, choppy drone whip pan, flickering trees, watermark.
```

### E. Adaptasi untuk Adegan 3D Kota / Motion Format
```text
Cinematic DSLR lens feel applied to a stylized 3D city scene: virtual 35mm lens (medium FOV), 24fps feel, smooth ease-in-out motorized drone-to-eye-level tracking shot following the active character through the sunlit town street. 3-layer framing with foreground lamp post/tree foliage passing softly, sharp midground subject and realistic vehicles, soft atmospheric fog separating distant buildings and mountains. Low golden late-afternoon directional sunlight casting long soft shadows, warm streetlamp practical lights waking up at sunset, balanced teal-blue shadow fill. Zero sudden jumps, zero wall clipping, clean readable silhouette, subtle organic motion, 9:16 vertical safe framing (subject in middle third).
```

---

## 3. Daftar Cek Cepat Sebelum Menjalankan Prompt

- [ ] Apakah panjang lensa (`mm`) dan bukaan (`f/`) sudah tertulis?
- [ ] Apakah ada **tepat 1 aksi utama** dan **1 gerakan kamera fisik**?
- [ ] Apakah sumber cahaya, arah, dan waktu/suhu warna sudah spesifik?
- [ ] Apakah sudah ada pemisahan **Foreground / Midground / Background**?
- [ ] Apakah rasio aspek (`9:16`, `16:9`, atau `2.39:1`) sudah sesuai platform tujuan?
- [ ] Apakah *negative prompt* sudah ditempelkan untuk mencegah artefak plastik/AI?

