# 04. Detail Kualitas Optik, Konsistensi, dan Negative Prompt

Kualitas DSLR bukan dihasilkan oleh kata-kata kosong seperti `"masterpiece, best quality, 16K hyperrealistic"`, melainkan oleh **detail fisik yang benar** dan **larangan yang mencegah artefak AI**.

## 1. Detail Optik & Tekstur Mikro yang Wajib Dihadirkan

Pilih 2–4 detail fisik yang paling relevan dengan adegan:

- **Tekstur Nyata**: `visible skin pores, fine fabric weave, weathered concrete cracks, brushed metal micro-scratches, damp asphalt grain`
- **Karakter Lensa Asli**: `gentle edge softness, subtle natural halation around bright highlights, minimal optical vignette, natural focus falloff`
- **Partikel & Udara**: `floating dust motes in light beam, drifting steam, gentle heat haze, light mist catching backlight`
- **Fisika Permukaan**: `realistic Fresnel reflections on wet glass, soft contact shadows under feet and tires, subsurface scattering on ears and leaves`
- **Tekstur Film Halus**: `fine 35mm film grain, smooth tonal gradation, zero digital oversharpening`

## 2. Aturan Konsistensi Antar-Shot (Untuk Video Multi-Adegan)

Agar beberapa klip/adegan terlihat direkam oleh **satu kru kamera di hari yang sama**:
1. **Kunci Identitas Subjek**: Ulangi deskripsi singkat kostum, warna dominan, rambut, dan properti khas di setiap prompt (*style/character anchor*).
2. **Kunci Paket Kamera & Warna**: Gunakan sensor, *film look/color grade*, dan waktu pencahayaan yang konsisten dalam satu sekuens.
3. **Jaga Arah Pandang & Gerak (180° Axis Rule)**: Bila subjek bergerak dari kiri ke kanan di *shot* 1, pertahankan arah yang sama di *shot* 2 kecuali ada *shot* penyeberangan netral.
4. **Satu Perubahan Besar per Shot**: Pertahankan lokasi atau pencahayaan konsisten ketika mengganti ukuran *shot*.

## 3. Daftar Negative Prompt / Larangan Wajib

Tempelkan daftar yang relevan pada kolom *negative prompt* (atau tulis `"avoid ..."` di akhir prompt bila generator tidak punya kolom terpisah):

### A. Larangan Gaya Plastik / CGI Murahan
```text
plastic skin, waxy face, glossy airbrushed texture, cheap 3D CGI render, video game look, cartoon shading, oversaturated colors, excessive HDR, artificial bloom, harsh digital oversharpening, uncanny valley
```

### B. Larangan Kamera & Exposure
```text
flat front flash lighting, blown-out clipped white sky, crushed pure black shadows, jerky robotic camera motion, artificial digital zoom, excessive shaky cam, extreme fisheye distortion, broken perspective
```

### C. Larangan Artefak Video AI
```text
flickering lights, morphing faces, deformed hands, extra fingers, melting background objects, ghosting trails, frame skipping, jittery textures, warped text, watermark, subtitle burn-in, logo overlay, UI borders
```

> **Catatan untuk proyek 3D / kartun bergaya khusus** (mis. *Clay 3D*, *Kartun Cel*, *Wayang*, atau *Kota 3D*): lepas larangan `"3D CGI render"` / `"cartoon shading"`, lalu pertahankan larangan kamera/exposure (`flat lighting`, `blown-out highlights`, `jerky camera`, `clipped shadows`, `flickering`).

