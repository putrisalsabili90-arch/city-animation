# Queue Anti-Templating — city-animation

Aturan Jack (2027-01-02): **haram templating**. Setiap bangunan, objek, kendaraan, dan karakter diidentifikasi dulu satu per satu — apa namanya, apa fungsinya — lalu didesain unik sesuai fungsi/perannya. Dilarang blok helper seragam yang ditempel ke banyak item hanya beda warna/angka. Kerja bertahap step by step mengikuti antrean ini: satu item selesai + terverifikasi, baru item berikutnya.

## Sistem queue

> **Koreksi Jack (2027-01-02 18:34 WIB):** detail berlebihan membuat karakter/objek rame dan banyak yang tidak dibutuhkan. Hansip, Dokter, Tempat Sampah, dan Banaspati (item queue terakhir) disederhanakan: hanya penanda yang dibutuhkan dan terbaca, bersih toon. Aturan lanjutan queue: unik secukupnya, jangan menumpuk aksesori kecil; verifikasi visual di browser sebelum selesai.

1. **Identifikasi**: nama, fungsi/peran, siluet/penanda khas yang membedakannya dari item lain.
2. **Redesign unik**: bentuk lahir dari fungsi item itu sendiri; helper generik hanya boleh untuk konstruksi dasar (kotak/tabungs), bukan komposisi siluet yang sama antar-item.
3. **Kunci anti-templating** di `uji.js`: item SELESAI-UNIK dilarang memakai blok helper seragam dan wajib punya token penanda uniknya.
4. **Verifikasi**: syntax, `node uji.js`, lalu cek browser siang/malam di spawn terdekat sebelum item ditandai selesai.
5. Status: `SELESAI-UNIK` → `ANTRE-TEMPLATE (prioritas)` (terbukti blok seragam/atap dobel) → `ANTRE-CEK-HELPER` (memakai helper HS, wajib cek visual satu per satu) → `ANTRE-IDENTIFIKASI` (belum diaudit) → `INFRASTRUKTUR` (file sistem/helper, bukan item visual).

Inventaris: 393 file — Bangunan 34, Karakter 143, Kendaraan 18, Objek 198. Status: ANTRE-CEK-HELPER 1, ANTRE-IDENTIFIKASI 330, ANTRE-TEMPLATE (prioritas) 0, INFRASTRUKTUR (bukan item visual) 9, SELESAI-UNIK 53.

## Urutan kerja (prioritas)

