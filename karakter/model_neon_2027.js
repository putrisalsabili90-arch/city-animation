// Model opsional Neon Hoodie. Sumbu depan +Z, satuan mengikuti buatKarakter.
function anggotaNeon2027(THREE, pangkal, sendi, panjangA, panjangB, bahan, rA, rB, bahanTepi) {
  const grup = new THREE.Group();
  pangkal.add(grup);
  const n = 24, k = 10, geo = new THREE.BufferGeometry(), indeks = [];
  const posisi = new THREE.Float32BufferAttribute(new Float32Array((n+1)*k*3), 3);
  const normal = new THREE.Float32BufferAttribute(new Float32Array((n+1)*k*3), 3);
  geo.setAttribute('position', posisi); geo.setAttribute('normal', normal);
  for(let i=0;i<n;i++) for(let j=0;j<k;j++){
    const a=i*k+j,b=i*k+(j+1)%k,c=a+k,d=b+k;
    indeks.push(a,b,c,b,d,c);
  }
  geo.setIndex(indeks);
  const mesh=new THREE.Mesh(geo,bahan); mesh.frustumCulled=false; mesh.castShadow=true; grup.add(mesh);
  // Tandai untuk weight paint: anggota ini sudah berdeformasi halus
  // lewat kurva di bawah; bobot per cincin dicatat weight_paint.js
  // untuk tampilan warna bobot tanpa deformasi ganda.
  mesh.userData.anggotaNeonHalus=true;
  mesh.userData.anggotaNeonInfo={n,k,panjangA,panjangB};
  // Garis tepi tegas seperti anggota badan tukang cuanki: salinan
  // BackSide dengan radius cincin diperbesar per-vertex di perbarui().
  // Cara lama (scale x/z 1,16 pada seluruh geometri) menggeser outline
  // sejauh 16% jarak titik dari pangkal: saat anggota berayun, salinan
  // hitamnya terpisah dari anggota dan tampil sebagai lengan/kaki sisi
  // jauh hitam pekat menembus di belakang badan.
  let posisiTepi=null;
  if(bahanTepi){
    const geoTepi=new THREE.BufferGeometry();
    posisiTepi=new THREE.Float32BufferAttribute(new Float32Array((n+1)*k*3),3);
    geoTepi.setAttribute('position',posisiTepi);
    geoTepi.setAttribute('normal',normal);
    geoTepi.setIndex(indeks);
    const tepiMesh=new THREE.Mesh(geoTepi,bahanTepi);
    tepiMesh.frustumCulled=false; tepiMesh.castShadow=false; tepiMesh.receiveShadow=false;
    grup.add(tepiMesh);
    mesh.userData.tepiMesh=tepiMesh;
  }
  let lama=[NaN,NaN,NaN,NaN];
  const turun=new THREE.Vector3(0,-1,0);
  function perbarui(){
    const q=sendi.quaternion, now=[q.x,q.y,q.z,q.w];
    if(now.every((x,i)=>x===lama[i])) return;
    lama=now;
    const u=turun.clone(), v=turun.clone().applyQuaternion(q);
    const titik=u.clone().multiplyScalar(panjangA);
    const akhir=titik.clone().addScaledVector(v,panjangB);
    const t=u.clone().add(v).normalize();
    const awal=new THREE.Vector3();
    const a=new THREE.CubicBezierCurve3(awal,u.clone().multiplyScalar(panjangA*.33),
      titik.clone().addScaledVector(t,-panjangA*.23),titik);
    const b=new THREE.CubicBezierCurve3(titik,titik.clone().addScaledVector(t,panjangB*.23),
      akhir.clone().addScaledVector(v,-panjangB*.33),akhir);
    const frame=new THREE.Vector3(0,0,1);
    for(let i=0;i<=n;i++){
      const f=i/n, kurva=f<=.5?a:b, w=f<=.5?f*2:(f-.5)*2;
      const p=kurva.getPoint(w), d=kurva.getTangent(w).normalize();
      frame.addScaledVector(d,-frame.dot(d));
      if(frame.lengthSq()<1e-6){frame.set(1,0,0);frame.addScaledVector(d,-frame.dot(d));}
      frame.normalize();
      const silang=d.clone().cross(frame).normalize(), r=rA+(rB-rA)*f;
      for(let j=0;j<k;j++){
        const sudut=j*2*Math.PI/k;
        const z=frame.clone().multiplyScalar(Math.cos(sudut)).addScaledVector(silang,Math.sin(sudut));
        const h=i*k+j;
        posisi.setXYZ(h,p.x+r*z.x,p.y+r*z.y,p.z+r*z.z);
        if(posisiTepi){
          const rt=r+0.014;
          posisiTepi.setXYZ(h,p.x+rt*z.x,p.y+rt*z.y,p.z+rt*z.z);
        }
        normal.setXYZ(h,z.x,z.y,z.z);
      }
    }
    posisi.needsUpdate=normal.needsUpdate=true;
    if(posisiTepi)posisiTepi.needsUpdate=true;
  }
  mesh.onBeforeRender=perbarui;
  mesh.onBeforeShadow=perbarui;
  perbarui();
  return grup;
}

