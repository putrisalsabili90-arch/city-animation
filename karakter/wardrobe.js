// Setiap kategori dapat dilepas secara terpisah.
const KOLEKSI_WARDROBE={
  hoodie:['Neon Lime','Ungu malam','Merah bata','Biru es','Hitam arang','Kuning madu','Merah muda','Hijau hutan','Abu perak','Putih krem'],
  headwear:['Cap klasik','Cap visor','Beanie rajut','Topi bucket','Fedora','Bandana simpul','Bandana lebar','Helm bulat','Helm visor','Topi safari'],
  bottom:['Jeans lurus','Cargo','Jogger','Chino','Celana pendek','Bermuda','Kulot','Legging','Denim lipat','Celana olahraga'],
  torso:['Jaket kasual','Jaket Kota','Kaus Sport','Sweater rajut','Jaket bomber','Rompi','Kaus raglan','Kemeja kerah','Polo','Jaket panel'],
  shoeColor:['Ungu','Biru','Merah','Hitam','Krem','Toska','Jingga','Merah muda','Zaitun','Cokelat','Biru baja','Lime'],
  hair:['Belah samping','Quiff','Crew cut','Undercut','Bob rapi','Long layer','Ponytail','Cepol','Ikat pendek','Sisir belakang'],
  shoes:['Sneaker rendah','High top','Boot pendek','Loafer','Sandal dua tali','Sandal silang','Sepatu lari','Slip-on','Boot tinggi','Sandal sporty'],
  face:['Pipi hangat','Bintik halus','Bintik rapat','Alis tebal','Alis tipis','Pipi merah','Bintik emas','Tanda pipi kiri','Tanda pipi kanan','Alis melengkung'],
  eyes:['Amber','Cokelat gelap','Hijau zamrud','Biru laut','Biru es','Ungu','Hazel','Abu baja','Toska','Merah anggur']
};
const LABEL_WARDROBE={hoodie:'Hoodie khusus',headwear:'Helm / Hat / Cap / Bandana',bottom:'Celana',torso:'Atasan',hair:'Hairstyle',shoes:'Sepatu / Sandal',shoeColor:'Warna sepatu',face:'Face',eyes:'Warna mata'};
const WARNA_HOODIE=[0x78eb10,0x673bba,0xb74830,0x38a6dd,0x292b34,0xe4a624,0xd94d91,0x287b43,0x8295a2,0xe3d6b9];
const WARNA_SEPATU=[0x7139bc,0x2465d6,0xd93c32,0x232630,0xf2e7d1,0x16a79b,0xf07925,0xd94b8e,0x657b41,0x8e633d,0x8596b2,0x53ad26];
const WARNA_IRIS=[0xb36a21,0x543020,0x23864c,0x2268b5,0x62bed5,0x8245c1,0x807238,0x65798b,0x138d8d,0xa03d65];
const WARNA_ATAS=[0x78eb10,0x2079c9,0xf05b30,0x9860bd,0x384a83,0xd89727,0x24a4a1,0xe4ddd0,0xb73958,0x527a42];
const WARNA_BAWAH=[0x30477a,0x4c392e,0x29344e,0x9a875d,0x44647c,0x64703b,0x6c4679,0x252b36,0x3b578b,0x344b62];
let pilihanWardrobe={hoodie:0,headwear:-1,bottom:0,torso:-1,hair:-1,shoes:0,shoeColor:0,face:-1,eyes:-1};
function pilihanWardrobeBaru(k,id,asal=pilihanWardrobe){
  const p={...asal,[k]:id};
  if(k==='hoodie'&&id>=0)p.torso=-1;
  if(k==='torso'&&id>=0)p.hoodie=-1;
  if(k==='shoeColor'&&id>=0&&p.shoes<0)p.shoes=0;
  return p;
}
function pakaiWardrobe(t,p=pilihanWardrobe){
  if(!t||!t.modelNeon)return t;
  const i=p.hoodie>=0?0:p.torso, base=p.hoodie>=0?'hoodie':i===2||i===6?'kaus':'jaket';
  // Warna wajah, kulit, mata, dan outfit apa adanya seperti tukang
  // cuanki: datar dan jenuh dari tangga toon, tanpa dorongan saturasi
  // neon yang membuat kulit oranye dan outfit menyala. Mata bawaan
  // hitam (eyes:-1); pilihan warna mata tetap tersedia di wardrobe.
  const warna={...t.warna,
    jaket:p.hoodie>=0?WARNA_HOODIE[p.hoodie]:(WARNA_ATAS[i]??t.warna.jaket),
    garis:p.hoodie>=0?((WARNA_HOODIE[p.hoodie]&0xfefefe)>>1):(t.warna.garis||0x358b0e),
    sepatu:WARNA_SEPATU[p.shoeColor]??t.warna.sepatu,celana:WARNA_BAWAH[p.bottom]??t.warna.celana,
    mata:p.eyes>=0?(WARNA_IRIS[p.eyes]??t.warna.mata):t.warna.mata};
  return {...t,wardrobe:{...p,torso:i},potongan:base,warna};
}