1. ~~Rumah Sakit~~ SELESAI-UNIK (queue #1, 2027-01-02): blok template-6 + atap dobel dihapus; siluet dari fungsi — jembatan penghubung kaca ke sayap Ruang Jenazah, menara lift blankar silinder, portal lengkung IGD, sirip peneduh hanya sayap rawat barat, satu dak parapet asli.
2. ~~Pos SAR~~ SELESAI-UNIK (queue #2, 2027-01-02): blok template batch 3 + struktural dan atap dobel dihapus; siluet dari fungsi SAR — dek observasi komando kaca asimetris menghadap helipad, portal hoist di atas garasi logistik, dinding panjat latihan penyelamatan timur, tangga sangkar dak barat, cerobong genset, satu dak parapet asli.
3. ~~Bandara terminal~~ SELESAI-UNIK (queue #3, 2027-01-02): blok template + atap dobel (slab clerestory ditumpuk atap bertingkat) dan kanopi pelat terpisah dihapus; siluet dari fungsi terminal — satu atap sayap airfoil menyapu dari airside memuncak di atas lobi check-in lalu turun menaungi curb drop-off keberangkatan (kolom V), wingtip meruncing swept-back, sirip ekor tegak di ujung barat, skylight tulang punggung, pita clerestory kaca inset, signage di leading edge. Berikutnya 5. Kantor polisi → 6. Supermarket → 7. Sekolah → 8. Pom bensin → 9. Pemadam kebakaran. Setelah itu ANTRE-CEK-HELPER per kategori (bangunan sisa → kendaraan → objek → karakter), lalu ANTRE-IDENTIFIKASI.
4. ~~Barbershop~~ SELESAI-UNIK (queue #4, 2027-01-02): identifikasi tempat pangkas rambut pria; blok helper seragam batch 4 + struktural dan atap dobel dihapus; siluet dari fungsi cukur — mahkota atap sisir raksasa + gunting silang di atas papan nama, awning bergaris merah-krem ber-valance scallop di atas pintu geser, tiang sudut fasad bergaris diagonal barber pole, jendela lengkung samping sejajar stasiun cermin, skylight miring di atas stasiun cukur, pintu servis belakang; satu dak parapet asli.
5. ~~Kantor polisi~~ SELESAI-UNIK (queue #5, 2027-01-02): identifikasi gabungan pelayanan publik terbuka + penahanan tertutup; blok helper seragam batch 3 + struktural dan atap tumpuk dihapus; siluet dari kontras fungsi — sayap kiri kaca terbuka SPKT • LAPOR 110 + papan PIKET 24 JAM, sayap kanan dinding masif berjendela celah berjeruji + dado biru zona tahanan, kanopi pintu lightbar patroli merah-putih-biru, mahkota lencana perisai berbintang + 110, antena radio komunikasi lattice + dish, tiang bendera halaman, pagar jeruji hanya depan sayap sel dengan gerbang terbuka di jalur mobil patroli; satu dak parapet asimetris (blok sel lebih tinggi). Berikutnya 7. Sekolah → 8. Pom bensin → 9. Pemadam kebakaran.

6. ~~Supermarket~~ SELESAI-UNIK (queue #6, 2027-01-02): identifikasi toko belanja mandiri (ambil troli → lorong gondola → produk segar/dingin → kasir; stok via loading dock + rantai dingin); blok helper seragam batch 1 + struktural dan atap biru bertumpuk dihapus; siluet dari alur belanja — kanopi pintu keranjang troli berkawat bergagang merah + roda, tiga atap lengkung lorong belanja ber-skylight, fasad kanan barcode harga + nomor kode, etalase segar kiri berpeti buah + papan SEGAR SETIAP HARI, tanda MASUK/KELUAR, label PROMO miring berlubang tali di atap, dua kondensor cold-storage berkipas di atap belakang, loading dock belakang ber-roller door/bumper/hazard. Berikutnya 7. Sekolah → 8. Pom bensin → 9. Pemadam kebakaran.
7. ~~Sekolah~~ SELESAI-UNIK (queue #7, 2027-01-02): identifikasi kampus berbentuk U — belajar (Kelas A/B/C + perpustakaan), pimpinan/guru di tengah, UKS/toilet sayap barat, halaman upacara + tiang bendera di selatan; blok helper seragam batch 2 + struktural dan atap bertingkat tumpuk di slab dihapus; siluet dari fungsi sekolah — satu atap pelana genteng panjang bergevel segitiga + lubang angin bulat, dormer ventilasi hanya di atas dua ruang kelas, menara jam + lonceng kuningan di sumbu tengah di atas Kepsek/Guru, papan SEKOLAH di fascia tritisan, skirting hijau tua per segmen dinding, papan mading di selasar, kanopi selasar miring; sayap UKS/toilet mono-pitch miring ke halaman, sayap Kelas C/perpus pelana memanjang utara-selatan. Berikutnya 8. Pom bensin → 9. Pemadam kebakaran.
8. ~~Pom bensin~~ SELESAI-UNIK (queue #8, 2027-01-02): identifikasi SPBU drive-through — 3 pulau dispenser, kanopi lajur, totem harga, minimarket/toilet belakang; blok template kanopi dihapus; siluet dari fungsi pengisian — satu kanopi, tetes BBM tegak di atap, papan gantung nomor pulau 1/2/3, chevron lantai arah lajur, totem dua baris harga Pertalite/Pertamax. Berikutnya 9. Pemadam kebakaran.
9. ~~Pemadam kebakaran~~ SELESAI-UNIK (queue #9, 2027-01-02): identifikasi markas Damkar 113 — armada keluar secepatnya, komando dispatch siaga 24 jam, selang basah dikeringkan tergantung; blok helper seragam batch 3 + struktural dan atap tumpuk dihapus; siluet dari fungsi markas — 2 bay sectional merah bernomor BAY 1/2 berderet jendela atas + kubah sirine ambang + louver buang asap + chevron hazard apron, papan SIAGA 24 JAM di sayap komando, satu dak parapet asli berlencana api tegak di kiri papan nama, skylight miring di atas tiap bay, tangki air cadangan horizontal di dak, antena radio komando, dan menara selang terbuka berbraces dengan tiga selang tergantung mengering + kabin pantau kaca beratap limas. ANTRE-TEMPLATE habis; berikutnya ANTRE-CEK-HELPER bangunan sisa satu per satu (Masjid → Pasar → Perumahan → Pusat kota → Warung), lalu kendaraan → objek → karakter, lalu ANTRE-IDENTIFIKASI.

10. ~~Masjid~~ SELESAI-UNIK (queue cek-helper #10, 2027-01-02): identifikasi rumah ibadah — lepas alas kaki di serambi, wudhu pelataran barat, shalat ber-shaf menghadap kiblat (mihrab+mimbar), bedug + menara adzan; blok helper seragam batch 2 + struktural (panel/plinth/bracket/lis/ventilasi/bevel/cornice/kolom dobel tiang serambi/bukaan inset di atas jendela samping) dihapus; siluet dari fungsi ibadah — kisi geometris mashrabiya belah ketupat hijau-emas di jendela fasad, lengkung runcing membingkai pintu utama, kapital muqarnas bertingkat + usuk kayu terbuka serambi, ambang strip lepas alas kaki, papan JADWAL SHALAT berdiri di serambi, merlon parapet bertingkat keliling dak, 12 jendela lengkung leher kubah utama, celah tangga menara bergeser mengikuti tangga putar (selatan+timur), balustrade balkon muadzin terbuka menggantikan balok emas solid, bukaan lengkung lentera menara. Berikutnya ANTRE-CEK-HELPER bangunan sisa: Perumahan → Pusat kota → Warung.

11. ~~Pasar~~ SELESAI-UNIK (queue cek-helper #11, 2027-01-02): identifikasi pasar tradisional — gapura koridor tengah, 10 los komoditas spesialis berterpal (ikan/ayam/sayur/tahu-tempe/kelapa/beras-telur + rempah/jajanan/buah/kopi), pedagang di balik meja, lentera amber malam; blok helper seragam gerbang (panel/ventilasi/lis/cornice/kolom/massa chamfer) + lapak (panel/bracket/kolom/cornice/bevel) dan atap lapak tingkat-2 tumpuk dihapus; siluet dari fungsi pasar — gapura beratap joglo terangkat berbubungan + mustaka, pilar beranyaman gedek bambu bertudung tumpeng berkerucut, papan petunjuk komoditas kiri/kanan koridor tergantung di bawah balok, untaian cabai tergantung di sisi gapura, papan PASAR TRADISIONAL tetap di depan atap; tiap los satu terpal miring berjahitan sambungan kain + gulungan terpal di tepi belakang, rumbai scallop bergantian warna komoditas/putih, tiang bambu beruas + penyangga diagonal, muka meja anyaman gedek, kantong belanja tergantung di ujung meja. Berikutnya ANTRE-CEK-HELPER bangunan sisa: Perumahan → Pusat kota → Warung.

12. ~~Perumahan~~ SELESAI-UNIK (queue cek-helper #12, 2027-01-02): identifikasi klaster 6 rumah keluarga 2 lantai — sebelumnya 6 klon identik hanya beda warna palet + blok helper seragam batch 4/struktural (panel/plinth/bracket/ventilasi/lis/bevel/cornice/kolom/sirip); helper dihapus, fasad lahir dari rumah tropis Indonesia — dado batu alam tempel bawah jendela, skirting batu kaki dinding, roster beton belah ketupat di atas garasi, talang + pipa air hujan sudut fasad, lisplang kayu bawah tritisan balkon, tiang teras/balkon kayu berkapital, bubungan genteng roll bermahkota ujung; tiap rumah beridentitas penghuni sendiri via indeksRumah — plang nomor A1–A6 + kotak surat di gerbang, A1 toren air di menara baja, A2 parabola dak balkon, A3 antena TV + sangkar burung teras, A4 tanaman rambat pergola + pot gantung balkon, A5 bangku teras + rak sepatu + lampu gantung, A6 tiang bendera merah putih taman depan. Interior/pintu/kolisi tidak berubah. Berikutnya ANTRE-CEK-HELPER bangunan sisa: Pusat kota → Warung.

13. ~~Pusat kota~~ SELESAI-UNIK (queue cek-helper #13, 2027-01-02): identifikasi kompleks CBD — menara utama RYULAB CITY TOWER (lobi korporat, lift, penthouse CEO, helipad), 4 menara kantor pendukung yang sebelumnya klon identik hanya beda tinggi/warna/nama, plaza air mancur; blok helper seragam batch 4 + struktural (panel/plinth/bracket/lis/bevel/sirip 4 sisi/cornice/kolom/atap bertingkat) dihapus dari menara utama dan keempat menara; siluet dari fungsi — menara utama ber-dado granit hitam berlis emas di kaki lobi, batang tarik baja kanopi kaca, pita merah transisi lobi, dua sirip sudut merah setinggi badan menara berkapital emas, sabuk louver lantai mekanikal di bawah penthouse; tiap menara pendukung beridentitas namanya — GRAHA RYULAB atap piramida kaca + jam bundar fasad, WISMA NUSANTARA atap joglo bertingkat bermustaka + pita belah ketupat batik, MENARA BARAT louver peneduh hanya muka barat + taman atap, MENARA TIMUR mahkota berundak + cakram matahari emas muka timur; plaza berpola paving radial memancar dari air mancur + cincin granit kolam. Interior/lift/pintu/kolisi/helipad tidak berubah. Berikutnya ANTRE-CEK-HELPER bangunan sisa: Warung, lalu kendaraan → objek → karakter.

14. ~~Warung~~ SELESAI-UNIK (queue cek-helper #14, 2027-01-02): identifikasi warung kopi — bar saji terbuka, etalase gorengan, toples kerupuk, rentengan sachet, dapur kompor+ceret, showcase minuman, teras nongkrong, Ibu Warung; blok helper seragam (panel dado bar/bracket jendela/ventilasi/bevel badan/kolom dobel pilar+tiang teras/cornice) dihapus; siluet dari fungsi kedai — muka bar anyaman gedek bambu berselang, rantai penahan daun jendela jungkit, jalusi kayu buang asap dapur di fascia, cerobong seng bertudung menembus lereng atap belakang di atas kompor, papan menu kapur tergantung rantai di pilar kanan (MENU/KOPI 5K/MIE 10K), kendi tanah liat + gayung sudut teras. Atap genteng susun/kanopi teras/interior/pintu dapur/kolisi tidak berubah. Bangunan ANTRE-CEK-HELPER habis; berikutnya kendaraan satu per satu (Mobil Ambulan → Mobil Jenazah → Mobil Parkir → Mobil Polisi → Mobil SAR → Truk Sampah), lalu objek → karakter.

15. ~~Mobil Ambulan~~ SELESAI-UNIK (queue kendaraan #15, 2027-01-02): identifikasi kendaraan evakuasi pasien bertandu dengan kru medis, oksigen, infus, monitor/defibrilator; blok helper seragam kendaraan (ventilasi gril + panel inset bawah boks/pintu belakang) dihapus; siluet asimetris dari tugas evakuasi — speaker sirine/PA kembar menembus gril, spion tandu lebar berlengan pilar A, pintu geser kru hanya sisi +X ber-rel/roller/pijakan/Bintang Kehidupan biru, kompartemen oksigen berlabel O2 hanya sisi -X, lampu adegan tinggi kedua sisi boks pasien, rel lantai + palang pengunci tandu, tabung oksigen terikat, monitor/defib EKG menghadap tandu, rel plafon gantungan infus, chevron reflektif + pegangan vertikal + engsel terlihat di pintu belakang (ikut engsel), pijakan muat tandu berusuk, pod AC kabin pasien berkipas + drain kondensat, antena radio/GPS. Pintu kabin/belakang, slot tandu/kru, sirine, roda, dan metadata kendaraan dipertahankan. Berikutnya kendaraan: Mobil Jenazah → Mobil Parkir → Mobil Polisi → Mobil SAR → Truk Sampah.

16. ~~Mobil Jenazah~~ SELESAI-UNIK (queue kendaraan #16, 2027-01-02): identifikasi kendaraan layanan duka pengangkut keranda dengan pengurus jenazah — khidmat, privasi tirai, muat keranda dari belakang; blok helper seragam kendaraan (ventilasi gril + panel inset bawah bodi/pintu belakang) dihapus; siluet dari tugas duka — lengkung gril hijau-emas, tirai lipit vertikal rapat berikat rumbai emas di kaca kabin jenazah, asimetri sisi +X kompartemen PERLENGKAPAN DUKA (kafan/payung/bunga) vs sisi -X papan pengumuman LAYANAN DUKA 24 JAM, roller luncur keranda + penahan ujung + tali pengikat, kursi lipat pengurus di samping keranda, sekat supir berjendela geser, karangan bunga duka di pintu belakang kiri vs papan LAYANAN DUKA di pintu kanan (ikut engsel), kubah kecil hijau + bulan sabit emas di atap kabin jenazah, exhaust kabin belakang, pijakan belakang lebar anti-slip + pegangan vertikal untuk pengusung. Pintu belakang, slot keranda, rotator, roda, metadata kendaraan dipertahankan. Berikutnya kendaraan: Mobil Parkir → Mobil Polisi → Mobil SAR → Truk Sampah.

17. ~~Mobil Parkir~~ SELESAI-UNIK (queue kendaraan #17, 2027-01-02): identifikasi sedan pribadi keluarga yang parkir di halaman/barbershop, ikut lalu lintas dan iring-iringan — bukan kendaraan dinas; blok helper seragam kendaraan (panel inset pintu + ventilasi fender + panel quarter belakang) dihapus; siluet dari kebiasaan pemilik + manuver parkir — garis karakter pintu menyapu naik ke gagang belakang + pelindung tepi pintu anti bentur parkir sempit, sein strip di rumah spion, tutup tangki BBM hanya quarter kanan (asimetris), 4 mata sensor parkir ultrasonik + kamera mundur di atas pelat belakang, tutup kait derek satu sisi di intake depan, dashcam di balik spion tengah + kartu tol di sudut kaca depan, kursi anak ungu ber-harness di bangku belakang kiri + kotak tisu parcel shelf. Pintu berengsel, roda belok/putar, lampu/sorotan NPC, halo rem malam, metadata kendaraan dipertahankan. Berikutnya kendaraan: Mobil Polisi → Mobil SAR → Truk Sampah.

18. ~~Mobil Polisi~~ SELESAI-UNIK (queue kendaraan #18, 2027-01-02): identifikasi kendaraan patroli penangkapan — mengejar/menghentikan kendaraan, mengangkut tahanan di kabin belakang, komunikasi dispatch 110, peringatan arah di TKP; blok helper seragam kendaraan (lis pintu + ventilasi fender + panel quarter) dihapus; siluet dari tugas patroli — push bumper tubular berbantalan karet + speaker PA di gril, plat dinas B 110 POL, sekat jeruji tahanan asli berjendela geser + pegangan tangan (menggantikan pelat solid), bangku tahanan bersabuk kuning, konsol MDT/radio + mikrofon gantung di antara kursi depan, strip reflektif kuning + nomor 110 + jeruji jendela di pintu tahanan (ikut engsel), loker PERALATAN hanya quarter kiri, spotlight pilar A hanya sisi supir, antena cambuk VHF + sirip GPS asimetris, nomor unit 110 di atap untuk identifikasi udara, panah arah amber + chevron reflektif buritan, alley/takedown light di ujung lightbar, velg baja pursuit hitam berlubang ventilasi + mur roda. Pintu berengsel, slot supir/tahanan, sirine, roda belok/putar, metadata kendaraan dipertahankan. Berikutnya kendaraan: Mobil SAR → Truk Sampah.

19. ~~Mobil SAR~~ SELESAI-UNIK (queue kendaraan #19, 2027-01-02): identifikasi pikap double-cabin penyelamatan BASARNAS — kru + anjing pelacak + tandu korban di bak, winch/snorkel medan berat, pencarian malam, rescue air; blok helper seragam kendaraan (lis pintu + panel tailgate + ventilasi fender + rivet lis bak) dihapus; siluet dari tugas penyelamatan — pelindung bawah pintu bergerigi sepatu rescue (ikut engsel), rel luncur tandu ber-roller di lantai bak menuju tailgate, tangga lipat tailgate + nomor darurat 115, asimetri fender kanan papan alat ekstrikasi kapak/linggis vs snorkel kiri, cincin pengikat muatan di lis bak, nomor atap SAR 01 untuk identifikasi helikopter, tiang lampu pencari teleskopik belakang kabin, peti peralatan memanjang tengah bak sebagai pembatas tandu/anjing sehingga slot anjing pelacak bebas + alas K9 dan mangkuk, tas lempar tali air di dinding kiri bak, plat B 115 SAR. Pintu berengsel, slot supir/kru/anjing/tandu, strobo, winch, roda belok/putar, metadata kendaraan dipertahankan (tinggi diperbarui mengikuti tiang lampu). Berikutnya kendaraan: Truk Sampah, lalu objek → karakter.

20. ~~Truk Sampah~~ SELESAI-UNIK (queue kendaraan #20, 2027-01-02): identifikasi truk kompaktor rear-loader Dinas Kebersihan — kernet memuat tong dari belakang, pelat pemadat hidrolik memadatkan muatan, rute TPS→TPA, air lindi tidak boleh menetes di jalan; blok helper seragam kendaraan (panel inset pintu kabin + panel bawah bak + panel hopper) dihapus; siluet dari tugas muat-kompaksi — pengangkat tong bersisir berlengan hidrolik di ambang hopper, rel pemandu pelat pemadat, panel tuas kontrol + stop darurat hanya sisi kernet (+X), rak sapu lidi + sekop tumpahan hanya sisi -X, tangki lindi berkeran merah di bawah hopper, bundel selang hidrolik berklem memanjang sisi bak, papan RUTE 07 TPS→TPA sisi kernet vs peringatan AWAS MUNDUR sisi jalan, lampu kerja hopper + kamera mundur di pintu belakang, rantai pengaman + pijakan berusuk kernet, strip reflektif diagonal pintu kabin, tangki BBM hanya sisi supir vs kotak ALAT sisi kernet, nomor unit 07 besar di atap bak untuk timbangan TPA. Pintu belakang berengsel, rotator, roda belok/putar, metadata kendaraan dipertahankan. Kendaraan ANTRE-CEK-HELPER habis; berikutnya objek satu per satu (Showcase Pendingin → Tiang Lampu → Bangku Taman → JPO → Pembatas Jalan → Rambu Parkir → Tempat Sampah → Trotoar → Kardus Logistik), lalu karakter.

21. ~~Showcase Pendingin~~ SELESAI-UNIK (queue objek #21, 2027-01-02): identifikasi lemari pendingin minuman supermarket — tiga unit berdampingan sebelumnya klon identik berisi campuran semua kategori di bawah papan generik MINUMAN DINGIN; kini tiap unit berkategori sendiri dan papan nama sesuai isi rak — unit A JUS & SUSU DINGIN (jus buah, susu, yogurt), unit B TEH • AIR • ISOTONIK, unit C SODA & KOPI DINGIN, masing-masing beraksen warna, kode UNIT A/B/C, dan suhu target berbeda (4,0/3,5/2,5 °C); blok helper seragam (ventilasi kompresor + panel servis + lis kick plate) dihapus; siluet dari kerja pendingin — kipas kondensor berjeruji + sirip pelepas panas + panah aliran udara di kompartemen mesin bawah, pintu servis kompresor berkunci putar berlabel SERVIS, dua kipas evaporator berpelindung + sensor suhu di dinding belakang atas, gasket magnet keliling daun kaca, engsel cam penutup sendiri, strip pemanas anti-embun di pertemuan daun tengah, tirai malam tergulung di bawah lightbox, pembagi lajur + rel dan pelat pendorong pegas tiap rak, talang kondensat + selang pembuangan sisi kanan, kaki leveling berulir menggantikan plinth. Berikutnya objek: Tiang Lampu → Bangku Taman → JPO → Pembatas Jalan → Rambu Parkir → Tempat Sampah → Trotoar → Kardus Logistik, lalu karakter.


22. ~~Tiang Lampu~~ SELESAI-UNIK (queue objek #22, 2027-01-02): identifikasi PJU LED otonom jalan/parkir — fotosel membaca gelap dan menyalakan sendiri, modul LED membuang panas, sorot tidak boleh menyilaukan pengemudi, teknisi membuka pangkal tiang untuk MCB/driver; blok helper seragam (panel akses datar + flensa ber-baut + bracket gusset lengan) dihapus; siluet dari kerja PJU — umpak beton tirus berpelat dasar dengan baut angkur ber-ring/mur segi enam/ujung ulir, saluran kabel tanah PVC oranye menekuk masuk pangkal, pentanahan batang tembaga berklem kuningan + kabel hijau-kuning, kerah pangkal berlas keliling, pintu servis tiga bilah melengkung mengikuti keliling tiang berengsel + kunci segitiga teknisi, label nomor PJU 07 + peringatan 220 V menghadap jalan, pita reflektif kuning-hitam setinggi mata pengemudi, lengan leher angsa beruas busur (bukan balok lurus) ditahan batang tarik dari mast puncak ber-turnbuckle, rumah lampu die-cast berhidung meruncing dengan sirip heatsink memanjang di punggung, fotosel twist-lock berkubah di atas rumah, enam lensa modul LED berkubah di muka bawah, perisai cutoff anti-silau ujung luar + bibir tetes air. Berkas sorot/pendar/PointLight otonom, varian dua lengan, dan tinggi opsi dipertahankan. Berikutnya objek: Bangku Taman → JPO → Pembatas Jalan → Rambu Parkir → Tempat Sampah → Trotoar → Kardus Logistik, lalu karakter.

23. ~~Bangku Taman~~ SELESAI-UNIK (queue objek #23, 2027-01-02): identifikasi bangku publik duduk lama di taman/lapangan/plaza/bandara — punggung ditopang sandaran, sandaran tangan membantu lansia bangkit, hujan tidak boleh menggenang di dudukan, bangku tidak boleh digeser; blok helper seragam (bautHS + lisHS chamfer tepi depan) dan kaki pelat solid dihapus; siluet dari kerja bangku taman — rangka besi cor dua sisi berkaki miring + scroll cor pengaku di antara kaki, alas kaki memanjang berangkur baut tanam ke paving, sandaran tangan lengkung besi berbantalan kayu (tidak panas dijemur), empat bilah dudukan bercelah drainase miring turun ke belakang berserat kayu bergeser + baut tanam kepala rata, tepi depan membulat waterfall agar tidak menekan lipatan lutut, sandaran tiga bilah miring dengan bilah bawah menonjol penopang lumbar + bilah atas lebar bertepi membulat, palang baja anti-goyang bawah dudukan, pembagi tengah berbantalan kayu sebagai pegangan bangkit sekaligus mencegah tiduran memanjang, plakat kuningan FASILITAS PUBLIK bersekrup di bilah sandaran atas. Opsi lebar/warna kayu/warna besi pemanggil lama dipertahankan. Berikutnya objek: JPO → Pembatas Jalan → Rambu Parkir → Tempat Sampah → Trotoar → Kardus Logistik, lalu karakter.

24. ~~JPO (Jembatan Penyeberangan)~~ SELESAI-UNIK (queue objek #24, 2027-01-02): identifikasi penyeberangan pejalan kaki di atas jalan raya 2 jalur — naik tangga L sejajar trotoar, berbelok di bordes, menyeberang dek, turun sisi seberang; blok helper seragam (flensaHS kaki/kerah kolom + lisHS tepi dek) dan pagar dek pelat solid dihapus; siluet dari kerja menyeberang aman — rangka truss Warren diagonal di luar pagar menahan bentang dan terbaca dari jalan, pagar jeruji terbuka ber-kick plate/rel tengah/handrail kuning (penyeberang melihat kendaraan), ubin pemandu tunanetra beralur memanjang dek + blok peringatan di bordes, nosing kuning di bibir 22 anak tangga, jalur dorong sepeda kanal U di sisi tangga, pegangan ganda dewasa + anak berbaluster vertikal, papan TINGGI BEBAS 4,8 m di fascia gelagar menghadap pengemudi dua arah, reflektor amber kolom terdekat badan jalan, sepatu kolom berangkur + gusset dua arah + kerah toska, atap polikarbonat pelana landai berbubungan + talang tepi + pipa air hujan menempel kolom, sambungan ekspansi di pertemuan dek-bordes. Geometri tangga 22 anak/bordes/dek/pagar dan kolisi di peta.js tidak berubah — tetap bisa dinaiki dan diseberangi; lampu LED otonom dipertahankan. Berikutnya objek: Pembatas Jalan → Rambu Parkir → Tempat Sampah → Trotoar → Kardus Logistik, lalu karakter.


25. ~~Pembatas Jalan~~ SELESAI-UNIK (queue objek #25, 2027-01-02): identifikasi median pracetak pemisah 2 jalur — ban yang menyentuh kaki median diarahkan kembali ke lajur, kendaraan tidak menyeberang, pengemudi membaca median malam dari reflektor, air tidak menggenang di kaki median, segmen diangkat per potong, tanaman disiram tanpa petugas menyeberang; blok helper seragam (lis chamfer + baut seam) dihapus; siluet dari kerja median — profil Jersey muka miring dua sisi berpita kuning + batang tengah tegak, sambungan segmen pracetak bercelah gelap berpin baja melintang, ceruk cincin angkat crane di tiap segmen, mata kucing amber berumah gelap di muka miring menghadap lalu lintas dua arah, lubang drainase berjeruji di kaki median, hidung ujung menurun berstrip chevron merah-putih menghadap kendaraan datang, delineator fleksibel kuning berengsel pegas di alas karet berpita reflektif + tutup amber, bak tanaman berbibir beton berisi tanah/semak dua nada/bunga dengan selang irigasi tetes beremitter + kotak katup, pelat nomor segmen MEDIAN 07 dua sisi. Opsi panjang pemanggil lama dipertahankan. Berikutnya objek: Rambu Parkir → Tempat Sampah → Trotoar → Kardus Logistik, lalu karakter.

26. ~~Rambu Parkir~~ SELESAI-UNIK (queue objek #26, 2027-01-02): identifikasi penanda zona parkir di tepi petak — pengemudi membaca huruf P, jenis kendaraan zona, dan arah masuk sebelum masuk petak, terbaca malam dari lampu kendaraan, tidak membahayakan saat tersenggol; blok helper seragam (flensa baut + panel servis umpak) dihapus; siluet dari kerja rambu — piktogram kendaraan mengikuti teks zona pemanggil (rambu MOTOR bergambar motor, PARKIR/MOBIL bergambar mobil, tidak bertolak belakang), chevron panah masuk kuning menunjuk petak di kaki rambu, muka lembar reflektif berbintik prisma dua sisi, sambungan lepas-bentur berpin geser di pangkal tiang, pita reflektif biru-putih tiang setinggi mata pengemudi, pelat ZONA MOTOR/MOBIL di tiang setinggi petugas, papan aluminium berlipatan tepi keliling + dua rusuk pengaku punggung diikat klem pita baja melingkari tiang ber-baut pengencang, umpak beton bertudung miring berstrip hazard kuning-hitam empat muka. Opsi teks/sub pemanggil lama dipertahankan. Berikutnya objek: Tempat Sampah → Trotoar → Kardus Logistik, lalu karakter.

27. ~~Tempat Sampah~~ SELESAI-UNIK (queue objek #27, 2027-01-02): identifikasi tong pilah ganda publik — warga memilah sebelum membuang, hujan tidak boleh jadi lindi, hewan tidak boleh mengacak isi, petugas mengosongkan tanpa mengangkat beban penuh; blok helper seragam (panel depan ber-baut + rusuk samping + lis rim) dihapus; siluet dari kerja memilah/mengosongkan — nama/warna/piktogram/bentuk lubang menunjuk jenis yang sama (ORGANIK hijau berdaun + lubang lebar sisa makanan vs ANORGANIK kuning berbotol-kaleng + lubang bulat seukuran botol), papan petunjuk pilah di palang rangka, tudung hujan miring + flap ayun anti-hewan menutup sendiri, rangka gantung berporos miring + tuas pengunci merah sisi luar agar petugas menuang isi ke gerobak, kantong liner hitam melipat keluar bibir tong, badan tirus agar isi turun sendiri, ventilasi anti-bau sisi tong, lubang drainase + tatakan tetes berstrip reflektif, rantai pengaman anti-angkat, asbak puntung di tiang tengah agar puntung menyala tidak masuk tong organik, kaki rangka berpelat angkur. Berikutnya objek: Trotoar → Kardus Logistik, lalu karakter.

28. ~~Trotoar~~ SELESAI-UNIK (queue objek #28, 2027-01-02): identifikasi ruang aman pejalan kaki di tepi jalan — zona bebas tidak terhalang perabot, tunanetra mengikuti jalur pemandu, kursi roda turun lewat ramp, air hujan ke talang/inlet, kendaraan ditahan bollard, utilitas bawah tanah diakses tanpa membongkar jalur jalan; blok helper seragam (flensa baut kaki bollard + lis chamfer kanstin) dihapus; siluet dari kerja trotoar — zona perabot paving berpori bercelah resapan terpisah dari zona bebas, sambungan muai melintang + nat memanjang, kanstin pracetak bersegmen bercelah gelap berbibir miring + reflektor amber menghadap pengemudi, talang aspal kaki kanstin bergaris larangan parkir kuning putus, inlet drainase menembus kanstin berambang baja + jeruji talang, jalur pemandu beralur memanjang asli, blok peringatan berkubah terpotong di ujung utara + kepala ramp, ramp kursi roda landai bersayap flare + alur anti-slip + saluran drainase berjeruji di kaki ramp, bollard lepas-pasang bersoket tanam/kubah/pita reflektif putih-merah/mata angkat + gembok, tutup utilitas dua daun berengsel silinder + lubang angkat + pola anti-slip rata paving. Opsi panjang/lebar pemanggil lama dipertahankan. Berikutnya objek: Kardus Logistik, lalu karakter.

29. ~~Kardus Logistik~~ SELESAI-UNIK (queue objek #29, 2027-01-02): identifikasi karton distribusi teh kering dari ruang produksi ke gudang logistik — pekerja mengangkat dari konveyor, QC membaca label lot, lalu karton ditumpuk di rak palet; isi menyerap lembap sehingga harus tetap kering, arah atas benar, dan tumpukan dibatasi; blok helper seragam (rusuk sisi + pelindung sudut + panel seam depan ala peti) dihapus; siluet dari karton lipat asli — empat flap atas (minor di bawah, mayor bertemu di tengah, satu ujung sedikit terangkat), lakban pola H mengunci pertemuan dan tepi flap, sambungan pabrik berstaples di sisi belakang, lubang tangan die-cut berfluting corrugated di kedua sisi, cetakan muka TEH KERING 24 × 250 g + daun teh + panah sisi atas + payung SIMPAN KERING + MAX 5 TUMPUK, label sisi GUDANG LOGISTIK/LOT TEH-07/QC LULUS/barcode, strap PP hijau bersegel gesper untuk tumpukan palet, garis skor sudut, bekas gesekan alas, dan perforasi sobek pembuka. Opsi ukuran/warna pemanggil lama dipertahankan. Objek ANTRE-CEK-HELPER habis; berikutnya karakter satu per satu, lalu ANTRE-IDENTIFIKASI.
30. ~~Anak~~ SELESAI-UNIK (queue karakter #30, 2027-01-02): identifikasi anak perempuan bermain di taman (Anak Bermain 1/2 taman_bermain, Anak Ceria ai.js) — bukan murid berseragam, bukan pengunjung pantai, bukan tokoh dewasa diperkecil beda warna; siluet dari kegiatan bermain — panel kaos krem bergambar layangan kuning berekor pita menutup ritsleting jaket bawaan, celana pendek denim bersaku tempel, jepit pita kupu-kupu merah muda hanya sisi kiri kepala, botol minum bersedotan tekuk di kantong samping ransel ungu + gantungan kelinci plush bertelinga panjang di resleting kiri, gelang manik warna-warni pergelangan kiri, plester miring di lutut kanan bekas jatuh main, kaus kaki belang kuning-merah + strap velcro sepatu. Berikutnya karakter: Bodyguard, lalu pemancing danau satu per satu.
31. ~~Bodyguard~~ SELESAI-UNIK (queue karakter #31, 2027-01-02): identifikasi pengawal dekat Boss Raden di penthouse RYULAB CITY TOWER (Bodyguard 1/2 mengapit Boss, animasi kawal_bodyguard — kuda-kuda, tangan terkatup, kepala memindai, tangan kanan menyentuh earpiece) — bukan Boss jas navy dasi merah, bukan Security seragam dinas bertopi pet dan lencana; siluet dari perlengkapan pengawalan dekat asimetris — kabel spiral earpiece turun belakang rahang masuk kerah, tombol PTT bertitik merah terjepit lapel kiri berkabel pendek ke kerah, pin lapel emas berinti merah, jepit dasi perak melintang dasi hitam, kartu akses berfoto + strip merah tergantung klip pinggang kanan, radio HT berkisi speaker + LED TX + antena cambuk di pinggang belakang kiri, belahan vent tengah belakang jas + tutup saku flap pinggul, jam tangan tali hitam pergelangan kiri, kancing manset emas, garis setrika tajam depan celana. Berikutnya karakter: pemancing danau satu per satu (Bu Wati → Kakek Maman → Kang Ujang → Mas Arif → Mas Bagas → Mas Rizky → Mbak Nisa → Pak Bambang).

32. ~~Bu Wati (Pemancing)~~ SELESAI-UNIK (queue karakter #32, 2027-01-02): identifikasi ibu-ibu pemancing tepi danau duduk bersila di tikar bawah payung magenta memegang joran (spot sudut 138°, koja di sisinya) — bukan Mbak Nisa berkuncir toska, bukan pemancing pria bertopi/caping beda warna; siluet dari kebiasaan mancing lama — tusuk konde emas berkepala bunga + untaian kuncup melati menembus cepol, tali kacamata manik-manik melengkung ke dada agar kacamata tidak jatuh ke danau, panel blus batik kawung krem (empat elips sogan-magenta) berkerah kebaya V + kancing emas menutup ritsleting jaket bawaan, stagen sogan + kain jarik berstrip parang menutup pangkuan saat bersila, tas anyaman pandan berselang di pinggul kiri berisi bungkus daun pisang + termos kecil bertali selempang menyilang dada, wadah umpan cacing tanah liat bertutup anyaman berlubang udara tergantung di pinggang kanan, gelang + cincin emas, sandal jepit bertali Y. Berikutnya karakter pemancing danau: Kakek Maman → Kang Ujang → Mas Arif → Mas Bagas → Mas Rizky → Mbak Nisa → Pak Bambang → Pak Herman → Pak Jono.

33. ~~Kakek Maman (Pemancing)~~ SELESAI-UNIK (queue karakter #33, 2027-01-02): identifikasi kakek lansia botak berkumis-jenggot putih duduk bersila di tikar bawah payung slate memegang joran (spot sudut -160°, koja di sisinya) — bukan Pak Jono yang juga bercaping (dewasa jaket cokelat rambut pendek hitam), bukan pemancing muda bertopi pet; siluet dari kebiasaan pemancing tua — caping anyaman bertambal kain merah terjahit + tali dagu berpengencang kayu agar tidak terbang ditiup angin danau, rompi pancing slate tua bersaku tempel berisi dua pelampung cadangan merah-putih berantena + gulungan senar cadangan, jam saku emas berantai manik melengkung dari saku dada ke pinggang, sarung kotak-kotak cokelat bata bergaris tenun krem menutup pangkuan bersila bergulungan ikat pinggang, tongkat jalan bambu beruas bergagang lengkung + sepatu karet tersampir diagonal di punggung, kotak kayu umpan pelet berkait kuningan + sendok pelet tergantung di pinggang kanan, sandal kulit bertali silang + tali tumit. Berikutnya karakter pemancing danau: Kang Ujang → Mas Arif → Mas Bagas → Mas Rizky → Mbak Nisa → Pak Bambang → Pak Herman → Pak Jono.

34. ~~Kang Ujang (Pemancing)~~ SELESAI-UNIK (queue karakter #34, 2027-01-02): identifikasi pemancing dewasa spesialis lure/casting duduk bersila di tikar bawah payung hijau memegang joran (spot sudut 48°, koja di sisinya) — bukan Pak Bambang/Pak Herman yang juga bertopi dan berkumis, bukan Kakek Maman bercaping dan sarung, bukan pemancing umpan hidup; siluet dari berburu ikan predator umpan buatan — topi legiun berflap leher belakang/samping berlis kuning + patch ikan di mahkota, kacamata polarisasi tersangkut di atas brim, buff leher toska diturunkan berstrip kuning, panel diagonal jersey casting hijau tua berlis kuning + logo lure dada, tas selempang tackle pinggul kiri bertali menyilang dada berisi kotak lure bening tiga lure, tang split-ring berkarabiner di sisi tas, fish grip bertali pengaman di pinggang kanan, spool leader fluorocarbon di pergelangan kiri, sarung tangan casting hanya tangan kanan pemegang joran, celana kargo pendek bermanset + saku kargo berflap paha kanan + betis telanjang, sandal gunung bertali webbing silang bersol tebal bergerigi. Berikutnya karakter pemancing danau: Mas Arif → Mas Bagas → Mas Rizky → Mbak Nisa → Pak Bambang → Pak Herman → Pak Jono.

35. ~~Mas Arif (Pemancing)~~ SELESAI-UNIK (queue karakter #35, 2027-01-02): identifikasi pemancing dewasa spesialis feeder dan racikan umpan presisi duduk bersila di tikar bawah payung biru langit memegang joran (spot sudut -24°, koja di sisinya) — bukan Kang Ujang spesialis lure/casting, bukan Kakek Maman bercaping dan sarung, bukan Mas Bagas/Mas Rizky beda warna jaket; siluet dari menakar racikan — visor terbuka berlis kuning (mahkota rambut pendek terlihat), clip-on polarisasi terangkat di atas kacamata baca, panel dada kemeja lapangan biru muda berkerah tegak + saku catatan resep umpan berpulpen asimetris, celemek umpan anti-amis berbib/tali leher/tali pinggang/bercak racikan + saku sekat tiga botol essence berlabel, stopwatch interval gigitan bertali di dada, handuk kecil tersampir bahu kiri, sendok takar berkarabiner pinggang kanan berisi racikan, kartu rangkaian kail pinggul kiri berisi tiga rangkaian siap pakai berstopper, cetakan method feeder + keranjang feeder bercincin di bawah kartu, sarung tangan lateks hanya tangan kiri pengaduk umpan, celana training bergaris kuning sisi luar + manset, boots karet pendek biru danau berlis atas/lubang tarik/sol bergerigi. Berikutnya karakter pemancing danau: Mas Bagas → Mas Rizky → Mbak Nisa → Pak Bambang → Pak Herman → Pak Jono.

36. ~~Mas Bagas (Pemancing)~~ SELESAI-UNIK (queue karakter #36, 2027-01-02): identifikasi pemancing dewasa spesialis tegeg lumut ikan nila duduk bersila di tikar bawah payung indigo memegang joran (spot sudut 78°, koja di sisinya) — bukan Kang Ujang spesialis lure/casting, bukan Mas Arif feeder/racikan, bukan Mas Rizky beda warna jaket; siluet dari mancing tanpa reel — topi bucket indigo tua berbrim menurun + pelampung bulu merak cadangan terselip miring di lis topi, panel kaos gelombang aksen + siluet ikan nila hijau di dada, wadah lumut hidup bertutup miring berlubang napas berisi gumpalan lumut basah di pinggang kanan, gunting lumut bergagang cincin oranye berkarabiner, gulungan senar angka delapan berpelampung cadangan di pinggul kiri, rangkaian kail cabang tiga mata kail berumpan lumut berpemberat timah, botol minum selempang di punggung, celana digulung asimetris (kanan dua lipatan, kiri satu), sepatu slip-on kanvas toska basah berbercak lumut di ujung kanan. Berikutnya karakter pemancing danau: Mas Rizky → Mbak Nisa → Pak Bambang → Pak Herman → Pak Jono.

37. ~~Mas Rizky (Pemancing)~~ SELESAI-UNIK (queue karakter #37, 2027-01-02): identifikasi pemancing dewasa spesialis dasaran lele/patin malam duduk bersila di tikar bawah payung oranye memegang joran (spot sudut 168°, koja di sisinya) — bukan Kang Ujang lure/casting, bukan Mas Arif feeder/racikan, bukan Mas Bagas tegeg lumut; siluet dari menunggu umpan tenggelam di dasar — headlamp berstrap di dahi berlensa LED + kotak baterai belakang, panel kaos siluet lele abu gelap berkumis panjang, bite alarm elektronik ber-LED gigitan/siaga + lubang speaker + roller senar di pinggang kanan, lonceng joran berpenjepit + glow stick hijau cadangan, rangkaian dasaran berkartu berpemberat timah segitiga + kili-kili + cabang dua kail besar berpelet tenggelam di pinggul kiri, serok lipat rangka segitiga berjala hijau bergagang teleskopik diagonal di punggung, tas pinggang depan berflap oranye + mug enamel tergantung, lis reflektif oranye-putih betis celana malam, kets hitam lis oranye bertali silang. Berikutnya karakter pemancing danau: Mbak Nisa → Pak Bambang → Pak Herman → Pak Jono.

38. ~~Mbak Nisa (Pemancing)~~ SELESAI-UNIK (queue karakter #38, 2027-01-02): identifikasi pemancing dewasa muda berkuncir spesialis pelampung waggler ikan mas/tawes siang duduk bersila di tikar bawah payung toska memegang joran (spot sudut -132°, koja di sisinya) — bukan Bu Wati bercepol batik, bukan Kang Ujang lure/casting, bukan Mas Bagas tegeg lumut; siluet dari membaca ujung pelampung dan catch-photo-release — scrunchie kuning pangkal kuncir + jepit bintang, panel kaos pelampung waggler tegak berantena kuning di atas riak air, tabung bening tiga waggler cadangan beda warna di pinggang kanan, wadah umpan jagung manis bersendok di pinggang kiri, timbangan digital gantung berlayar LCD + kait, matras ikan tergulung diagonal di punggung berstrap kuning, tripod mini HP dokumentasi tangkapan, handuk microfiber bahu kanan, legging capri berlis toska + sepatu air berlubang drainase berstrap kuning. Berikutnya karakter pemancing danau: Pak Bambang → Pak Herman → Pak Jono.

39. ~~Pak Bambang (Pemancing)~~ SELESAI-UNIK (queue karakter #39, 2027-01-02): identifikasi pemancing dewasa berkumis spesialis baung/gabus umpan udang hidup duduk bersila di tikar bawah payung teal memegang joran (spot sudut 108°, koja di sisinya) — bukan Kang Ujang lure/casting, bukan Mas Rizky dasaran lele malam, bukan Mbak Nisa pelampung waggler; siluet dari menjaga udang tetap hidup dan menahan gigitan ikan bergigi — topi ember cokelat berpita + tali dagu berpengencang kayu + pin udang, kemeja lapangan teal kerah terbuka berkancing kayu + saku dada berisi kikir kail, lengan kanan digulung sampai siku dan lengan kiri panjang bermanset, ember aerator pinggul kiri berisi air + tiga udang hidup bersungut + selang udara bergelembung, kartu leader kawat anti-gigi pinggul kanan bergulungan kawat + kili-kili + kail lingkaran besar berumpan udang, sabuk perkakas kulit + sarung pisau umpan, pelindung ibu jari + perban telunjuk tangan kiri penahan bibir ikan, celana bertambal lutut kanan + saku paha berisi spool cadangan, sepatu wading bersol felt. Berikutnya karakter pemancing danau: Pak Herman → Pak Jono.

40. ~~Pak Herman (Pemancing)~~ SELESAI-UNIK (queue karakter #40, 2027-01-02): identifikasi pemancing dewasa berkumis spesialis fly fishing ikan nila/gurame permukaan duduk bersila di tikar bawah payung hijau memegang joran (spot sudut -48°, koja di sisinya) — bukan Kang Ujang lure/casting, bukan Pak Bambang umpan udang hidup, bukan Mas Bagas tegeg lumut; siluet dari melempar umpan bulu ringan memakai berat fly line — patch busa sisi topi berisi tiga fly cadangan tertancap + mata ayam ventilasi pita topi, panel dada zaitun tua bergambar loop fly line kuning berujung fly, dompet leader kulit dada kiri, lanyard perkakas dada kanan berisi forceps pelepas kail kecil + nipper pemotong tippet + botol floatant, kotak fly pinggul kiri bertutup bening berisi dua deret fly warna-warni, keranjang line stripping basket pinggul kanan berlubang drainase + tiang pemisah + gulungan line kuning, serok kayu oval berjala di punggung diagonal berklip magnet, gulungan fly line cadangan depan pinggang, sarung jari telunjuk tangan kiri penarik line, kaus kaki wol bergaris + sepatu trail bersol bergerigi ber-toe cap. Berikutnya karakter pemancing danau: Pak Jono.

41. ~~Pak Jono (Pemancing)~~ SELESAI-UNIK (queue karakter #41, 2027-01-02): identifikasi pemancing dewasa berkumis bercaping spesialis microfishing ikan betok/sepat umpan kroto duduk bersila di tikar bawah payung amber memegang joran (spot sudut 18°, koja di sisinya) — bukan Kakek Maman yang juga bercaping (lansia bersarung dan tongkat), bukan Mas Bagas tegeg lumut nila, bukan Mbak Nisa pelampung waggler; siluet dari berburu ikan kecil berkail mikro — anyaman caping bilah radial berikat keliling + klip pelampung mikro cadangan di tepi depan, panel dada cokelat tua bergambar betok pipih bersirip punggung berduri dan garis gelap melintang, loupe pembesar bertali di dada untuk memasang kail mikro dan kroto, wadah kroto bambu bertutup anyaman terbuka berisi daun + gumpalan kroto + pinset terjepit di sisi, tank observasi bening pinggul kiri berisi air/betok/tanaman air berpenanda ukur sentimeter untuk foto-ukur-lepas, kartu kail mikro tiga rangkaian senar tipis berpemberat butir, meteran mini depan pinggang, tabung bambu joran tanago pendek diagonal di punggung bertali selempang, gelang karet senar pergelangan kiri berisi pelampung mikro + pemberat cadangan, sepatu karet kebun berstrap pergelangan dan sol beralur. Pemancing danau selesai; berikutnya karakter Dokter.

42. ~~Dokter~~ SELESAI-UNIK (queue karakter #42, 2027-01-02): identifikasi dokter IGD Rumah Sakit yang memeriksa pasien di ranjang kamar periksa (animasi dokter_stetoskop) dan menerima serah terima korban — bukan Perawat berkerudung teal palang merah pemasang infus, bukan Tim Medis berhelm garis pantul penggotong tandu, bukan jas putih + stetoskop generik aksesori bersama; siluet dari perlengkapan pemeriksaan — jas putih terbuka berlapel di atas scrub teal V-neck, bordir nama + palang merah dada kiri, saku dada kanan berisi penlight + dua pulpen, stetoskop lengkap melingkar leher (pipa teal U, pipa logam ke earpiece, sambungan Y, diafragma bermembran + bel kecil, label nama pemilik), masker bedah berlipit diturunkan ke bawah dagu bertali telinga, tangkai kacamata sampai telinga + jepit rambut, kartu identitas ber-reel pinggang kiri, saku jas kiri berisi palu refleks berkepala segitiga + spatel lidah dan saku kanan pulse oximeter berkabel, botol sanitizer berklip pinggang kanan, folder rekam medis terselip punggung jas + sabuk setengah belakang, jam analog berjarum detik merah pergelangan kiri untuk menghitung nadi, tali serut celana scrub + saku kargo betis berisi gulungan plester, clog medis berstrap + lubang ventilasi + tali tumit. Berikutnya karakter: Guru.

43. ~~Guru~~ SELESAI-UNIK (queue karakter #43, 2027-01-02): identifikasi guru pengajar Sekolah yang berdiri di depan Kelas A (animasi mengajar multi-fase menjelaskan/menulis papan/mengecek buku, memegang buku pelajaran + spidol di tangan kiri) dan menyiapkan materi di Ruang Guru — bukan Kepala Sekolah berjas gelap + clipboard kerja kantor, bukan murid berseragam beransel, bukan jaket biru + kacamata generik; siluet dari perlengkapan mengajar — blus batik mega mendung berkerah Shanghai berkancing batok, pin Tut Wuri Handayani emas + papan nama dada kiri, kartu identitas guru ber-lanyard + peluit piket merah, saku pinggang kanan berisi dua spidol cadangan + penghapus papan, tas selempang kulit cokelat berisi buku absensi + lembar tugas siswa menyembul, tongkat penunjuk diagonal di punggung, jepit rambut perak + tangkai kacamata sampai telinga, jam bel pelajaran pergelangan kanan + gelang emas kiri, rok span gelap berhem krem berbelahan belakang, pantofel hitam berhak rendah berstrap gesper. Berikutnya karakter: Haji.

44. ~~Haji~~ SELESAI-UNIK (queue karakter #44, 2027-01-02): identifikasi tokoh masyarakat sepulang menunaikan haji yang menghadiri shalat berjamaah di shaf depan Masjid sebagai makmum (di samping Jamaah, di belakang Imam Ustadz) dan membina warga termasuk hadir pada pemakaman — bukan Ustadz imam berpeci hitam + sorban hijau, bukan Jamaah generik berjaket hijau, bukan peci putih + sorban + sarung aksesori bersama beda warna; siluet dari penanda sepulang haji dan kebiasaan ibadah — peci rajut putih berlis bordir emas berbintik hijau, jenggot + kumis uban, kacamata baca bertangkai sampai telinga, gamis krem berkerah tegak berkancing batok dengan bordir geometris belah ketupat hijau-emas mengapit plaket dan bordir Ka'bah hitam berpita + pintu emas di dada kanan, saku dada kanan berisi buku doa hijau berlis emas menyembul, sorban putih buatan sendiri tersampir di bahu kiri berlipatan diagonal + lis emas + rumbai benang di dada (aksesori sorban generik dicabut), tasbih kayu hijau-cokelat melingkar di pergelangan kanan berimam emas + rumbai untuk dzikir seusai shalat, cincin akik hijau jari manis kanan, manset gamis berlis emas, saku tempel bawah kanan berisi botol air zamzam bertutup emas dan saku kiri kantong kurma menyembul + amplop infak untuk dibagikan ke warga, sarung tenun biru tua bermotif kotak garis tegak mengikuti lengkung + garis melintang, lipatan depan berlis emas, ikat pinggang gulung hijau bersimpul. Berikutnya karakter: Hansip.
45. ~~Hansip~~ SELESAI-UNIK (queue karakter #45, 2027-01-02): identifikasi petugas keamanan lingkungan/Linmas yang siaga di Pos Ronda (duduk santai sambil ngopi), membantu Polisi mengejar dan memborgol Penjahat lalu menyerahkannya ke Polisi, mengembalikan kendaraan curian ke parkir asalnya, dan pulang dijemput rekannya dengan Motor Patroli Hansip — bukan Polisi seragam cokelat berlencana yang berwenang memasukkan tahanan ke sel, bukan Security gedung seragam dongker berearpiece dan lencana emas, bukan topi dinas + sabuk + pentungan generik aksesori bersama; siluet dari ronda malam kampung — seragam hijau Linmas berpanel kemeja dinas, kerah tegak, plaket berkancing emas, saku dada asimetris berisi buku mutasi + pulpen dan kartu jadwal ronda, lencana perisai Linmas + papan nama, pita pantul perak-kuning pinggang, papan bahu berstrip pangkat, sarung kotak biru tersampir di bahu kanan untuk dingin jaga malam, HT dada kiri berantena cambuk untuk lapor Polisi/RT, peluit ronda bertali merah di dada, patch lengan kiri merah-putih berperisai + ban lengan kuning ronda kanan, jam ronda pergelangan kiri, topi dinas berpita pantul + emblem perisai Linmas, sabuk kulit buatan sendiri membawa borgol baja berantai di pouch depan kiri, kunci gerbang pos bering di depan kanan, tongkat kentongan bambu berongga bercelah bunyi + cincin rotan + tali pergelangan di pinggul kiri, senter besar berkepala reflektor + lensa kuning + saklar merah di holster pinggul kanan, celana kargo bersaku paha + tambalan lutut, sepatu bot berbatang tinggi berpita pantul. Berikutnya karakter: Banaspati.

46. ~~Banaspati~~ SELESAI-UNIK (queue karakter #46, 2027-01-02): identifikasi roh bola api penghuni Hutan Lebat Gunung Curug yang melayang berpatroli malam di hutan keramat dengan kobaran, bara mengorbit, dan cahaya hangat — bukan Lampor keranda mayat melayang berlentera sudut, bukan Kuyang kepala berambut panjang berorgan menjuntai, bukan bola api generik aksesori bersama; siluet dari wajah tengkorak bara di dalam kobaran — alis arang miring marah, pupil merah di mata bara, rongga hidung segitiga gelap, seringai gelap bertaring atas-bawah, lidah api menjulur beruas, retakan pipi berpijar zigzag, tanduk api melengkung asimetris berujung kuning, cakar api tiga jari di kedua sisi, kerak arang berjahitan pijar di permukaan bola, ekor asap spiral berbara menjuntai ke belakang bawah. Berikutnya karakter: Genderewo.

## Bangunan

| # | Identifikasi | File | Status |
|---|---|---|---|
| 1 | Bandara | `bangunan/bandara.js` | SELESAI-UNIK |
| 2 | Bangunan | `bangunan/bangunan.js` | INFRASTRUKTUR (bukan item visual) |
| 3 | Barbershop | `bangunan/barbershop.js` | SELESAI-UNIK |
| 4 | Bengkel mobil | `bangunan/bengkel_mobil.js` | SELESAI-UNIK |
| 5 | Bengkel motor | `bangunan/bengkel_motor.js` | SELESAI-UNIK |
| 6 | Pemancingan Danau | `bangunan/danau_pemancingan.js` | ANTRE-IDENTIFIKASI |
| 7 | Hutan Keramat | `bangunan/hutan_keramat.js` | ANTRE-IDENTIFIKASI |
| 8 | Insinerator Sampah | `bangunan/insinerator_sampah.js` | SELESAI-UNIK |
| 9 | Kantor polisi | `bangunan/kantor_polisi.js` | SELESAI-UNIK |
| 10 | Kantor tukang bangunan | `bangunan/kantor_tukang_bangunan.js` | SELESAI-UNIK |
| 11 | Kebun jagung | `bangunan/kebun_jagung.js` | ANTRE-IDENTIFIKASI |
| 12 | Lapangan | `bangunan/lapangan.js` | ANTRE-IDENTIFIKASI |
| 13 | Masjid | `bangunan/masjid.js` | SELESAI-UNIK |
| 14 | Model Prosedural | `bangunan/model_prosedural.js` | INFRASTRUKTUR (bukan item visual) |
| 15 | Pabrik | `bangunan/pabrik.js` | SELESAI-UNIK |
| 16 | Pabrik Daur Ulang | `bangunan/pabrik_daur_ulang.js` | SELESAI-UNIK |
| 17 | Pantai | `bangunan/pantai.js` | ANTRE-IDENTIFIKASI |
| 18 | Pasar | `bangunan/pasar.js` | SELESAI-UNIK |
| 19 | Pemadam kebakaran | `bangunan/pemadam_kebakaran.js` | SELESAI-UNIK |
| 20 | Pemakaman | `bangunan/pemakaman.js` | ANTRE-IDENTIFIKASI |
| 21 | Perumahan | `bangunan/perumahan.js` | SELESAI-UNIK |
| 22 | Peternakan | `bangunan/peternakan.js` | ANTRE-IDENTIFIKASI |
| 23 | Pom bensin | `bangunan/pom_bensin.js` | SELESAI-UNIK |
| 24 | Pos ronda | `bangunan/pos_ronda.js` | SELESAI-UNIK |
| 25 | Posko Tim SAR | `bangunan/pos_sar.js` | SELESAI-UNIK |
| 26 | Pusat kota | `bangunan/pusat_kota.js` | SELESAI-UNIK |
| 27 | Rumah sakit | `bangunan/rumah_sakit.js` | SELESAI-UNIK |
| 28 | Sawah & kebun sayur | `bangunan/sawah_kebun_sayur.js` | ANTRE-IDENTIFIKASI |
| 29 | Sekolah | `bangunan/sekolah.js` | SELESAI-UNIK |
| 30 | Supermarket | `bangunan/supermarket.js` | SELESAI-UNIK |
| 31 | Taman bermain | `bangunan/taman_bermain.js` | ANTRE-IDENTIFIKASI |
| 32 | Tambal ban | `bangunan/tambal_ban.js` | SELESAI-UNIK |
| 33 | TPA Sampah | `bangunan/tpa_sampah.js` | ANTRE-IDENTIFIKASI |
| 34 | Warung | `bangunan/warung.js` | SELESAI-UNIK |

## Kendaraan

| # | Identifikasi | File | Status |
|---|---|---|---|
| 302 | hidung | `properti/kendaraan/helikopter.js` | ANTRE-IDENTIFIKASI |
| 303 | Helikopter SAR | `properti/kendaraan/helikopter_sar.js` | ANTRE-IDENTIFIKASI |
| 304 | Mobil Ambulan | `properti/kendaraan/mobil_ambulan.js` | SELESAI-UNIK |
| 305 | Mobil Jenazah | `properti/kendaraan/mobil_jenazah.js` | SELESAI-UNIK |
| 306 | Mobil Molen | `properti/kendaraan/mobil_molen.js` | ANTRE-IDENTIFIKASI |
| 307 | Mobil Parkir | `properti/kendaraan/mobil_parkir.js` | SELESAI-UNIK |
| 308 | Mobil Pemadam | `properti/kendaraan/mobil_pemadam.js` | ANTRE-IDENTIFIKASI |
| 309 | Mobil Polisi | `properti/kendaraan/mobil_polisi.js` | SELESAI-UNIK |
| 310 | Mobil Polisi Lalu Lintas (Derek/Angkut Laka) | `properti/kendaraan/mobil_polisi_lalulintas.js` | ANTRE-IDENTIFIKASI |
| 311 | Mobil SAR | `properti/kendaraan/mobil_sar.js` | SELESAI-UNIK |
| 312 | merah | `properti/kendaraan/motor_cub.js` | ANTRE-IDENTIFIKASI |
| 313 | Motor Patroli Hansip | `properti/kendaraan/motor_hansip.js` | ANTRE-IDENTIFIKASI |
| 314 | Motor Parkir | `properti/kendaraan/motor_parkir.js` | ANTRE-IDENTIFIKASI |
| 315 | Perahu SAR | `properti/kendaraan/perahu_sar.js` | ANTRE-IDENTIFIKASI |
| 316 | Pesawat Terbang | `properti/kendaraan/pesawat_terbang.js` | ANTRE-IDENTIFIKASI |
| 317 | Roket | `properti/kendaraan/roket.js` | ANTRE-IDENTIFIKASI |
| 318 | Skuter Matic | `properti/kendaraan/skuter_matic.js` | ANTRE-IDENTIFIKASI |
| 319 | Truk Sampah | `properti/kendaraan/truk_sampah.js` | SELESAI-UNIK |

## Objek

| # | Identifikasi | File | Status |
|---|---|---|---|
| 178 | Bedengan Sayur | `properti/alam/bedengan_sayur.js` | ANTRE-IDENTIFIKASI |
| 179 | Bunga Liar | `properti/alam/bunga_liar.js` | ANTRE-IDENTIFIKASI |
| 180 | Daun Eceng Gondok | `properti/alam/daun_eceng_gondok.js` | ANTRE-IDENTIFIKASI |
| 181 | Daun Teratai | `properti/alam/daun_teratai.js` | ANTRE-IDENTIFIKASI |
| 182 | Gelembung Air | `properti/alam/gelembung_air.js` | ANTRE-IDENTIFIKASI |
| 183 | Kambing Ternak | `properti/alam/kambing_ternak.js` | ANTRE-IDENTIFIKASI |
| 184 | Padi Sawah | `properti/alam/padi_sawah.js` | ANTRE-IDENTIFIKASI |
| 185 | Pohon Jalan | `properti/alam/pohon_jalan.js` | ANTRE-IDENTIFIKASI |
| 186 | Pohon Kamboja | `properti/alam/pohon_kamboja.js` | ANTRE-IDENTIFIKASI |
| 187 | Pohon Kelapa | `properti/alam/pohon_kelapa.js` | ANTRE-IDENTIFIKASI |
| 188 | Rumput Pinggir Danau | `properti/alam/rumput_pinggir_danau.js` | ANTRE-IDENTIFIKASI |
| 189 | Sapi Ternak | `properti/alam/sapi_ternak.js` | ANTRE-IDENTIFIKASI |
| 190 | Tanaman Jagung | `properti/alam/tanaman_jagung.js` | ANTRE-IDENTIFIKASI |
| 191 | Tanaman Jalan | `properti/alam/tanaman_jalan.js` | ANTRE-IDENTIFIKASI |
| 192 | Tumpukan Sampah | `properti/alam/tumpukan_sampah.js` | ANTRE-IDENTIFIKASI |
| 193 | Anggur | `properti/buah/anggur.js` | ANTRE-IDENTIFIKASI |
| 194 | Apel | `properti/buah/apel.js` | ANTRE-IDENTIFIKASI |
| 195 | Buah | `properti/buah/buah.js` | ANTRE-IDENTIFIKASI |
| 196 | Jeruk | `properti/buah/jeruk.js` | ANTRE-IDENTIFIKASI |
| 197 | Melon | `properti/buah/melon.js` | ANTRE-IDENTIFIKASI |
| 198 | Pisang | `properti/buah/pisang.js` | ANTRE-IDENTIFIKASI |
| 199 | Semangka | `properti/buah/semangka.js` | ANTRE-IDENTIFIKASI |
| 200 | Alat Cukur | `properti/elektronik/alat_cukur.js` | ANTRE-IDENTIFIKASI |
| 201 | Barber Pole | `properti/elektronik/barber_pole.js` | ANTRE-IDENTIFIKASI |
| 202 | Colokan Listrik | `properti/elektronik/colokan_listrik.js` | ANTRE-IDENTIFIKASI |
| 203 | Komputer | `properti/elektronik/komputer.js` | ANTRE-IDENTIFIKASI |
| 204 | Lampu Lalu Lintas | `properti/elektronik/lampu_lalu_lintas.js` | ANTRE-IDENTIFIKASI |
| 205 | Lampu Ruangan | `properti/elektronik/lampu_ruangan.js` | ANTRE-IDENTIFIKASI |
| 206 | Monitor Medis | `properti/elektronik/monitor_medis.js` | ANTRE-IDENTIFIKASI |
| 207 | Palang Parkir | `properti/elektronik/palang_parkir.js` | ANTRE-IDENTIFIKASI |
| 208 | Showcase Pendingin | `properti/elektronik/showcase_pendingin.js` | SELESAI-UNIK |
| 209 | Smartphone | `properti/elektronik/smartphone.js` | ANTRE-IDENTIFIKASI |
| 210 | Tiang Lampu | `properti/elektronik/tiang_lampu.js` | SELESAI-UNIK |
| 211 | Air Mancur Plaza | `properti/fasilitas/air_mancur_plaza.js` | ANTRE-IDENTIFIKASI |
| 212 | Alat Periksa | `properti/fasilitas/alat_periksa.js` | ANTRE-IDENTIFIKASI |
| 213 | Api | `properti/fasilitas/api.js` | ANTRE-IDENTIFIKASI |
| 214 | Api Unggun | `properti/fasilitas/api_unggun.js` | ANTRE-IDENTIFIKASI |
| 215 | Ayunan Taman | `properti/fasilitas/ayunan_taman.js` | ANTRE-IDENTIFIKASI |
| 216 | Bangku Taman | `properti/fasilitas/bangku_taman.js` | SELESAI-UNIK |
| 217 | Bank Rambut | `properti/fasilitas/bank_rambut.js` | ANTRE-IDENTIFIKASI |
| 218 | Batang Duduk | `properti/fasilitas/batang_duduk.js` | ANTRE-IDENTIFIKASI |
| 219 | Batu Nisan | `properti/fasilitas/batu_nisan.js` | ANTRE-IDENTIFIKASI |
| 220 | Batu Unggun | `properti/fasilitas/batu_unggun.js` | ANTRE-IDENTIFIKASI |
| 221 | Bedug Masjid | `properti/fasilitas/bedug_masjid.js` | ANTRE-IDENTIFIKASI |
| 222 | Bendera Kuning | `properti/fasilitas/bendera_kuning.js` | ANTRE-IDENTIFIKASI |
| 223 | Blankar | `properti/fasilitas/blankar.js` | ANTRE-IDENTIFIKASI |
| 224 | Borgol | `properti/fasilitas/borgol.js` | ANTRE-IDENTIFIKASI |
| 225 | Gawang Bola | `properti/fasilitas/gawang_bola.js` | ANTRE-IDENTIFIKASI |
| 226 | Gazebo Taman | `properti/fasilitas/gazebo_taman.js` | ANTRE-IDENTIFIKASI |
| 227 | Gubuk Panen | `properti/fasilitas/gubuk_panen.js` | ANTRE-IDENTIFIKASI |
| 228 | Halaman Parkir | `properti/fasilitas/halaman_parkir.js` | ANTRE-IDENTIFIKASI |
| 229 | Hiasan Dinding | `properti/fasilitas/hiasan_dinding.js` | ANTRE-IDENTIFIKASI |
| 230 | Hidran Air | `properti/fasilitas/hidran_air.js` | ANTRE-IDENTIFIKASI |
| 231 | Jembatan Penyeberangan | `properti/fasilitas/jembatan_penyeberangan.js` | SELESAI-UNIK |
| 232 | Jenazah Kafan | `properti/fasilitas/jenazah_kafan.js` | ANTRE-IDENTIFIKASI |
| 233 | Joran Pancing | `properti/fasilitas/joran_pancing.js` | ANTRE-IDENTIFIKASI |
| 234 | Jungkat Jungkit | `properti/fasilitas/jungkat_jungkit.js` | ANTRE-IDENTIFIKASI |
| 235 | Kain Keranda Hijau | `properti/fasilitas/kain_keranda_hijau.js` | ANTRE-IDENTIFIKASI |
| 236 | Kandang Ternak | `properti/fasilitas/kandang_ternak.js` | ANTRE-IDENTIFIKASI |
| 237 | Karangan Bunga Duka | `properti/fasilitas/karangan_bunga_duka.js` | ANTRE-IDENTIFIKASI |
| 238 | Keranda Jenazah | `properti/fasilitas/keranda_jenazah.js` | ANTRE-IDENTIFIKASI |
| 239 | Kerucut Parkir | `properti/fasilitas/kerucut_parkir.js` | ANTRE-IDENTIFIKASI |
| 240 | Koja | `properti/fasilitas/koja.js` | ANTRE-IDENTIFIKASI |
| 241 | Komidi Putar | `properti/fasilitas/komidi_putar.js` | ANTRE-IDENTIFIKASI |
| 242 | Kompresor Angin | `properti/fasilitas/kompresor_angin.js` | ANTRE-IDENTIFIKASI |
| 243 | Kursi Pelayat | `properti/fasilitas/kursi_pelayat.js` | ANTRE-IDENTIFIKASI |
| 244 | Lampu Stadion | `properti/fasilitas/lampu_stadion.js` | ANTRE-IDENTIFIKASI |
| 245 | Lemari Medis | `properti/fasilitas/lemari_medis.js` | ANTRE-IDENTIFIKASI |
| 246 | Lemari Pendingin Jenazah | `properti/fasilitas/lemari_pendingin_jenazah.js` | ANTRE-IDENTIFIKASI |
| 247 | Loker Petugas | `properti/fasilitas/loker_petugas.js` | ANTRE-IDENTIFIKASI |
| 248 | Lubang Kuburan | `properti/fasilitas/lubang_kuburan.js` | ANTRE-IDENTIFIKASI |
| 249 | Meja Checkin | `properti/fasilitas/meja_checkin.js` | ANTRE-IDENTIFIKASI |
| 250 | Meja Jenazah | `properti/fasilitas/meja_jenazah.js` | ANTRE-IDENTIFIKASI |
| 251 | Meja Komando | `properti/fasilitas/meja_komando.js` | ANTRE-IDENTIFIKASI |
| 252 | Meja Mandikan Jenazah | `properti/fasilitas/meja_mandikan_jenazah.js` | ANTRE-IDENTIFIKASI |
| 253 | Menara Pantau Sar | `properti/fasilitas/menara_pantau_sar.js` | ANTRE-IDENTIFIKASI |
| 254 | Menara Penjaga Pantai | `properti/fasilitas/menara_penjaga_pantai.js` | ANTRE-IDENTIFIKASI |
| 255 | Mesin Konveyor | `properti/fasilitas/mesin_konveyor.js` | ANTRE-IDENTIFIKASI |
| 256 | Mimbar Masjid | `properti/fasilitas/mimbar_masjid.js` | ANTRE-IDENTIFIKASI |
| 257 | Nisan Ukiran | `properti/fasilitas/nisan_ukiran.js` | ANTRE-IDENTIFIKASI |
| 258 | Papan Antrian Servis | `properti/fasilitas/papan_antrian_servis.js` | ANTRE-IDENTIFIKASI |
| 259 | Papan Liang Lahat | `properti/fasilitas/papan_liang_lahat.js` | ANTRE-IDENTIFIKASI |
| 260 | Papan Selancar | `properti/fasilitas/papan_selancar.js` | ANTRE-IDENTIFIKASI |
| 261 | Papan Skor | `properti/fasilitas/papan_skor.js` | ANTRE-IDENTIFIKASI |
| 262 | Parkiran Barbershop | `properti/fasilitas/parkiran_barbershop.js` | ANTRE-IDENTIFIKASI |
| 263 | Payung Pantai | `properti/fasilitas/payung_pantai.js` | ANTRE-IDENTIFIKASI |
| 264 | Pembatas Jalan | `properti/fasilitas/pembatas_jalan.js` | SELESAI-UNIK |
| 265 | Perancah Bangunan | `properti/fasilitas/perancah_bangunan.js` | ANTRE-IDENTIFIKASI |
| 266 | Perosotan Taman | `properti/fasilitas/perosotan_taman.js` | ANTRE-IDENTIFIKASI |
| 267 | Plang Jalan | `properti/fasilitas/plang_jalan.js` | ANTRE-IDENTIFIKASI |
| 268 | Poster Rambut | `properti/fasilitas/poster_rambut.js` | ANTRE-IDENTIFIKASI |
| 269 | Puing Kebakaran | `properti/fasilitas/puing_kebakaran.js` | ANTRE-IDENTIFIKASI |
| 270 | Rak Palet | `properti/fasilitas/rak_palet.js` | ANTRE-IDENTIFIKASI |
| 271 | Rak Peralatan Sar | `properti/fasilitas/rak_peralatan_sar.js` | ANTRE-IDENTIFIKASI |
| 272 | Rak Selang Damkar | `properti/fasilitas/rak_selang_damkar.js` | ANTRE-IDENTIFIKASI |
| 273 | Rambu Paku Bahaya | `properti/fasilitas/rambu_paku_bahaya.js` | ANTRE-IDENTIFIKASI |
| 274 | Rambu Parkir | `properti/fasilitas/rambu_parkir.js` | SELESAI-UNIK |
| 275 | Rangkaian Bunga Keranda | `properti/fasilitas/rangkaian_bunga_keranda.js` | ANTRE-IDENTIFIKASI |
| 276 | Sajadah | `properti/fasilitas/sajadah.js` | ANTRE-IDENTIFIKASI |
| 277 | Saung Sawah | `properti/fasilitas/saung_sawah.js` | ANTRE-IDENTIFIKASI |
| 278 | Sel Penjara | `properti/fasilitas/sel_penjara.js` | ANTRE-IDENTIFIKASI |
| 279 | Silo Industri | `properti/fasilitas/silo_industri.js` | ANTRE-IDENTIFIKASI |
| 280 | Tabung Apar | `properti/fasilitas/tabung_apar.js` | ANTRE-IDENTIFIKASI |
| 281 | Taburan Bunga Makam | `properti/fasilitas/taburan_bunga_makam.js` | ANTRE-IDENTIFIKASI |
| 282 | Tandu Medis | `properti/fasilitas/tandu_medis.js` | ANTRE-IDENTIFIKASI |
| 283 | Tempat Sampah | `properti/fasilitas/tempat_sampah.js` | SELESAI-UNIK |
| 284 | Tempat Wudhu | `properti/fasilitas/tempat_wudhu.js` | ANTRE-IDENTIFIKASI |
| 285 | Tenda | `properti/fasilitas/tenda.js` | ANTRE-IDENTIFIKASI |
| 286 | Tenda Duka | `properti/fasilitas/tenda_duka.js` | ANTRE-IDENTIFIKASI |
| 287 | Tikar Payung Mancing | `properti/fasilitas/tikar_payung_mancing.js` | ANTRE-IDENTIFIKASI |
| 288 | Tribun Penonton | `properti/fasilitas/tribun_penonton.js` | ANTRE-IDENTIFIKASI |
| 289 | Trotoar Jalan | `properti/fasilitas/trotoar_jalan.js` | SELESAI-UNIK |
| 290 | Tumpukan Rambut | `properti/fasilitas/tumpukan_rambut.js` | ANTRE-IDENTIFIKASI |
| 291 | Tumpukan Semen Bata | `properti/fasilitas/tumpukan_semen_bata.js` | ANTRE-IDENTIFIKASI |
| 292 | Xray Bagasi | `properti/fasilitas/xray_bagasi.js` | ANTRE-IDENTIFIKASI |
| 293 | Zebra Cross | `properti/fasilitas/zebra_cross.js` | ANTRE-IDENTIFIKASI |
| 294 | Ikan | `properti/ikan/ikan.js` | ANTRE-IDENTIFIKASI |
| 295 | Ikan Bawal | `properti/ikan/ikan_bawal.js` | ANTRE-IDENTIFIKASI |
| 296 | Ikan Lele | `properti/ikan/ikan_lele.js` | ANTRE-IDENTIFIKASI |
| 297 | Ikan Mas Biasa | `properti/ikan/ikan_mas_biasa.js` | ANTRE-IDENTIFIKASI |
| 298 | Ikan Mas Orange | `properti/ikan/ikan_mas_orange.js` | ANTRE-IDENTIFIKASI |
| 299 | Ikan Nila | `properti/ikan/ikan_nila.js` | ANTRE-IDENTIFIKASI |
| 300 | Ikan Nilem | `properti/ikan/ikan_nilem.js` | ANTRE-IDENTIFIKASI |
| 301 | Ikan Patin | `properti/ikan/ikan_patin.js` | ANTRE-IDENTIFIKASI |
| 320 | Ayam Potong | `properti/pasar/ayam_potong.js` | ANTRE-IDENTIFIKASI |
| 321 | Beras Karung | `properti/pasar/beras_karung.js` | ANTRE-IDENTIFIKASI |
| 322 | Ikan Segar | `properti/pasar/ikan_segar.js` | ANTRE-IDENTIFIKASI |
| 323 | Kelapa Segar | `properti/pasar/kelapa_segar.js` | ANTRE-IDENTIFIKASI |
| 324 | Sayuran Segar | `properti/pasar/sayuran_segar.js` | ANTRE-IDENTIFIKASI |
| 325 | Tahu Tempe | `properti/pasar/tahu_tempe.js` | ANTRE-IDENTIFIKASI |
| 326 | Telur Tray | `properti/pasar/telur_tray.js` | ANTRE-IDENTIFIKASI |
| 327 | Timbangan Pasar | `properti/pasar/timbangan_pasar.js` | ANTRE-IDENTIFIKASI |
| 328 | Alat Press Tambal | `properti/peralatan/alat_press_tambal.js` | ANTRE-IDENTIFIKASI |
| 329 | Ban Dalam Bocor | `properti/peralatan/ban_dalam_bocor.js` | ANTRE-IDENTIFIKASI |
| 330 | Bendera Kuning Tangan | `properti/peralatan/bendera_kuning_tangan.js` | ANTRE-IDENTIFIKASI |
| 331 | Buku Spidol | `properti/peralatan/buku_spidol.js` | ANTRE-IDENTIFIKASI |
| 332 | Cangkul | `properti/peralatan/cangkul.js` | ANTRE-IDENTIFIKASI |
| 333 | Clipboard Medis | `properti/peralatan/clipboard_medis.js` | ANTRE-IDENTIFIKASI |
| 334 | Corong Oli | `properti/peralatan/corong_oli.js` | ANTRE-IDENTIFIKASI |
| 335 | Dongkrak Mobil | `properti/peralatan/dongkrak_mobil.js` | ANTRE-IDENTIFIKASI |
| 336 | Ember Gayung Jenazah | `properti/peralatan/ember_gayung_jenazah.js` | ANTRE-IDENTIFIKASI |
| 337 | Gerobak Bakso | `properti/peralatan/gerobak_bakso.js` | ANTRE-IDENTIFIKASI |
| 338 | Gerobak Es Krim | `properti/peralatan/gerobak_es_krim.js` | ANTRE-IDENTIFIKASI |
| 339 | Gerobak Mie Ayam | `properti/peralatan/gerobak_mie_ayam.js` | ANTRE-IDENTIFIKASI |
| 340 | Gerobak Sampah | `properti/peralatan/gerobak_sampah.js` | ANTRE-IDENTIFIKASI |
| 341 | Kacamata Hitam Duka | `properti/peralatan/kacamata_hitam_duka.js` | ANTRE-IDENTIFIKASI |
| 342 | Kardus Logistik | `properti/peralatan/kardus_logistik.js` | SELESAI-UNIK |
| 343 | Keranjang Bunga Tabur | `properti/peralatan/keranjang_bunga_tabur.js` | ANTRE-IDENTIFIKASI |
| 344 | Keranjang Teh | `properti/peralatan/keranjang_teh.js` | ANTRE-IDENTIFIKASI |
| 345 | Kuas Cat Roll | `properti/peralatan/kuas_cat_roll.js` | ANTRE-IDENTIFIKASI |
| 346 | Kunci Pas | `properti/peralatan/kunci_pas.js` | ANTRE-IDENTIFIKASI |
| 347 | Meja Gambar Proyek | `properti/peralatan/meja_gambar_proyek.js` | ANTRE-IDENTIFIKASI |
| 348 | Nampan Kopi | `properti/peralatan/nampan_kopi.js` | ANTRE-IDENTIFIKASI |
| 349 | Nozzle Bbm | `properti/peralatan/nozzle_bbm.js` | ANTRE-IDENTIFIKASI |
| 350 | Pahat Nisan | `properti/peralatan/pahat_nisan.js` | ANTRE-IDENTIFIKASI |
| 351 | Palu Tambal | `properti/peralatan/palu_tambal.js` | ANTRE-IDENTIFIKASI |
| 352 | Palu Tukang | `properti/peralatan/palu_tukang.js` | ANTRE-IDENTIFIKASI |
| 353 | Payung Hitam | `properti/peralatan/payung_hitam.js` | ANTRE-IDENTIFIKASI |
| 354 | Pikulan Cuanki | `properti/peralatan/pikulan_cuanki.js` | ANTRE-IDENTIFIKASI |
| 355 | Radio Ht | `properti/peralatan/radio_ht.js` | ANTRE-IDENTIFIKASI |
| 356 | Ranjau Paku | `properti/peralatan/ranjau_paku.js` | ANTRE-IDENTIFIKASI |
| 357 | Sapu Jalan | `properti/peralatan/sapu_jalan.js` | ANTRE-IDENTIFIKASI |
| 358 | Sapu Lidi | `properti/peralatan/sapu_lidi.js` | ANTRE-IDENTIFIKASI |
| 359 | Scanner Kasir | `properti/peralatan/scanner_kasir.js` | ANTRE-IDENTIFIKASI |
| 360 | Sekop Kubur | `properti/peralatan/sekop_kubur.js` | ANTRE-IDENTIFIKASI |
| 361 | Selang Damkar | `properti/peralatan/selang_damkar.js` | ANTRE-IDENTIFIKASI |
| 362 | Selang Hisap Air | `properti/peralatan/selang_hisap_air.js` | ANTRE-IDENTIFIKASI |
| 363 | Stik Parkir | `properti/peralatan/stik_parkir.js` | ANTRE-IDENTIFIKASI |
| 364 | Tas Belanja | `properti/peralatan/tas_belanja.js` | ANTRE-IDENTIFIKASI |
| 365 | Teropong | `properti/peralatan/teropong.js` | ANTRE-IDENTIFIKASI |
| 366 | Tongkat Pendaki | `properti/peralatan/tongkat_pendaki.js` | ANTRE-IDENTIFIKASI |
| 367 | Properti | `properti/properti.js` | INFRASTRUKTUR (bukan item visual) |
| 368 | Cangkir Kopi | `properti/rumah_tangga/cangkir_kopi.js` | ANTRE-IDENTIFIKASI |
| 369 | Kemoceng | `properti/rumah_tangga/kemoceng.js` | ANTRE-IDENTIFIKASI |
| 370 | Keranjang | `properti/rumah_tangga/keranjang.js` | ANTRE-IDENTIFIKASI |
| 371 | Kursi Cukur | `properti/rumah_tangga/kursi_cukur.js` | ANTRE-IDENTIFIKASI |
| 372 | Kursi Standby | `properti/rumah_tangga/kursi_standby.js` | ANTRE-IDENTIFIKASI |
| 373 | Kursi Tunggu | `properti/rumah_tangga/kursi_tunggu.js` | ANTRE-IDENTIFIKASI |
| 374 | Majalah | `properti/rumah_tangga/majalah.js` | ANTRE-IDENTIFIKASI |
| 375 | Meja | `properti/rumah_tangga/meja.js` | ANTRE-IDENTIFIKASI |
| 376 | Meja Polisi | `properti/rumah_tangga/meja_polisi.js` | ANTRE-IDENTIFIKASI |
| 377 | Meja Resepsionis | `properti/rumah_tangga/meja_resepsionis.js` | ANTRE-IDENTIFIKASI |
| 378 | Penanda Harga | `properti/rumah_tangga/penanda_harga.js` | ANTRE-IDENTIFIKASI |
| 379 | Pot Tanaman | `properti/rumah_tangga/pot_tanaman.js` | ANTRE-IDENTIFIKASI |
| 380 | KRIPIK | `properti/rumah_tangga/rak_gondola.js` | ANTRE-IDENTIFIKASI |
| 381 | Rak Sepatu Masjid | `properti/rumah_tangga/rak_sepatu_masjid.js` | ANTRE-IDENTIFIKASI |
| 382 | Ranjang Pasien | `properti/rumah_tangga/ranjang_pasien.js` | ANTRE-IDENTIFIKASI |
| 383 | Sapu Barbershop | `properti/rumah_tangga/sapu_barbershop.js` | ANTRE-IDENTIFIKASI |
| 384 | APEL FUJI | `properti/rumah_tangga/showcase_buah.js` | ANTRE-IDENTIFIKASI |
| 385 | Troli | `properti/rumah_tangga/troli.js` | ANTRE-IDENTIFIKASI |
| 386 | Botol | `properti/snack/botol.js` | ANTRE-IDENTIFIKASI |
| 387 | Cokelat | `properti/snack/cokelat.js` | ANTRE-IDENTIFIKASI |
| 388 | Kaleng | `properti/snack/kaleng.js` | ANTRE-IDENTIFIKASI |
| 389 | Kotak Susu | `properti/snack/kotak_susu.js` | ANTRE-IDENTIFIKASI |
| 390 | Roti | `properti/snack/roti.js` | ANTRE-IDENTIFIKASI |
| 391 | Snack | `properti/snack/snack.js` | ANTRE-IDENTIFIKASI |
| 392 | Snack Tabung | `properti/snack/snack_tabung.js` | ANTRE-IDENTIFIKASI |
| 393 | Wafer | `properti/snack/wafer.js` | ANTRE-IDENTIFIKASI |

## Karakter

| # | Identifikasi | File | Status |
|---|---|---|---|
| 35 | Anak | `karakter/anak.js` | SELESAI-UNIK |
| 36 | Aturan Warna Neon | `karakter/aturan_warna_neon.js` | INFRASTRUKTUR (bukan item visual) |
| 37 | Bodyguard | `karakter/bodyguard.js` | SELESAI-UNIK |
| 38 | Bu Wati (Pemancing) | `karakter/danau/pemancing_danau_bu_wati.js` | SELESAI-UNIK |
| 39 | Kakek Maman (Pemancing) | `karakter/danau/pemancing_danau_kakek_maman.js` | SELESAI-UNIK |
| 40 | Kang Ujang (Pemancing) | `karakter/danau/pemancing_danau_kang_ujang.js` | SELESAI-UNIK |
| 41 | Mas Arif (Pemancing) | `karakter/danau/pemancing_danau_mas_arif.js` | SELESAI-UNIK |
| 42 | Mas Bagas (Pemancing) | `karakter/danau/pemancing_danau_mas_bagas.js` | SELESAI-UNIK |
| 43 | Mas Rizky (Pemancing) | `karakter/danau/pemancing_danau_mas_rizky.js` | SELESAI-UNIK |
| 44 | Mbak Nisa (Pemancing) | `karakter/danau/pemancing_danau_mbak_nisa.js` | SELESAI-UNIK |
| 45 | Pak Bambang (Pemancing) | `karakter/danau/pemancing_danau_pak_bambang.js` | SELESAI-UNIK |
| 46 | Pak Herman (Pemancing) | `karakter/danau/pemancing_danau_pak_herman.js` | SELESAI-UNIK |
| 47 | Pak Jono (Pemancing) | `karakter/danau/pemancing_danau_pak_jono.js` | SELESAI-UNIK |
| 48 | Dokter | `karakter/dokter.js` | SELESAI-UNIK |
| 49 | Guru | `karakter/guru.js` | SELESAI-UNIK |
| 50 | Haji | `karakter/haji.js` | SELESAI-UNIK |
| 51 | Hansip | `karakter/hansip.js` | SELESAI-UNIK |
| 52 | Banaspati | `karakter/hantu/banaspati.js` | SELESAI-UNIK |
| 53 | Genderewo | `karakter/hantu/genderewo.js` | ANTRE-IDENTIFIKASI |
| 54 | Hantu Suster Ngesot | `karakter/hantu/hantu_suster_ngesot.js` | ANTRE-IDENTIFIKASI |
| 55 | Kuntilanak | `karakter/hantu/kuntilanak.js` | ANTRE-IDENTIFIKASI |
| 56 | Kuyang | `karakter/hantu/kuyang.js` | ANTRE-IDENTIFIKASI |
| 57 | Lampor | `karakter/hantu/lampor.js` | ANTRE-IDENTIFIKASI |
| 58 | Pocong | `karakter/hantu/pocong.js` | ANTRE-IDENTIFIKASI |
| 59 | Sundel Bolong | `karakter/hantu/sundelbolong.js` | ANTRE-IDENTIFIKASI |
| 60 | Tengkorak | `karakter/hantu/tengkorak.js` | ANTRE-IDENTIFIKASI |
| 61 | Tuyul | `karakter/hantu/tuyul.js` | ANTRE-IDENTIFIKASI |
| 62 | Capung | `karakter/hewan/capung.js` | ANTRE-IDENTIFIKASI |
| 63 | Ibu | `karakter/ibu.js` | ANTRE-IDENTIFIKASI |
| 64 | Ibu Warung | `karakter/ibu_warung.js` | ANTRE-IDENTIFIKASI |
| 65 | Jamaah | `karakter/jamaah.js` | ANTRE-IDENTIFIKASI |
| 66 | Kakek | `karakter/kakek.js` | ANTRE-IDENTIFIKASI |
| 67 | Karakter | `karakter/karakter.js` | INFRASTRUKTUR (bukan item visual) |
| 68 | Boss Raden | `karakter/karakter_boss_raden.js` | ANTRE-IDENTIFIKASI |
| 69 | Kasir | `karakter/kasir.js` | ANTRE-IDENTIFIKASI |
| 70 | Kepala Sekolah | `karakter/kepala_sekolah.js` | ANTRE-IDENTIFIKASI |
| 71 | Mahasiswi | `karakter/mahasiswi.js` | ANTRE-IDENTIFIKASI |
| 72 | Marbot | `karakter/marbot.js` | ANTRE-IDENTIFIKASI |
| 73 | Model Neon 2027 | `karakter/model_neon_2027.js` | INFRASTRUKTUR (bukan item visual) |
| 74 | Montir Mobil | `karakter/montir_mobil.js` | ANTRE-IDENTIFIKASI |
| 75 | Montir Motor | `karakter/montir_motor.js` | ANTRE-IDENTIFIKASI |
| 76 | Muadzin | `karakter/muadzin.js` | ANTRE-IDENTIFIKASI |
| 77 | Murid Adit | `karakter/murid/murid_adit.js` | ANTRE-IDENTIFIKASI |
| 78 | Murid Alya | `karakter/murid/murid_alya.js` | ANTRE-IDENTIFIKASI |
| 79 | Murid Bayu | `karakter/murid/murid_bayu.js` | ANTRE-IDENTIFIKASI |
| 80 | Murid Citra | `karakter/murid/murid_citra.js` | ANTRE-IDENTIFIKASI |
| 81 | Murid Dani | `karakter/murid/murid_dani.js` | ANTRE-IDENTIFIKASI |
| 82 | Murid Elsa | `karakter/murid/murid_elsa.js` | ANTRE-IDENTIFIKASI |
| 83 | Murid Farhan | `karakter/murid/murid_farhan.js` | ANTRE-IDENTIFIKASI |
| 84 | Murid Hana | `karakter/murid/murid_hana.js` | ANTRE-IDENTIFIKASI |
| 85 | Murid Ilham | `karakter/murid/murid_ilham.js` | ANTRE-IDENTIFIKASI |
| 86 | Murid Intan | `karakter/murid/murid_intan.js` | ANTRE-IDENTIFIKASI |
| 87 | Murid Kevin | `karakter/murid/murid_kevin.js` | ANTRE-IDENTIFIKASI |
| 88 | Murid Kirana | `karakter/murid/murid_kirana.js` | ANTRE-IDENTIFIKASI |
| 89 | Murid Lukman | `karakter/murid/murid_lukman.js` | ANTRE-IDENTIFIKASI |
| 90 | Murid Melati | `karakter/murid/murid_melati.js` | ANTRE-IDENTIFIKASI |
| 91 | Murid Naufal | `karakter/murid/murid_naufal.js` | ANTRE-IDENTIFIKASI |
| 92 | Murid Putri | `karakter/murid/murid_putri.js` | ANTRE-IDENTIFIKASI |
| 93 | Murid Rendi | `karakter/murid/murid_rendi.js` | ANTRE-IDENTIFIKASI |
| 94 | Murid Salma | `karakter/murid/murid_salma.js` | ANTRE-IDENTIFIKASI |
| 95 | Murid Tegar | `karakter/murid/murid_tegar.js` | ANTRE-IDENTIFIKASI |
| 96 | Murid Zahra | `karakter/murid/murid_zahra.js` | ANTRE-IDENTIFIKASI |
| 97 | Murid | `karakter/murid.js` | ANTRE-IDENTIFIKASI |
| 98 | Nenek | `karakter/nenek.js` | ANTRE-IDENTIFIKASI |
| 99 | Neon Hoodie | `karakter/neon_hoodie.js` | INFRASTRUKTUR (bukan item visual) |
| 100 | Pak RT | `karakter/pak_rt.js` | ANTRE-IDENTIFIKASI |
| 101 | Agus (Berenang) | `karakter/pantai/pengunjung_pantai_berenang_agus.js` | ANTRE-IDENTIFIKASI |
| 102 | Bimo (Anak Berenang) | `karakter/pantai/pengunjung_pantai_berenang_bimo.js` | ANTRE-IDENTIFIKASI |
| 103 | Caca (Anak Berenang) | `karakter/pantai/pengunjung_pantai_berenang_caca.js` | ANTRE-IDENTIFIKASI |
| 104 | Dewi (Berenang) | `karakter/pantai/pengunjung_pantai_berenang_dewi.js` | ANTRE-IDENTIFIKASI |
| 105 | Kakek Hasan (Lansia Berenang) | `karakter/pantai/pengunjung_pantai_berenang_kakek_hasan.js` | ANTRE-IDENTIFIKASI |
| 106 | Maya (Berenang) | `karakter/pantai/pengunjung_pantai_berenang_maya.js` | ANTRE-IDENTIFIKASI |
| 107 | Nenek Murni (Lansia Berenang) | `karakter/pantai/pengunjung_pantai_berenang_nenek_murni.js` | ANTRE-IDENTIFIKASI |
| 108 | Rafi (Anak Berenang) | `karakter/pantai/pengunjung_pantai_berenang_rafi.js` | ANTRE-IDENTIFIKASI |
| 109 | Tono (Berenang) | `karakter/pantai/pengunjung_pantai_berenang_tono.js` | ANTRE-IDENTIFIKASI |
| 110 | Andi (Berjemur) | `karakter/pantai/pengunjung_pantai_berjemur_andi.js` | ANTRE-IDENTIFIKASI |
| 111 | Budi (Berjemur) | `karakter/pantai/pengunjung_pantai_berjemur_budi.js` | ANTRE-IDENTIFIKASI |
| 112 | Dika (Anak Berjemur) | `karakter/pantai/pengunjung_pantai_berjemur_dika.js` | ANTRE-IDENTIFIKASI |
| 113 | Fajar (Anak Berjemur) | `karakter/pantai/pengunjung_pantai_berjemur_fajar.js` | ANTRE-IDENTIFIKASI |
| 114 | Kakek Darma (Lansia Berjemur) | `karakter/pantai/pengunjung_pantai_berjemur_kakek_darma.js` | ANTRE-IDENTIFIKASI |
| 115 | Kakek Slamet (Lansia Berjemur) | `karakter/pantai/pengunjung_pantai_berjemur_kakek_slamet.js` | ANTRE-IDENTIFIKASI |
| 116 | Lala (Anak Berjemur) | `karakter/pantai/pengunjung_pantai_berjemur_lala.js` | ANTRE-IDENTIFIKASI |
| 117 | Nenek Sari (Lansia Berjemur) | `karakter/pantai/pengunjung_pantai_berjemur_nenek_sari.js` | ANTRE-IDENTIFIKASI |
| 118 | Rina (Berjemur) | `karakter/pantai/pengunjung_pantai_berjemur_rina.js` | ANTRE-IDENTIFIKASI |
| 119 | Sinta (Berjemur) | `karakter/pantai/pengunjung_pantai_berjemur_sinta.js` | ANTRE-IDENTIFIKASI |
| 120 | Bang Dimas (Penjaga Pantai) | `karakter/pantai/penjaga_pantai_bang_dimas.js` | ANTRE-IDENTIFIKASI |
| 121 | Pak Teguh (Penjaga Pantai) | `karakter/pantai/penjaga_pantai_pak_teguh.js` | ANTRE-IDENTIFIKASI |
| 122 | Bintang (Peselancar) | `karakter/pantai/peselancar_bintang.js` | ANTRE-IDENTIFIKASI |
| 123 | Gita (Peselancar) | `karakter/pantai/peselancar_gita.js` | ANTRE-IDENTIFIKASI |
| 124 | Raka (Peselancar) | `karakter/pantai/peselancar_raka.js` | ANTRE-IDENTIFIKASI |
| 125 | Vina (Peselancar) | `karakter/pantai/peselancar_vina.js` | ANTRE-IDENTIFIKASI |
| 126 | Pedagang | `karakter/pedagang.js` | ANTRE-IDENTIFIKASI |
| 127 | Pedagang Ayam Potong | `karakter/pedagang_ayam.js` | ANTRE-IDENTIFIKASI |
| 128 | Pedagang Beras & Telur | `karakter/pedagang_beras_telur.js` | ANTRE-IDENTIFIKASI |
| 129 | Pedagang Ikan | `karakter/pedagang_ikan.js` | ANTRE-IDENTIFIKASI |
| 130 | Pedagang Kelapa | `karakter/pedagang_kelapa.js` | ANTRE-IDENTIFIKASI |
| 131 | Pedagang Sayur & Buah | `karakter/pedagang_sayur_buah.js` | ANTRE-IDENTIFIKASI |
| 132 | Pedagang Tahu & Tempe | `karakter/pedagang_tahu_tempe.js` | ANTRE-IDENTIFIKASI |
| 133 | Pegawai Pom Bensin | `karakter/pegawai_pom_bensin.js` | ANTRE-IDENTIFIKASI |
| 134 | Pekerja Pabrik | `karakter/pekerja_pabrik.js` | ANTRE-IDENTIFIKASI |
| 135 | Pemadam | `karakter/pemadam.js` | ANTRE-IDENTIFIKASI |
| 136 | Pemetik teh | `karakter/pemetik_teh.js` | ANTRE-IDENTIFIKASI |
| 137 | Pemuda | `karakter/pemuda.js` | ANTRE-IDENTIFIKASI |
| 138 | Pemudi | `karakter/pemudi.js` | ANTRE-IDENTIFIKASI |
| 139 | Penarik Sampah | `karakter/penarik_sampah.js` | ANTRE-IDENTIFIKASI |
| 140 | Pendaki | `karakter/pendaki.js` | ANTRE-IDENTIFIKASI |
| 141 | Pengelola Sampah | `karakter/pengelola_sampah.js` | ANTRE-IDENTIFIKASI |
| 142 | Pengurus Jenazah | `karakter/pengurus_jenazah.js` | ANTRE-IDENTIFIKASI |
| 143 | Penjaga Makam | `karakter/penjaga_makam.js` | ANTRE-IDENTIFIKASI |
| 144 | Penjaga Pantai | `karakter/penjaga_pantai.js` | ANTRE-IDENTIFIKASI |
| 145 | Penjahat | `karakter/penjahat.js` | ANTRE-IDENTIFIKASI |
| 146 | Penyapu Jalan | `karakter/penyapu_jalan.js` | ANTRE-IDENTIFIKASI |
| 147 | Perawat | `karakter/perawat.js` | ANTRE-IDENTIFIKASI |
| 148 | Peselancar | `karakter/peselancar.js` | ANTRE-IDENTIFIKASI |
| 149 | Petani | `karakter/petani.js` | ANTRE-IDENTIFIKASI |
| 150 | Petugas Bandara | `karakter/petugas_bandara.js` | ANTRE-IDENTIFIKASI |
| 151 | Pilot | `karakter/pilot.js` | ANTRE-IDENTIFIKASI |
| 152 | Polisi | `karakter/polisi.js` | ANTRE-IDENTIFIKASI |
| 153 | Polisi Lalu Lintas | `karakter/polisi_lalulintas.js` | ANTRE-IDENTIFIKASI |
| 154 | Receptionist | `karakter/receptionist.js` | ANTRE-IDENTIFIKASI |
| 155 | Resepsionis | `karakter/resepsionis.js` | ANTRE-IDENTIFIKASI |
| 156 | Resepsionis Bengkel | `karakter/resepsionis_bengkel.js` | ANTRE-IDENTIFIKASI |
| 157 | Rig Visual | `karakter/rig_visual.js` | INFRASTRUKTUR (bukan item visual) |
| 158 | Security | `karakter/security.js` | ANTRE-IDENTIFIKASI |
| 159 | Supir Ambulan | `karakter/supir_ambulan.js` | ANTRE-IDENTIFIKASI |
| 160 | Supir Damkar | `karakter/supir_damkar.js` | ANTRE-IDENTIFIKASI |
| 161 | Supir Mobil Jenazah | `karakter/supir_jenazah.js` | ANTRE-IDENTIFIKASI |
| 162 | Tim Medis | `karakter/tim_medis.js` | ANTRE-IDENTIFIKASI |
| 163 | Tim SAR | `karakter/tim_sar.js` | ANTRE-IDENTIFIKASI |
| 164 | Tokoh | `karakter/tokoh.js` | ANTRE-IDENTIFIKASI |
| 165 | Tukang Bakso | `karakter/tukang_bakso.js` | ANTRE-IDENTIFIKASI |
| 166 | Tukang Bangunan | `karakter/tukang_bangunan.js` | ANTRE-IDENTIFIKASI |
| 167 | Tukang Cuanki | `karakter/tukang_cuanki.js` | ANTRE-IDENTIFIKASI |
| 168 | Tukang Es Krim | `karakter/tukang_es_krim.js` | ANTRE-IDENTIFIKASI |
| 169 | Tukang Gali Kubur | `karakter/tukang_gali_kubur.js` | ANTRE-IDENTIFIKASI |
| 170 | Tukang Mie Ayam | `karakter/tukang_mie_ayam.js` | ANTRE-IDENTIFIKASI |
| 171 | Tukang Parkir | `karakter/tukang_parkir.js` | ANTRE-IDENTIFIKASI |
| 172 | Tukang Tambal Ban | `karakter/tukang_tambalban.js` | ANTRE-IDENTIFIKASI |
| 173 | Tukang Ukir Nisan | `karakter/tukang_ukir_nisan.js` | ANTRE-IDENTIFIKASI |
| 174 | Tukang Cukur | `karakter/tukangcukur.js` | ANTRE-IDENTIFIKASI |
| 175 | Ustadz | `karakter/ustadz.js` | ANTRE-IDENTIFIKASI |
| 176 | Wardrobe | `karakter/wardrobe.js` | INFRASTRUKTUR (bukan item visual) |
| 177 | Weight Paint | `karakter/weight_paint.js` | ANTRE-IDENTIFIKASI |
