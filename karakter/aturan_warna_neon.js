// Aturan warna outfit. Warna kulit, pupil, outline, dan bayangan rig tetap asli.
const ATURAN_WARNA_NEON=Object.freeze({
  saturasiMinimum:.98,
  chromaNetral:.045,
  hueNetral:48
});
function _warnaDenganSaturasiNeon(hex,saturasiMinimum){
  const r=((hex>>16)&255)/255,g=((hex>>8)&255)/255,b=(hex&255)/255;
  const hi=Math.max(r,g,b),lo=Math.min(r,g,b),d=hi-lo;
  // Pertahankan putih, abu-abu, dan hitam. Jangan mengangkat warna gelap
  // menjadi pastel terang; kekuatan warna datang dari chroma, bukan value.
  if(hi<1e-5||d/hi<ATURAN_WARNA_NEON.chromaNetral)return hex;
  let h=ATURAN_WARNA_NEON.hueNetral;
  if(d>1e-5){
    if(hi===r)h=60*(((g-b)/d)%6);
    else if(hi===g)h=60*((b-r)/d+2);
    else h=60*((r-g)/d+4);
  }
  h=(h+360)%360;
  const s=Math.max(saturasiMinimum,d/hi);
  const v=hi;
  const c=v*s,x=c*(1-Math.abs((h/60)%2-1)),m=v-c;
  const rgb=h<60?[c,x,0]:h<120?[x,c,0]:h<180?[0,c,x]:
    h<240?[0,x,c]:h<300?[x,0,c]:[c,0,x];
  const [R,G,B]=rgb.map(n=>Math.round(255*(n+m)));
  return (R<<16)|(G<<8)|B;
}
function warnaOutfitNeon(hex){
  return _warnaDenganSaturasiNeon(hex,ATURAN_WARNA_NEON.saturasiMinimum);
}
function warnaKulitNeon(hex){
  return _warnaDenganSaturasiNeon(hex,.72);
}
