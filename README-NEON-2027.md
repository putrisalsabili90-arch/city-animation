# Neon Hoodie 2027

Pratinjau karakter tersedia di `preview-neon.html`. Buka di browser yang mendukung WebGL.
Pilih Diam, Berjalan, atau Berlari. Gunakan kotak badan dasar untuk melepas tampilan outfit.

Karakter **Neon Hoodie** juga terdaftar dalam proyek utama melalui `index.html`.
Model khusus berada di `karakter/model_neon_2027.js` dan pendaftarannya di
`karakter/neon_hoodie.js`. Karakter lain tetap memakai pembuat karakter lama.
Three.js tersedia lokal di `vendor/three.min.js`.

Siku dan lutut memakai permukaan lentur mengikuti sendi. Tali memiliki tiga ruas
prosedural. Hoodie dan saku mengikuti torso; belum ada simulasi kain fisik penuh.
Pengujian mencakup pembuatan model, 36 pose, dan pergantian badan dasar melalui Node.