function bentukNeon2027(ctx) {
  const {THREE,badan,kepala,mat,bagian,kotak,bola,polos,akar,potongan='hoodie'}=ctx;
  const pakaian=[], dasar=[];
  function grup(induk){const g=new THREE.Group();induk.add(g);return g;}
  const tubuh=grup(badan), hoodie=grup(badan), tudung=grup(kepala);
  dasar.push(tubuh);pakaian.push(hoodie,tudung);
  // Profil berlapis membentuk badan dasar dan kain yang terpisah.
  function selubung(induk,profil,bahan){
    const p=[],ind=[],N=48;
    for(const [y,rx,rz] of profil)for(let j=0;j<N;j++){
      const a=2*Math.PI*j/N;p.push(rx*Math.cos(a),y,rz*Math.sin(a));
    }
    for(let i=0;i<profil.length-1;i++)for(let j=0;j<N;j++){
      const a=i*N+j,b=i*N+(j+1)%N;ind.push(a,a+N,b,b,a+N,b+N);
    }
    const g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));
    g.setIndex(ind);g.computeVertexNormals();
    // Torso/outfit utama bergaris tepi tegas seperti badan tukang cuanki.
    g.userData={polos:true,tepi:true};
    return bagian(induk,g,bahan,0,0,0);
  }
  selubung(tubuh,[[-.16,.19,.14],[-.08,.24,.17],[.10,.26,.18],[.32,.27,.18],
    [.53,.31,.19],[.62,.32,.17],[.70,.16,.12]],mat.kulit);
  // Profil bawah (hem) sengaja lebih lebar dari pelvis celana di
  // bawah: rz hem >= .225 sedangkan muka pelvis hanya z=.20, jadi
  // celana tidak tembus hem depan saat idle/jalan/lari/duduk.
  const profil=potongan==='jaket'?
    [[-.17,.30,.225],[-.13,.31,.23],[-.08,.325,.24],[.20,.32,.23],[.46,.38,.25],[.60,.38,.22],[.69,.17,.14]]:
    potongan==='kaus'?
    [[-.15,.30,.225],[-.12,.31,.23],[.10,.305,.225],[.34,.33,.22],[.55,.37,.22],[.62,.32,.19],[.68,.16,.13]]:
    [[-.26,.315,.245],[-.17,.31,.235],[-.12,.335,.24],[.02,.34,.245],[.23,.33,.23],
    [.45,.37,.25],[.59,.39,.24],[.67,.32,.20],[.72,.18,.15]];
  selubung(hoodie,profil,mat.jaket);
  // Pelvis celana menjembatani ujung bawah torso dan pangkal kedua paha,
  // agar pangkal paha tidak terpisah dari badan saat ayun ekstrem.
  const pinggulNeon=akar.userData.sendi && akar.userData.sendi.pinggul;
  if(pinggulNeon){
    // Pelvis diturunkan dan digeser sedikit ke belakang, rz diperkecil
    // (.235 -> .21, muka di z=.20): sebelumnya muka pelvis melewati
    // hem hoodie (rz .22-.23) dan tampil sebagai bercak biru tembus
    // di depan. Kini hem menutup pelvis dengan margin >= .025 di
    // semua ketinggian tumpang-tindih, pelvis tetap menjembatani paha
    // di bawah hem (dasar y=-.21, di bawah hem hoodie y=-.18).
    const pelvisKulit=bola(pinggulNeon,1,mat.kulit,0,-.05,-.01); pelvisKulit.scale.set(.275,.15,.195);
    const pelvisCelana=bola(pinggulNeon,1,mat.celana,0,-.05,-.01); pelvisCelana.scale.set(.29,.16,.21);
    dasar.push(pelvisKulit); pakaian.push(pelvisCelana);
  }
  const garis=(induk,pts,r,bahan)=>{
    const kurva=new THREE.CatmullRomCurve3(pts.map(p=>new THREE.Vector3(...p)));
    return bagian(induk,polos(new THREE.TubeGeometry(kurva,24,r,8,false)),bahan,0,0,0);
  };
  if(potongan==='hoodie') for(const y of [-.14,-.10]){
    const pts=[];
    for(let i=0;i<=48;i++){const a=i*2*Math.PI/48;pts.push([.33*Math.cos(a),y,.242*Math.sin(a)]);}
    garis(hoodie,pts,.008,mat.garis);
  }
  if(potongan==='hoodie') kotak(hoodie,.43,.18,.045,mat.jaket,0,.10,.233);
  if(potongan==='jaket'){
    // Kerah tegak, ritsleting, saku miring dan manset jaket.
    selubung(hoodie,[[.63,.18,.15],[.69,.17,.14],[.76,.17,.14]],mat.garis);
    garis(hoodie,[[0,-.15,.215],[0,.22,.238],[0,.48,.25],[0,.69,.15]],.012,mat.aksen);
    kotak(hoodie,.038,.075,.025,mat.ransel,0,.58,.22);
    for(const s of [-1,1]){
      garis(hoodie,[[s*.16,.05,.205],[s*.23,.15,.17],[s*.26,.23,.15]],.018,mat.garis);
      garis(hoodie,[[s*.07,.39,.23],[s*.22,.40,.19],[s*.33,.46,.12]],.009,mat.aksen);
    }
  }
  if(potongan==='kaus'){
    // Leher rib bulat dan panel olahraga diagonal.
    const leher=[];
    for(let i=0;i<=48;i++){const a=2*Math.PI*i/48;leher.push([.16*Math.cos(a),.675,.13*Math.sin(a)]);}
    garis(hoodie,leher,.022,mat.garis);
    garis(hoodie,[[-.29,.24,.13],[-.12,.30,.22],[.12,.39,.21],[.31,.49,.12]],.025,mat.garis);
    garis(hoodie,[[-.28,.18,.14],[-.10,.24,.22],[.12,.33,.21],[.30,.43,.13]],.009,mat.aksen);
  }
  if(potongan==='hoodie'){
    kotak(hoodie,.105,.105,.025,mat.ransel,-.245,.47,.193);
    kotak(hoodie,.065,.025,.028,mat.aksen,-.245,.47,.21);
  }
  // Jahitan panel bahu dan garis saku memperjelas bentuk hoodie.
  for(const s of [-1,1]){
    garis(hoodie,[[s*.18,.70,.12],[s*.30,.63,.15],[s*.36,.54,.12]],.009,mat.garis);
  }
  const tali=[];
  for(const s of [-1,1]){
    if(potongan==='hoodie') garis(hoodie,[[s*.20,.19,.256],[s*.16,.15,.263],[s*.13,.07,.262]],.008,mat.garis);
    if(potongan!=='hoodie') continue;
    const akarTali=grup(hoodie);
    akarTali.position.set(s*.11,.71,.17);
    let induk=akarTali;const ruas=[];
    for(let j=0;j<3;j++){
      const ruasBaru=grup(induk);
      const dz=[.075,.025,.005][j];
      if(j)ruasBaru.position.set(0,-.095,[.075,.025][j-1]);
      ruas.push(ruasBaru);
      garis(ruasBaru,[[0,0,0],[0,-.05,dz*.5],[0,-.095,dz]],.014,mat.aksen);
      induk=ruasBaru;
    }
    bola(induk,.027,mat.ransel,0,-.098,.005);
    tali.push(ruas);
  }
  // Tudung terbuka di muka.
  const p=[],ind=[],N=48,R=20;
  for(let i=0;i<=R;i++)for(let j=0;j<N;j++){
    const t=.92+(Math.PI-.92)*i/R,a=2*Math.PI*j/N;
    p.push(.39*Math.sin(t)*Math.cos(a),.41*Math.sin(t)*Math.sin(a),.39*Math.cos(t)-.012);
  }
  for(let i=0;i<R;i++)for(let j=0;j<N;j++){
    const a=i*N+j,b=i*N+(j+1)%N;ind.push(a,a+N,b,b,a+N,b+N);
  }
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setIndex(ind);g.computeVertexNormals();
  g.userData={polos:true,tepi:true};
  bagian(tudung,g,mat.jaket,0,0,0);
  const rim=[],band=[];
  for(let i=0;i<=48;i++){
    const a=2*Math.PI*i/48;
    rim.push([.39*Math.sin(.92)*Math.cos(a),.41*Math.sin(.92)*Math.sin(a),.39*Math.cos(.92)-.012]);
  }
  for(let i=0;i<=24;i++){const a=Math.PI*i/24;band.push([.407*Math.cos(a),.43*Math.sin(a),-.025]);}
  garis(tudung,rim,.028,mat.garis);garis(tudung,band,.045,mat.ransel);
  for(const s of [-1,1]){
    bola(tudung,.095,mat.ransel,s*.40,0,-.02).scale.set(.75,1.35,1);
    bola(tudung,.065,mat.aksen,s*.451,0,-.02).scale.set(.45,1.25,1);
  }
  tudung.visible=potongan==='hoodie';
  if(potongan!=='hoodie'){
    pakaian.splice(pakaian.indexOf(tudung),1);
  }
  akar.userData.neon2027={pakaian,dasar,torso:hoodie,hood:tudung};
  akar.userData.perbaruiTaliNeon=(w,gerak)=>{
    const kuat=gerak==='lari'?1:gerak==='jalan'?.55:.12;
    for(let s=0;s<tali.length;s++)for(let j=0;j<3;j++){
      tali[s][j].rotation.x=kuat*.045*Math.sin(w*8-j*.65+s*.4);
      tali[s][j].rotation.z=kuat*.035*Math.sin(w*6-j*.7+s*.7);
    }
  };
}
