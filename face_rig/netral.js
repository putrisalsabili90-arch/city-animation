// Mimik wajah Netral: mengikuti ekspresi bawaan tokoh

tambahEkspresiWajah('netral', 'Netral', (hasil, _t, _st, wajah) => {
  const tipe = (wajah && wajah.tipeMulut) || 'lebar';
  // kesal diteruskan apa adanya (dulu jatuh ke rongga 'lebar');
  // bahagia/netral/bicara_marah dinormalisasi di buatKarakter.
  hasil.mulutMode = tipe === 'senyum' || tipe === 'bahagia' ? 'senyum'
    : (tipe === 'datar' || tipe === 'garis' || tipe === 'netral' ? 'datar'
    : (tipe === 'kesal' || tipe === 'bicara_marah' ? 'kesal' : 'rongga'));
  hasil.mulutScaleX = 1.0;
  hasil.mulutScaleY = 0.72;
  hasil.tampilGigi = tipe === 'lebar' || hasil.mulutMode === 'kesal';
  hasil.tampilLidah = tipe === 'lebar';
});