function pasangWardrobeLengkap(ctx){
  const {THREE:T,akar,badan,kepala,mat,bagian,bola,kotak,tabung,polos,neon,pilihan:p}=ctx;
  const info=akar.userData.neon2027, send=akar.userData.sendi;
  const grup=parent=>{const g=new T.Group();parent.add(g);return g;};
  const warna=(hex)=>new T.MeshToonMaterial({color:hex,gradientMap:mat.jaket.gradientMap});
  const aksen=mat.aksen, gelap=mat.garis;
  const garis=(g,pts,r,m)=>bagian(g,polos(new T.TubeGeometry(
    new T.CatmullRomCurve3(pts.map(v=>new T.Vector3(...v))),24,r,8,false)),m,0,0,0);
  const ell=(g,m,x,y,z,a,b,c)=>{const o=bola(g,1,m,x,y,z);o.scale.set(a,b,c);return o;};
  // Daftar pakaian ada dua: neon.pakaian lokal (tampilkanBadanDasar)
  // dan info.pakaian neon2027 (weight paint). Wardrobe wajib masuk
  // keduanya agar tidak luput dari salah satu sistem.
  const daftarPakaian=(o)=>{neon.pakaian.push(o);
    if(info.pakaian&&!info.pakaian.includes(o))info.pakaian.push(o);};
  if(p.hoodie<0&&p.torso>=3){
    // Pola baru untuk sweater, bomber, rompi, raglan, kemeja, polo, dan jaket panel.
    info.torso.visible=false;
    const baru=grup(badan);info.torso=baru;
    // Torso baru wajib masuk daftar pakaian neon (weight paint +
    // tampilkanBadanDasar), bukan hanya meshPakaian dari bagian().
    daftarPakaian(baru);
    const n=p.torso;
    // Hem dilebarkan menyamai profil jaket/hoodie (rx>=.315, rz>=.235):
    // hem lama rx .28-.32/rz .20-.22 lebih sempit dari pelvis celana
    // (rx .29/rz .195 + bola pangkal paha) sehingga celana tembus hem.
    const profil=n===5?
      [[-.12,.315,.235],[.08,.315,.24],[.45,.35,.24],[.61,.30,.19],[.69,.16,.13]]:
      n===4?[[-.16,.315,.235],[-.08,.325,.24],[.04,.36,.25],[.45,.40,.26],[.61,.36,.23],[.70,.17,.14]]:
      n===7?[[-.19,.325,.24],[.15,.32,.235],[.49,.37,.24],[.62,.34,.20],[.70,.15,.12]]:
      [[-.15,.32,.24],[-.10,.325,.24],[.20,.335,.24],[.49,.37,.24],[.61,.34,.20],[.69,.16,.13]];
    const pos=[],idx=[],N=40;
    for(const [y,x,z] of profil)for(let j=0;j<N;j++){
      const a=2*Math.PI*j/N;pos.push(x*Math.cos(a),y,z*Math.sin(a));
    }
    for(let i=0;i<profil.length-1;i++)for(let j=0;j<N;j++){
      const a=i*N+j,b=i*N+(j+1)%N;idx.push(a,a+N,b,b,a+N,b+N);
    }
    const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    geo.setIndex(idx);geo.computeVertexNormals();geo.userData={polos:true,tepi:true};bagian(baru,geo,mat.jaket,0,0,0);
    if(n===3||n===4){
      const pts=[];for(let j=0;j<=40;j++){const a=j*2*Math.PI/40;pts.push([.328*Math.cos(a),-.11,.243*Math.sin(a)]);}
      garis(baru,pts,.025,gelap);
    }
    if(n===5||n===6||n===8){
      for(let i=0;i<2;i++){
        const [cloth,skin]=neon.pasang.torso[i];
        cloth.visible=false;skin.visible=true;
        if(n!==5){
          const arm=i===0?send.lenganKiri.bahu:send.lenganKanan.bahu;
          const sleeve=grup(arm);daftarPakaian(sleeve);tabung(sleeve,.115,.105,n===6?.20:.13,mat.jaket,0,-.07,0);
          ell(sleeve,mat.jaket,0,0,0,.11,.11,.11);
        }
      }
    }
    if(n===4||n===9)garis(baru,[[0,-.12,.21],[0,.26,.25],[0,.65,.15]],.013,aksen);
    if(n===5)for(const s of [-1,1])garis(baru,[[s*.10,.03,.21],[s*.22,.19,.17]],.014,gelap);
  }
  if(p.torso===-1){
    info.torso.visible=info.hood.visible=false;
    for(const [cloth,skin] of neon.pasang.torso){cloth.visible=false;skin.visible=true;}
    for(const o of neon.pakaian)if(!neon.pasang.torso.some(pair=>pair[0]===o)&&o.parent===send.lenganKiri.siku)o.visible=false;
  }else{
    // Detail jahitan tambahan mengikuti variasi atasan.
    const n=p.torso;
    if(n===3){
      for(let x=-.24;x<=.24;x+=.04)garis(info.torso,[[x,-.10,.215],[x,.20,.23],[x,.51,.21]],.004,gelap);
    }else if(n===4){
      for(const s of [-1,1])garis(info.torso,[[s*.12,.67,.14],[s*.24,.52,.20],[s*.35,.46,.10]],.022,gelap);
    }else if(n===5){
      for(const s of [-1,1])garis(info.torso,[[s*.16,.68,.12],[s*.27,.54,.17],[s*.33,.40,.08]],.018,gelap);
    }else if(n===6){
      garis(info.torso,[[-.30,.47,.12],[-.13,.38,.22],[0,.32,.23]],.021,gelap);
    }else if(n===7||n===8){
      for(const s of [-1,1]){const k=kotak(info.torso,.11,.10,.025,aksen,s*.075,.64,.135);k.rotation.z=s*.42;}
      if(n===7)for(let y=0;y<.55;y+=.12)bola(info.torso,.018,gelap,0,y,.235);
    }else if(n===9){
      for(const s of [-1,1])garis(info.torso,[[s*.12,-.10,.21],[s*.20,.22,.20],[s*.31,.55,.13]],.015,gelap);
    }
    if(n>=3)info.hood.visible=false;
  }
  if(p.hoodie<0)info.hood.visible=false;
  // Rambut mengikuti permukaan kepala, dengan garis belahan yang teratur.
  const rambut=grup(kepala);
  if(p.hair>=0&&p.hoodie<0&&![7,8].includes(p.headwear)){
    const h=p.hair, m=mat.rambut;
    const scalp=bagian(rambut,polos(new T.SphereGeometry(.346,40,24,0,Math.PI*2,0,Math.PI*.41)),m,0,.012,-.008);
    if([4,5].includes(h))ell(rambut,m,0,-.04,-.21,.32,h===5?.46:.28,.15);
    if([6,7,8].includes(h))ell(rambut,m,0,h===7?.30:.04,-.31,.13,h===6?.31:.14,.14);
    // Helai pipih mengikuti lengkung kepala dari garis rambut ke belakang.
    const count=h===2?18:14;
    for(let i=0;i<count;i++){
      const x0=(i/(count-1)-.5)*.61, pos=[],idx=[];
      for(let j=0;j<=18;j++){
        const u=j/18, angle=.88-u*1.96;
        const x=x0+(h%3-1)*.075*Math.sin(Math.PI*u);
        const width=.025*Math.sin(Math.PI*(.03+.94*u));
        for(const v of [-1,0,1]){
          const xx=x+v*width, radius=Math.sqrt(Math.max(.015,1-(xx/.355)**2));
          const r=.355+(1-Math.abs(v))*.006;
          pos.push(xx,.012+r*radius*Math.cos(angle),-.008+r*radius*Math.sin(angle));
        }
        if(j<18)for(let k=0;k<2;k++){const a=j*3+k;idx.push(a,a+3,a+1,a+1,a+3,a+4);}
      }
      const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
      geo.setIndex(idx);geo.computeVertexNormals();bagian(rambut,polos(geo),m,0,0,0);
    }
  }
  const topi=grup(kepala);
  if(p.headwear>=0){
    const h=p.headwear, m=warna([0x245aa4,0x352c65,0x884d28,0x668044,0x544035,0xb83243,0x253d68,0xddd5bb,0x247f8c,0x8b7043][h]);
    if(h===5||h===6){
      tabung(topi,.35,.35,h===5?.075:.14,m,0,.19,0);
      ell(topi,m,0,.14,-.34,.08,.07,.08);
      const ekor=ell(topi,m,.06,.06,-.36,.055,.13,.045);ekor.rotation.z=.5;
    }else if([3,4,9].includes(h)){
      tabung(topi,.39,.39,.025,m,0,.25,0);
      tabung(topi,.23,.29,h===4?.20:.13,m,0,.32,0);
    }else{
      const helm=h===7||h===8;
      ell(topi,m,0,.22,-.015,.365,helm?.27:.17,.35);
      if(helm){ // Hard surface Tahap 4: crest, vent, strap dagu (kaku kepala)
        kotak(topi,.06,.05,.44,gelap,0,.47,-.015);
        for(const s of[-1,1]){kotak(topi,.03,.025,.18,gelap,s*.20,.41,-.015);
          const strap=kotak(topi,.03,.22,.03,gelap,s*.33,.02,.05);strap.rotation.z=s*.08;}
      }
      if(h===0||h===1||h===8)ell(topi,h===8?gelap:m,0,.19,.32,.29,.028,h===1?.22:.16);
      if(h===2)tabung(topi,.34,.34,.065,gelap,0,.19,0);
    }
  }
  if(p.face>=0){
    const f=p.face, m=warna([0xd47756,0x89512f,0x805332,0x38231c,0x614138,0xdf605b,0xd39a37,0x9a5e47,0x9a5e47,0x39251b][f]);
    const sides=f===7?[-1]:f===8?[1]:[-1,1];
    for(const s of sides){
      if([0,5].includes(f))ell(kepala,m,s*.23,-.09,.255,.074,.027,.018);
      else if([3,4,9].includes(f)){
        const alis=ell(kepala,m,s*.125,.145,.282,f===3?.105:.08,f===3?.03:.015,.02);
        alis.rotation.z=s*(f===9?.28:.12);
      }else{
        for(let j=0;j<(f===2?7:3);j++)
          ell(kepala,m,s*(.15+(j%4)*.035),-.075-Math.floor(j/4)*.033,.274-(j%4)*.009,.012,.012,.009);
      }
    }
  }
  for(const [side,leg] of [['L',send.kakiKiri],['R',send.kakiKanan]]){
    const i=side==='L'?0:1, pasanganBottom=neon.pasang.bottom[i], pasanganShoes=neon.pasang.shoes[i];
    const tampilCelana=(v)=>{for(const o of (leg.bagianCelana||[pasanganBottom[0]]))o.visible=v;};
    // Bola kulit pergelangan (r .095x1,18=.112) hanya untuk kaki
    // telanjang: bila sepatu/sandal wardrobe dipakai ia tembus kerah
    // sepatu (r .105/.112) dan kaus kaki sandal (r .10/.105) pada
    // bottom pendek. Masjid tetap menampilkannya saat alas dilepas
    // lewat daftarTelapak.
    const tampilKulit=(v)=>{for(const o of (leg.bagianKulit||[pasanganBottom[1]]))
      o.visible=v&&!(o.userData&&o.userData.bolaPergelanganKulit&&p.shoes>=0&&!akar.userData.tanpaAlasKaki);};
    if(p.bottom===-1){tampilCelana(false);tampilKulit(true);}
    else if(p.bottom>=4){
      tampilCelana(false);tampilKulit(true);
      const short=grup(leg.paha);daftarPakaian(short);
      const len=p.bottom===4?.21:p.bottom===5?.34:.38;
      tabung(short,.13,.12,len,mat.celana,0,-len/2,0);
    }else if(p.bottom>=0){
      if(p.bottom===1)kotak(leg.paha,.055,.19,.15,mat.celana,side==='L'?.12:-.12,-.22,0);
      if(p.bottom===2||p.bottom===3)tabung(leg.lutut,.088,.088,.045,gelap,0,-.37,0);
    }
    if(p.shoes===-1){pasanganShoes[0].visible=false;if(pasanganShoes[2])pasanganShoes[2].visible=false;pasanganShoes[1].visible=true;if(pasanganShoes[3])pasanganShoes[3].visible=true;continue;}
    pasanganShoes[0].visible=false; if(pasanganShoes[2])pasanganShoes[2].visible=false; // ujung sepatu dasar (jari kaki) jangan menumpuk sepatu wardrobe
    pasanganShoes[1].visible=!!akar.userData.tanpaAlasKaki; if(pasanganShoes[3])pasanganShoes[3].visible=!!akar.userData.tanpaAlasKaki; // telapak hanya saat alas dilepas (masjid), bukan menembus tumit sepatu
    const alas=grup(leg.pergelanganKaki||leg.lutut), s=p.shoes; const oy=leg.pergelanganKaki?.40:0;
    // Ujung sepatu/sandal terpisah di sendi jari kaki (jariKaki di
    // pergelangan+(0,-.055,.16)) agar menekuk saat toe-off, bukan satu
    // ell kaku di pergelangan yang melayang/tembus tanah. Koordinat
    // ujung relatif jariKaki = koordinat alas lama dikurangi offset itu.
    const ujung=leg.jariKaki?grup(leg.jariKaki):alas;
    const uy=leg.jariKaki?oy+.055:oy, uz=leg.jariKaki?-.16:0;
    // Daftarkan alas wardrobe sebagai sepatu yang bisa dilepas otomatis;
    // sepatu dasar neon digantikan alas ini agar tidak dobel saat keluar masjid.
    if(akar.userData.alasKaki){
      if(!akar.userData.alasKaki._wardrobe) { akar.userData.alasKaki.daftarSepatu.length=0; akar.userData.alasKaki._wardrobe=true; }
      akar.userData.alasKaki.daftarSepatu.push(alas);
      if(ujung!==alas)akar.userData.alasKaki.daftarSepatu.push(ujung);
    }
    daftarPakaian(alas); if(ujung!==alas)daftarPakaian(ujung);
    const sol=warna(WARNA_SEPATU[p.shoeColor]??0x7139bc);sol.color.multiplyScalar(.45);
    ell(alas,sol,0,-.485+oy,.025,.115,.045,.145); // sol tumit-tengah
    ell(ujung,sol,0,-.485+uy,.20+uz,.11,.045,.075); // sol ujung jari
    // Hard surface Tahap 4: midsole strip + heel counter + seam toe cap.
    // Anak grup alas/ujung (daftarSepatu kaku weight paint, ikut lepas
    // di masjid); sandal hanya midsole agar telapak/tali tidak tertutup.
    kotak(alas,.23,.03,.29,aksen,0,-.455+oy,.025);
    kotak(ujung,.22,.03,.15,aksen,0,-.455+uy,.20+uz);
    if(![4,5,9].includes(s)){
      kotak(alas,.16,.10,.025,aksen,0,-.425+oy,-.115);
      kotak(ujung,.21,.025,.03,aksen,0,-.38+uy,.24+uz);
    }
    if(s===4||s===5||s===9){
      // Sandal memakai telapak kulit yang tetap terlihat di bawah tali.
      ell(alas,mat.kulit,0,-.435+oy,.02,.097,.058,.13);
      ell(ujung,mat.kulit,0,-.435+uy,.19+uz,.092,.055,.07);
      for(let j=0;j<4;j++)ell(ujung,mat.kulit,(j-1.5)*.038,-.435+uy,.205+uz,.021,.025,.04);
      tabung(alas,.10,.105,.16,warna(0xf5f5f0),0,-.38+oy,-.01); // kaus kaki biasa mengelilingi bola pergelangan
      const strap=kotak(alas,.21,.06,.085,mat.sepatu,0,-.407+oy,.10);
      if(s===5)strap.rotation.y=.5;
      if(s===9)kotak(ujung,.21,.04,.05,aksen,0,-.405+uy,.21+uz);
    }else{
      ell(alas,mat.sepatu,0,-.425+oy,.01,.11,.09,.145); // tumit tertutup penuh, tidak ada celah kulit
      ell(ujung,mat.sepatu,0,-.425+uy,.195+uz,.105,.085,.075); // ujung sepatu di sendi jari
      // Mulut sepatu proporsi biasa (boot sedikit lebih tinggi) mengelilingi
      // bola sendi pergelangan; ujung celana berakhir di pivot yang sama.
      const tinggiKerah=[2,8].includes(s)?.20:.12;
      tabung(alas,.105,.112,tinggiKerah,mat.sepatu,0,-.40+oy+tinggiKerah/2-.045,-.01);
      if([0,1,6].includes(s))for(let j=0;j<3;j++)
        garis(alas,[[-.06,-.36+oy,.08+j*.035],[0,-.345+oy,.08+j*.035],[.06,-.36+oy,.08+j*.035]],.008,aksen);
    }
  }
}
