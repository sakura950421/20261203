
import * as THREE from "three";

// ==================================================
// 01｜基本設定
// ==================================================

const $ = id => document.getElementById(id);
const V = (x=0,y=0,z=0) => new THREE.Vector3(x,y,z);
const clamp = (v,a,b) => Math.max(a,Math.min(b,v));
const lerp = (a,b,t) => a+(b-a)*t;
const rad = d => d*Math.PI/180;
const smooth = t => {
  t=clamp(t,0,1);
  return t*t*(3-2*t);
};

const C = {
  grass:0x94cb70,
  grassLight:0xb5da87,
  grassDark:0x76ad5e,
  rock:0x858a91,
  rockDark:0x626c80,
  soil:0xb49b76,
  wood:0xa47a50,
  darkWood:0x74543e,
  cream:0xffe8be,
  white:0xfffaf0,
  roof:0xc97c59,
  water:0x76c9d8,
  leaf:0x62ae70,
  leafLight:0x8bc779,
  glass:0x80b6c7,
  pink:0xefb5c4,
  path:0xe8d1a2
};

const SAVE_KEY="cat_fantasy_history_v5";
const DAY_SECONDS=300;
const PRICE=2;

let currentIsland=0;
let points=0;
let gameTime=480;
let autoTime=true;
let started=false;
let activeModal=null;

let viewSize=39;
let cameraAngle=42;
let cameraYaw=38;
let overview=false;

let profile={
  name:"",
  hair:"short",
  bottom:"shorts",
  clothes:C.white,
  bag:null,
  pet:null
};

let owned=new Set();
let captured=new Set();
let rewarded=new Set();
let visited=new Set();
let notes=new Set();
let discovered=new Set();
let quizStatus=Array(7).fill(null);

let player=null;
let pet=null;
let target=null;
let transition=null;
let portalCooldown=0;
let quizInside=false;
let quizToken=0;

const islands=[];
const waterfalls=[];
const clouds=[];
const waterLines=[];
const glowingWindows=[];
const lanterns=[];

// ==================================================
// 02｜歷史資料
// ==================================================

const eras=[
{
  name:"史前與原住民族",
  short:"史前",
  year:"1624年以前",
  shop:"部落工藝屋",
  npc:"部落工藝師",
  hint:"在文字記錄出現以前，人們已經在臺灣生活。遺址中的陶器、石器與其他文物，留下了當時生活的線索。",
  question:"研究臺灣史前文化的重要資料是什麼？",
  options:["現代報紙","考古遺址與文物","火車時刻表","網路新聞"],
  answer:1,
  explanation:"考古遺址與出土文物，是研究缺乏文字記錄的史前文化的重要資料。",
  features:[
    ["傳統家屋","臺灣原住民族的家屋形式十分多元，會依各族文化、環境及材料而有所不同。"],
    ["陶器與石器","考古出土的陶器與石器，可以幫助研究者理解史前人類的生活。"],
    ["農作區","臺灣部分史前文化已有農耕活動，不同地區也有各自的生計方式。"]
  ]
},
{
  name:"荷西時期",
  short:"荷西",
  year:"1624－1662",
  shop:"熱蘭遮商館",
  npc:"港口商人",
  hint:"十七世紀，歐洲商人來到臺灣。荷蘭人在南部建立據點，西班牙人曾在北部活動，港口成為重要貿易場所。",
  question:"熱蘭遮城主要由哪一國建立？",
  options:["日本","英國","荷蘭","葡萄牙"],
  answer:2,
  explanation:"荷蘭人於1624年開始在大員建立據點，熱蘭遮城是其重要堡壘。",
  features:[
    ["熱蘭遮城","荷蘭東印度公司在大員建立的重要軍事與貿易據點。"],
    ["貿易帆船","十七世紀的海上貿易，使臺灣與東亞及其他地區產生更多商業往來。"],
    ["港口貨箱","鹿皮、糖等商品曾是荷蘭統治時期的重要貿易品。"]
  ]
},
{
  name:"明鄭時期",
  short:"明鄭",
  year:"1662－1683",
  shop:"府城書院",
  npc:"府城讀書人",
  hint:"十七世紀中葉，一支軍隊來到臺灣，結束荷蘭在臺灣的統治。之後建立行政制度，並推動農業與教育。",
  question:"誰於1662年結束荷蘭在臺灣的統治？",
  options:["鄭成功","劉銘傳","沈葆楨","施琅"],
  answer:0,
  explanation:"鄭成功於1662年迫使荷蘭守軍投降，建立明鄭政權。",
  features:[
    ["府城書院","明鄭時期重視儒學教育，臺南孔廟於1665年開始興建。"],
    ["屯墾農田","明鄭政權透過屯墾等方式發展農業，以支應軍民生活。"],
    ["傳統庭園","此處為遊戲中的傳統庭園意象，並非特定史蹟的精確復原。"]
  ]
},
{
  name:"清領時期",
  short:"清領",
  year:"1683－1895",
  shop:"大稻埕茶行",
  npc:"茶葉商人",
  hint:"十九世紀臺灣開港通商後，北部丘陵種植的作物經過加工，成為海外市場喜愛的飲品。",
  question:"清領後期臺灣的重要出口商品之一是什麼？",
  options:["晶片","汽車","智慧型手機","茶葉"],
  answer:3,
  explanation:"茶葉、糖與樟腦是清領後期臺灣的重要出口商品。",
  features:[
    ["大稻埕茶行","十九世紀後期，大稻埕逐漸成為臺灣重要的茶葉加工及貿易中心。"],
    ["茶園","臺灣北部丘陵適合部分茶樹品種生長，茶葉產業逐漸發展。"],
    ["傳統街屋","街屋兼具商業與居住用途，是臺灣傳統市街的重要建築形式。"]
  ]
},
{
  name:"日治時期",
  short:"日治",
  year:"1895－1945",
  shop:"木造火車站",
  npc:"車站站務員",
  hint:"日治時期，臺灣交通建設逐步發展。南北鐵路在二十世紀初完成串聯，使人員與貨物運輸更加便利。",
  question:"臺灣西部縱貫鐵路於哪一年全線通車？",
  options:["1895年","1908年","1945年","1987年"],
  answer:1,
  explanation:"1908年臺灣西部縱貫鐵路全線通車。",
  features:[
    ["木造車站","日治時期興建了許多鐵路設施，部分木造車站保存至今。"],
    ["縱貫鐵路","1908年西部縱貫鐵路全線通車，促進交通與貨物流通。"],
    ["日式宿舍","日治時期留下許多日式木造住宅與公共建築。"]
  ]
},
{
  name:"戰後臺灣",
  short:"戰後",
  year:"1945－1987",
  shop:"懷舊柑仔店",
  npc:"街坊居民",
  hint:"戰後初期，臺灣面臨物價、行政管理與社會矛盾等問題。1947年，查緝私菸事件引發抗議，隨後發生嚴重政治與社會衝突。",
  question:"1947年發生的重要歷史事件是什麼？",
  options:["牡丹社事件","霧社事件","二二八事件","解嚴"],
  answer:2,
  explanation:"二二八事件發生於1947年，對臺灣政治與社會發展造成深遠影響。",
  features:[
    ["懷舊柑仔店","傳統雜貨店曾是臺灣街坊居民購買日用品與交流的重要場所。"],
    ["復古民宅","戰後臺灣的住宅形式隨人口、經濟與都市發展而逐漸改變。"],
    ["街道與交通","戰後經濟發展帶動交通工具與都市生活方式的變化。"]
  ]
},
{
  name:"民主化與現代臺灣",
  short:"現代",
  year:"1987年至今",
  shop:"城市生活館",
  npc:"城市導覽員",
  hint:"1987年解嚴後，臺灣逐步推動民主改革，人民開始能以直接投票的方式選出總統。",
  question:"臺灣第一次總統直接民選是哪一年？",
  options:["1945年","1979年","1987年","1996年"],
  answer:3,
  explanation:"1996年臺灣舉行第一次總統直接民選。",
  features:[
    ["城市高樓","臺北101於2004年正式開幕，成為臺灣具有代表性的現代建築。"],
    ["民主廣場","公共空間可以提供人民集會、表達意見及參與公共事務的場所。"],
    ["城市公園","現代都市透過公園與公共綠地提供休憩及社交空間。"]
  ]
}
];

// ==================================================
// 03｜21種造型
// ==================================================

const products=[
  [0,"hair","森林束髮","tied"],
  [0,"clothes","大地色服裝",0xd2b48a],
  [0,"bag","編織小包",0xc6a36b],

  [1,"hair","栗色短髮","chestnut"],
  [1,"clothes","海港藍服裝",0x8dbbd9],
  [1,"pet","薰衣草星星貓",0xbba0e3],

  [2,"hair","俐落馬尾","ponytail"],
  [2,"clothes","竹葉綠服裝",0x9fc77f],
  [2,"bag","竹編背包",0xdac18e],

  [3,"hair","雙辮造型","braids"],
  [3,"clothes","奶茶色服裝",0xd9bf9d],
  [3,"bag","茶葉小包",0x8eaf70],

  [4,"hair","日系中長髮","medium"],
  [4,"clothes","天空藍服裝",0x9dbddf],
  [4,"bag","復古皮書包",0xb58059],

  [5,"hair","丸子頭","bun"],
  [5,"clothes","草莓牛奶服裝",0xe7b0ba],
  [5,"pet","薄荷星星貓",0x9de0c4],

  [6,"clothes","奶油色服裝",0xf4dfa1],
  [6,"bag","雲朵背包",0xf5f5ef],
  [6,"pet","草莓星星貓",0xf2a6c4]
].map((a,id)=>({
  id,island:a[0],type:a[1],name:a[2],value:a[3]
}));

// ==================================================
// 04｜HTML介面
// ==================================================

document.body.innerHTML=`
<div id="world"></div>
<div id="hud"></div>
<div id="effects"></div>

<div id="info" class="glass">
  <h3>🐾 貓咪時光島</h3>
  <p id="playerName"></p>
  <hr style="border:0;border-top:1px solid #e5dfd2">
  <p id="eraName"></p>
  <p id="pointText"></p>
  <p id="catText"></p>
  <p id="quizText"></p>
  <p id="progressText"></p>
  <p id="discoverText"></p>
  <div class="buttons">
    <button id="bagBtn">🎒 背包</button>
    <button id="stampBtn">集點卡</button>
    <button id="noteBtn">歷史圖鑑</button>
    <button id="overviewBtn">群島視野</button>
    <button id="resetCamera">重設視角</button>
  </div>
</div>

<div id="clockPanel" class="glass">
  <div id="clock">08:00</div>
  <p id="dayText"></p>
  <input id="timeRange" type="range" min="0" max="1439">
  <div class="buttons">
    <button data-time="330">🌅 黎明</button>
    <button data-time="720">☀ 白天</button>
    <button data-time="1080">🌇 黃昏</button>
    <button data-time="1320">☾ 夜晚</button>
    <button id="autoBtn">自動循環</button>
  </div>
</div>

<div id="timeline" class="glass">
  <div class="timelineTitle">臺灣歷史旅行</div>
  <div id="timelineTrack"></div>
</div>

<div id="controls">
  WASD／方向鍵移動 · E 互動 · 點擊地面移動
  <br>
  左鍵拖曳旋轉 · 游標上下調整俯視角 · 滾輪縮放
</div>

<div id="toast"></div>

<div id="startModal" class="modal">
  <div class="panel">
    <h1>貓咪時光島</h1>
    <p>在七座童話島嶼中，尋找臺灣的歷史記憶。</p>
    <div class="split">
      <div>
        <div class="field">
          <label>旅人名稱</label>
          <input id="nameInput" maxlength="16" placeholder="你的名字">
        </div>
        <div class="field">
          <label>初始髮型</label>
          <select id="hairInput">
            <option value="short">短髮</option>
            <option value="long">長髮</option>
          </select>
        </div>
        <div class="field">
          <label>初始下身</label>
          <select id="bottomInput">
            <option value="shorts">白色短褲</option>
            <option value="skirt">白色裙子</option>
          </select>
        </div>
        <div class="buttons">
          <button id="startBtn" class="primary">開始旅行</button>
          <button id="continueBtn">繼續旅行</button>
        </div>
      </div>
      <div>
        <div id="startPreview" class="preview"></div>
        <p class="muted">拖曳人物可以360度旋轉</p>
      </div>
    </div>
  </div>
</div>

<div id="quizModal" class="modal">
  <div class="panel" style="max-width:560px">
    <button class="close" data-close>✕</button>
    <h2 id="quizTitle"></h2>
    <div id="quizContent"></div>
  </div>
</div>

<div id="storyModal" class="modal">
  <div class="panel" style="max-width:520px">
    <button class="close" data-close>✕</button>
    <h2 id="storyTitle"></h2>
    <p id="storyContent" style="line-height:2"></p>
  </div>
</div>

<div id="wardrobeModal" class="modal">
  <div class="panel">
    <button class="close" data-close>✕</button>
    <h2 id="wardrobeTitle"></h2>
    <p id="wardrobePoints"></p>
    <div class="split">
      <div>
        <div class="buttons">
          <button data-type="hair">髮型</button>
          <button data-type="clothes">衣服</button>
          <button data-type="bag">背包</button>
          <button data-type="pet">寵物</button>
          <button data-type="bottom">下身</button>
        </div>
        <div id="items"></div>
      </div>
      <div>
        <div id="wardrobePreview" class="preview"></div>
        <p id="selectedName"></p>
        <button id="equipBtn" class="primary" disabled>選擇造型</button>
      </div>
    </div>
  </div>
</div>

<div id="stampModal" class="modal">
  <div class="panel">
    <button class="close" data-close>✕</button>
    <h2>貓咪集點卡</h2>
    <div id="stampContent"></div>
  </div>
</div>

<div id="noteModal" class="modal">
  <div class="panel">
    <button class="close" data-close>✕</button>
    <h2>歷史旅行圖鑑</h2>
    <div id="noteContent"></div>
  </div>
</div>
`;

// ==================================================
// 05｜Three.js場景
// ==================================================

const scene=new THREE.Scene();
scene.background=new THREE.Color(0xbfe4ee);
scene.fog=new THREE.Fog(0xbfe4ee,130,300);

const renderer=new THREE.WebGLRenderer({
  antialias:true
});

renderer.setSize(innerWidth,innerHeight);
renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));
renderer.shadowMap.enabled=true;
renderer.shadowMap.type=THREE.PCFSoftShadowMap;
renderer.outputColorSpace=THREE.SRGBColorSpace;
renderer.toneMapping=THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure=1.15;

$("world").appendChild(renderer.domElement);

const camera=new THREE.PerspectiveCamera(
  36,innerWidth/innerHeight,.1,500
);

const focus=V();

const ambient=new THREE.HemisphereLight(
  0xfff7e5,0x9cb8bc,2.4
);

scene.add(ambient);

const sun=new THREE.DirectionalLight(0xffefd0,3);
sun.castShadow=true;
sun.shadow.mapSize.set(2048,2048);
sun.shadow.camera.left=-22;
sun.shadow.camera.right=22;
sun.shadow.camera.top=22;
sun.shadow.camera.bottom=-22;
sun.shadow.camera.far=100;
sun.shadow.normalBias=.035;
sun.shadow.bias=-.0001;

scene.add(sun);
scene.add(sun.target);

const sea=new THREE.Mesh(
  new THREE.PlaneGeometry(1000,1000),
  new THREE.MeshStandardMaterial({
    color:C.water,
    roughness:.65,
    metalness:.05
  })
);

sea.rotation.x=-Math.PI/2;
sea.position.y=-9;
sea.receiveShadow=true;
scene.add(sea);

// ==================================================
// 06｜基本建模工具
// ==================================================

const materialCache=new Map();

function mat(color){
  if(!materialCache.has(color)){
    materialCache.set(color,
      new THREE.MeshStandardMaterial({
        color,
        roughness:.85
      })
    );
  }
  return materialCache.get(color);
}

function group(parent,x=0,y=0,z=0){
  const g=new THREE.Group();
  g.position.set(x,y,z);
  if(parent)parent.add(g);
  return g;
}

function mesh(g,geo,color,x=0,y=0,z=0){
  const m=new THREE.Mesh(geo,mat(color));
  m.position.set(x,y,z);
  m.castShadow=true;
  m.receiveShadow=true;
  g.add(m);
  return m;
}

function box(g,w,h,d,x,y,z,color){
  return mesh(g,new THREE.BoxGeometry(w,h,d),color,x,y,z);
}

function ball(g,r,x,y,z,color,sx=1,sy=1,sz=1){
  const m=mesh(g,new THREE.SphereGeometry(r,20,14),color,x,y,z);
  m.scale.set(sx,sy,sz);
  return m;
}

function rock(g,r,x,y,z,color,sx=1,sy=1,sz=1){
  const m=mesh(g,new THREE.IcosahedronGeometry(r,0),color,x,y,z);
  m.scale.set(sx,sy,sz);
  m.rotation.y=Math.random()*6.28;
  return m;
}

function cylinder(g,rt,rb,h,x,y,z,color,n=16){
  return mesh(g,new THREE.CylinderGeometry(rt,rb,h,n),color,x,y,z);
}

function capsule(g,r,len,x,y,z,color){
  return mesh(g,new THREE.CapsuleGeometry(r,len,6,14),color,x,y,z);
}

function tube(g,points,r,color){
  const curve=new THREE.CatmullRomCurve3(points);
  return mesh(g,new THREE.TubeGeometry(curve,24,r,8,false),color);
}

function dispose(obj){
  if(!obj)return;
  obj.traverse(o=>{
    if(o.geometry)o.geometry.dispose();
    if(o.userData.privateMaterial){
      if(o.material.map)o.material.map.dispose();
      o.material.dispose();
    }
  });
  obj.removeFromParent();
}

function textSign(g,text,x,y,z,w=2.3,h=.6){
  const c=document.createElement("canvas");
  c.width=512;
  c.height=128;
  const ctx=c.getContext("2d");

  ctx.fillStyle="#fff0cf";
  ctx.fillRect(0,0,512,128);
  ctx.strokeStyle="#a17a52";
  ctx.lineWidth=12;
  ctx.strokeRect(6,6,500,116);
  ctx.fillStyle="#72543d";
  ctx.font="bold 55px Microsoft JhengHei";
  ctx.textAlign="center";
  ctx.textBaseline="middle";
  ctx.fillText(text,256,64,470);

  const texture=new THREE.CanvasTexture(c);
  texture.colorSpace=THREE.SRGBColorSpace;

  const m=new THREE.Mesh(
    new THREE.PlaneGeometry(w,h),
    new THREE.MeshBasicMaterial({
      map:texture,
      side:THREE.DoubleSide
    })
  );

  m.userData.privateMaterial=true;
  m.position.set(x,y,z);
  g.add(m);
  return m;
}

function rng(seed){
  let s=seed>>>0;
  return ()=>{
    s=(1664525*s+1013904223)>>>0;
    return s/4294967296;
  };
}

// ==================================================
// 07｜群島位置
// ==================================================

// 每座島的世界座標、海拔、半徑不同
const islandLayouts=[
  [-29,1,22,13.4,11.5],
  [3,2,29,14,11.8],
  [31,4,10,12.8,13],
  [13,2,-20,14.5,12],
  [-20,4,-17,14.2,12.5],
  [-42,0,-43,12.8,11.7],
  [4,6,-53,15,13]
];

function insidePolygon(x,z,poly){
  let inside=false;

  for(let i=0,j=poly.length-1;i<poly.length;j=i++){
    const a=poly[i],b=poly[j];

    if(
      (a.z>z)!==(b.z>z) &&
      x<(b.x-a.x)*(z-a.z)/(b.z-a.z)+a.x
    ){
      inside=!inside;
    }
  }
  return inside;
}

function makeOutline(rx,rz,seed){
  const random=rng(seed);
  const poly=[];

  for(let i=0;i<20;i++){
    const a=i/20*Math.PI*2;
    const r=.91+random()*.16;
    poly.push({
      x:Math.cos(a)*rx*r,
      z:Math.sin(a)*rz*r
    });
  }
  return poly;
}

// ==================================================
// 08｜立體島嶼與岩石斷崖
// ==================================================

function makeIslandLand(island){
  const g=island.g;
  const poly=island.poly;
  const n=poly.length;

  // 草地頂面
  const shape=new THREE.Shape();
  poly.forEach((p,i)=>{
    if(i===0)shape.moveTo(p.x,-p.z);
    else shape.lineTo(p.x,-p.z);
  });
  shape.closePath();

  const top=mesh(
    g,new THREE.ShapeGeometry(shape),
    island.index%2?0xa4cf79:0x98c977
  );

  top.rotation.x=-Math.PI/2;
  top.position.y=.015;

  // 岩層由數圈不同高度的輪廓組成
  const layers=[
    {y:0,scale:1,color:0x8cb96c},
    {y:-.45,scale:1.02,color:0xb8a07c},
    {y:-1.7,scale:.96,color:0x9a9290},
    {y:-3.4,scale:.82,color:0x85899a},
    {y:-5.4,scale:.53,color:0x69758a},
    {y:-6.5,scale:.16,color:0x59687e}
  ];

  const positions=[];
  const colors=[];

  function addTriangle(a,b,c,color){
    positions.push(...a,...b,...c);
    const col=new THREE.Color(color);
    for(let k=0;k<3;k++)colors.push(col.r,col.g,col.b);
  }

  function vertex(p,l){
    return [p.x*l.scale,l.y,p.z*l.scale];
  }

  for(let l=0;l<layers.length-1;l++){
    for(let i=0;i<n;i++){
      const j=(i+1)%n;
      const a=vertex(poly[i],layers[l]);
      const b=vertex(poly[j],layers[l]);
      const c=vertex(poly[j],layers[l+1]);
      const d=vertex(poly[i],layers[l+1]);

      const col=new THREE.Color(layers[l].color);
      col.multiplyScalar(.92+(i%4)*.035);

      addTriangle(a,c,b,col);
      addTriangle(a,d,c,col);
    }
  }

  for(let i=0;i<n;i++){
    const l=layers[layers.length-1];
    addTriangle(
      vertex(poly[i],l),
      vertex(poly[(i+1)%n],l),
      [0,l.y,0],
      l.color
    );
  }

  const geo=new THREE.BufferGeometry();
  geo.setAttribute("position",
    new THREE.Float32BufferAttribute(positions,3));
  geo.setAttribute("color",
    new THREE.Float32BufferAttribute(colors,3));
  geo.computeVertexNormals();

  const cliff=new THREE.Mesh(
    geo,
    new THREE.MeshStandardMaterial({
      vertexColors:true,
      roughness:1,
      flatShading:true,
      side:THREE.DoubleSide
    })
  );

  cliff.castShadow=true;
  cliff.receiveShadow=true;
  g.add(cliff);

  // 邊緣的小草與岩石
  poly.forEach((p,i)=>{
    rock(g,.65,p.x*.95,-.1,p.z*.95,
      i%2?C.grassDark:C.grassLight,1.6,.65,1);

    if(i%3===0){
      rock(g,1.2,p.x*.88,-2.1,p.z*.88,
        C.rock,1.1,1.5,.9);
    }
  });
}

// ==================================================
// 09｜地形、花草與自然景觀
// ==================================================

function tree(g,x,z,s=1,type="round"){
  const t=group(g,x,0,z);
  t.scale.setScalar(s);

  cylinder(t,.12,.22,1.5,0,.75,0,C.wood,9);

  if(type==="pine"){
    for(let i=0;i<3;i++){
      mesh(t,new THREE.ConeGeometry(
        1.05-i*.22,1.5,9
      ),i%2?C.leafLight:C.leaf,0,1.3+i*.65,0);
    }
  }else{
    const col=type==="pink"?0xe7a8bd:C.leaf;
    const light=type==="pink"?0xf4c5d1:C.leafLight;

    ball(t,1.05,0,2.05,0,col,1,.85,.9);
    ball(t,.76,.65,1.8,.05,light);
    ball(t,.73,-.6,1.75,.12,col);
    ball(t,.65,.15,2.7,-.1,light);
  }

  return t;
}

function bush(g,x,z,s=1,color=C.leafLight){
  const b=group(g,x,0,z);
  b.scale.setScalar(s);
  ball(b,.42,0,.3,0,color);
  ball(b,.3,.35,.23,0,color);
  ball(b,.3,-.35,.23,0,color);
  return b;
}

function flower(g,x,z,color){
  cylinder(g,.025,.035,.24,x,.12,z,C.grassDark,6);
  for(let i=0;i<5;i++){
    const a=i/5*Math.PI*2;
    ball(g,.075,x+Math.cos(a)*.075,.27,
      z+Math.sin(a)*.075,color,1,.55,1);
  }
  ball(g,.06,x,.3,z,0xffdb7e);
}

function grassTuft(g,x,z){
  for(let i=0;i<3;i++){
    const a=mesh(g,new THREE.ConeGeometry(.09,.32,3),
      C.grassDark,x+(i-1)*.09,.15,z);
    a.rotation.z=(i-1)*.25;
  }
}

function pond(g,x,z,rx=2,rz=1.4){
  ball(g,1,x,.035,z,0x77bfcf,rx,.07,rz);

  for(let i=0;i<9;i++){
    const a=i/9*Math.PI*2;
    rock(g,.35,x+Math.cos(a)*rx,.1,
      z+Math.sin(a)*rz,0xb7b6a6,1.3,.65,1);
  }

  for(let i=0;i<3;i++){
    const px=x-.7+i*.6;
    ball(g,.23,px,.12,z+.2,0x80b85e,1,.08,1);
    if(i===1)ball(g,.12,px,.2,z+.2,0xf4bdcf);
  }
}

function curvedPath(g,coords,width=1.5){
  const curve=new THREE.CatmullRomCurve3(
    coords.map(p=>V(p[0],.04,p[1]))
  );

  const pos=[];
  const index=[];
  const count=45;

  for(let i=0;i<=count;i++){
    const t=i/count;
    const p=curve.getPoint(t);
    const d=curve.getTangent(t);
    const nx=-d.z*width/2;
    const nz=d.x*width/2;

    pos.push(
      p.x+nx,p.y,p.z+nz,
      p.x-nx,p.y,p.z-nz
    );

    if(i<count){
      const k=i*2;
      index.push(k,k+1,k+2,k+1,k+3,k+2);
    }
  }

  const geo=new THREE.BufferGeometry();
  geo.setAttribute("position",
    new THREE.Float32BufferAttribute(pos,3));
  geo.setIndex(index);
  geo.computeVertexNormals();

  const m=new THREE.Mesh(
    geo,new THREE.MeshStandardMaterial({
      color:C.path,
      side:THREE.DoubleSide,
      roughness:1
    })
  );

  m.receiveShadow=true;
  m.userData.privateMaterial=true;
  g.add(m);
}

function bench(g,x,z,rot=0){
  const b=group(g,x,0,z);
  b.rotation.y=rot;

  for(let i=0;i<3;i++){
    box(b,1.6,.1,.17,0,.55,-.18+i*.18,C.wood);
    box(b,1.6,.13,.1,0,.8+i*.15,-.33,C.wood);
  }

  for(const s of [-1,1]){
    box(b,.12,.55,.45,s*.6,.275,0,C.darkWood);
    box(b,.1,.8,.1,s*.6,.65,-.33,C.darkWood);
  }
}

function fence(g,x,z,length,rotation=0){
  const f=group(g,x,0,z);
  f.rotation.y=rotation;

  for(let i=0;i<=length;i++){
    box(f,.13,.85,.13,i-length/2,.425,0,C.wood);
  }

  for(const y of [.3,.65]){
    box(f,length,.11,.1,0,y,0,C.wood);
  }
}

function lamp(g,x,z){
  cylinder(g,.065,.11,2.1,x,1.05,z,C.darkWood,8);

  const l=box(g,.38,.48,.38,x,2.22,z,0xffd998);
  l.material=new THREE.MeshStandardMaterial({
    color:0xffd998,
    emissive:0xffbb55,
    emissiveIntensity:.1
  });
  l.userData.privateMaterial=true;
  lanterns.push(l);

  box(g,.48,.13,.48,x,2.52,z,C.darkWood);
  box(g,.42,.12,.42,x,1.93,z,C.darkWood);
}

function flowerPot(g,x,z){
  cylinder(g,.27,.2,.4,x,.2,z,0xc38b64);
  ball(g,.34,x,.65,z,C.leafLight);
  ball(g,.18,x+.2,.8,z,0xe8b0b9);
}

function crate(g,x,z,y=0){
  box(g,.7,.7,.7,x,y+.35,z,0xc39a68);

  for(const s of [-1,1]){
    box(g,.08,.72,.72,x+s*.31,y+.35,z,C.wood);
    box(g,.72,.08,.72,x,y+.35+s*.31,z,C.wood);
  }
}

// ==================================================
// 10｜瀑布、雲朵與裝飾木橋
// ==================================================

function waterfall(island,x,z){
  const g=island.g;
  const len=island.g.position.y+8.5;

  const water=box(g,1.25,len,.18,
    x,-len/2+.05,z,0x9ce7ed);

  water.material=new THREE.MeshStandardMaterial({
    color:0xa3e7ee,
    transparent:true,
    opacity:.78,
    roughness:.25
  });

  water.userData.privateMaterial=true;

  const strips=[];

  for(let i=0;i<5;i++){
    const s=box(g,.09,1.3,.2,
      x-.48+i*.24,-i*1.2,z+.03,0xe6fcff);
    strips.push(s);
  }

  waterfalls.push({strips,len});

  const foam=group(g,x,-len,z);

  for(let i=0;i<6;i++){
    ball(foam,.38,
      Math.cos(i)*.7,0,Math.sin(i)*.4,
      0xe5faff,1,.22,1);
  }
}

function makeCloud(x,y,z,s){
  const g=group(scene,x,y,z);
  g.scale.setScalar(s);

  ball(g,1.3,0,0,0,0xfffaf0,1.4,.65,.8);
  ball(g,.95,-1,.1,0,0xfffaf0,1,.7,1);
  ball(g,1.1,.5,.45,0,0xfffaf0);
  ball(g,.8,1.5,0,0,0xfffaf0);

  g.traverse(o=>{
    if(o.isMesh){
      o.castShadow=false;
      o.receiveShadow=false;
    }
  });

  clouds.push({g,x,z,phase:Math.random()*6.28});
}

function decorativeBridge(island,x,z,rot){
  const b=group(island.g,x,0,z);
  b.rotation.y=rot;

  // 只作為島內的景觀木橋
  // 不連接其他歷史時代
  const length=4.5;

  for(let i=0;i<13;i++){
    const u=i/12;
    const px=-length/2+u*length;
    const y=Math.sin(u*Math.PI)*.65;

    const plank=box(b,.36,.14,1.7,
      px,y+.1,0,C.wood);

    plank.rotation.z=Math.atan(
      Math.cos(u*Math.PI)*.65*Math.PI/length
    );

    if(i%3===0){
      for(const s of [-1,1]){
        box(b,.12,.85,.12,px,y+.52,s*.82,C.darkWood);
      }
    }
  }

  for(const s of [-1,1]){
    const pts=[];
    for(let i=0;i<=12;i++){
      const u=i/12;
      pts.push(V(
        -length/2+u*length,
        Math.sin(u*Math.PI)*.65+.9,
        s*.82
      ));
    }
    tube(b,pts,.065,C.darkWood);
  }

  island.blocks.push({
    x,z,r:2.5
  });
}

// ==================================================
// 11｜建築細節
// ==================================================

function windowFrame(g,x,y,z,w=.7,h=.85){
  box(g,w+.15,h+.15,.12,x,y,z,C.darkWood);

  const p=box(g,w,h,.14,x,y,z+.05,C.glass);

  p.material=new THREE.MeshStandardMaterial({
    color:C.glass,
    emissive:0xffc77a,
    emissiveIntensity:0
  });

  p.userData.privateMaterial=true;
  glowingWindows.push(p);

  box(g,.06,h,.18,x,y,z+.12,C.wood);
  box(g,w,.06,.18,x,y,z+.12,C.wood);
  box(g,w+.2,.1,.25,x,y-h/2-.07,z+.1,C.cream);
}

function door(g,x,y,z,w=.9,h=1.7){
  box(g,w+.18,h+.15,.15,x,y,z,C.darkWood);
  box(g,w,h,.17,x,y,z+.05,C.wood);
  box(g,w*.7,h*.42,.18,x,y+.3,z+.1,C.glass);
  box(g,.055,h*.42,.2,x,y+.3,z+.14,C.darkWood);
  ball(g,.045,x+w*.32,y-.15,z+.16,0xe8c47d);
}

function roof(g,w,d,y,color=C.roof,rise=1.1){
  const half=w/2;
  const length=Math.hypot(half,rise);
  const a=Math.atan2(rise,half);

  for(const s of [-1,1]){
    const r=group(g,s*half/2,y+rise/2,0);
    r.rotation.z=-s*a;

    box(r,length+.12,.18,d,0,0,0,color);

    const rows=Math.ceil(length/.42);
    const cols=Math.ceil(d/.48);

    for(let i=0;i<rows;i++){
      for(let j=0;j<cols;j++){
        const col=new THREE.Color(color);
        col.multiplyScalar(.95+((i+j)%3)*.035);

        box(r,length/rows+.02,.075,d/cols+.01,
          -length/2+(i+.5)*length/rows,
          .11,
          -d/2+(j+.5)*d/cols,
          col.getHex());
      }
    }
  }

  const ridge=cylinder(g,.13,.13,d+.12,
    0,y+rise+.12,0,color);

  ridge.rotation.x=Math.PI/2;
}

function awning(g,x,y,z,w=3,d=1.4){
  const a=group(g,x,y,z);
  a.rotation.x=.16;

  for(let i=0;i<8;i++){
    box(a,w/8+.01,.1,d,
      -w/2+(i+.5)*w/8,0,0,
      i%2?C.cream:0xe8bb7d);
  }

  for(const s of [-1,1]){
    box(g,.12,1.8,.12,
      x+s*(w/2-.1),y-.9,z+.5,C.wood);
  }
}

function cottage(g,x,z,w=3,d=3,color=C.cream,
  roofColor=C.roof,rot=0){

  const h=group(g,x,0,z);
  h.rotation.y=rot;

  box(h,w+.35,.3,d+.35,0,.15,0,0xd3c4a7);
  box(h,w,2.4,d,0,1.5,0,color);

  roof(h,w+.65,d+.6,2.7,roofColor,.9);
  door(h,0,1.15,d/2+.03,.8,1.6);

  windowFrame(h,-w*.3,1.7,d/2+.04,.6,.7);
  windowFrame(h,w*.3,1.7,d/2+.04,.6,.7);

  return h;
}

// ==================================================
// 12｜七座島的主要建築
// ==================================================

function mainBuilding(index){
  const g=group(null);

  if(index===0){
    box(g,5.7,.45,4.6,0,.225,0,C.wood);
    box(g,4.7,2.5,3.6,0,1.7,0,0xd2b384);

    for(const x of [-2.2,2.2]){
      for(const z of [-1.7,1.7]){
        box(g,.24,2.8,.24,x,1.4,z,C.darkWood);
      }
    }

    roof(g,5.9,4.7,3,0xb9a06a,1.5);
    door(g,0,1.4,1.85);
    windowFrame(g,-1.4,1.9,1.85);
    windowFrame(g,1.4,1.9,1.85);

    for(let i=0;i<3;i++){
      box(g,1.8,.15,1.1-i*.2,
        0,.075+i*.15,2.5-i*.1,C.wood);
    }
  }

  if(index===1){
    box(g,6.3,.5,4.8,0,.25,0,0xd8c5a7);
    box(g,5.6,2.7,4,0,1.85,0,0xc37b60);

    for(const s of [-1,1]){
      box(g,1.5,3.8,1.6,s*2.6,2.15,1.6,0xc17a5f);
      box(g,1.75,.23,1.85,s*2.6,4.15,1.6,C.cream);

      for(let i=0;i<3;i++){
        box(g,.3,.5,.3,s*2.6-.55+i*.55,4.45,2.3,C.roof);
      }

      windowFrame(g,s*2.6,2.6,2.43,.45,.85);
    }

    for(let i=0;i<7;i++){
      box(g,.35,.5,.4,-1.8+i*.6,3.5,2,C.roof);
    }

    box(g,4,2.1,2.8,0,4.1,-.4,C.cream);
    roof(g,4.6,3.3,5.15,0xb77655,.9);
    door(g,0,1.5,2.05,1.25,2);
    windowFrame(g,-1.4,2,2.05);
    windowFrame(g,1.4,2,2.05);
  }

  if(index===2){
    box(g,6.4,.45,4.8,0,.225,0,0xd6c8ad);
    box(g,5,2.8,3.6,0,1.85,-.1,0xe5c48d);

    for(const x of [-2.3,-.8,.8,2.3]){
      cylinder(g,.13,.17,2.9,x,1.85,2.05,0xa9654d);
    }

    roof(g,6.5,5,3.25,0x657b70,1.2);

    for(const s of [-1,1]){
      tube(g,[
        V(-3.3,3.6,s*2.5),
        V(-2.6,3.25,s*2.5),
        V(0,3.25,s*2.5),
        V(2.6,3.25,s*2.5),
        V(3.3,3.6,s*2.5)
      ],.12,0x657b70);
    }

    door(g,0,1.4,1.75,1.2,1.9);
    windowFrame(g,-1.65,1.8,1.75);
    windowFrame(g,1.65,1.8,1.75);
  }

  if(index===3){
    box(g,5.7,.4,4.6,0,.2,0,0xd5c6a8);
    box(g,5,4.6,3.8,0,2.7,0,0xd7aa8a);

    for(const x of [-2.35,0,2.35]){
      box(g,.22,4.6,.25,x,2.7,1.96,C.cream);
    }

    for(const y of [2.7,4.8]){
      box(g,5.2,.24,.3,0,y,2,C.cream);
    }

    for(const x of [-1.5,0,1.5]){
      windowFrame(g,x,3.8,2,.8,1.2);
    }

    box(g,5.4,.3,4.2,0,5.15,0,0xb58d73);
    door(g,0,1.3,2);
    windowFrame(g,-1.5,1.5,2,1.1,1.2);
    windowFrame(g,1.5,1.5,2,1.1,1.2);
    awning(g,0,2.5,2.65,5.3,1.5);
  }

  if(index===4){
    box(g,7.3,.45,4.8,0,.225,0,0xe0d1b4);

    const h=group(g,-1.5,0,0);

    box(h,3.5,4.1,3.7,0,2.5,0,C.cream);
    roof(h,4.2,4.4,4.55,0xc77c55,1.3);
    door(h,0,1.45,1.9);
    windowFrame(h,0,3.65,1.9,.9,.85);
    awning(h,0,2.5,2.4,2.2,1);
    textSign(h,"駅",0,3.05,2.02,1.1,.75);

    const wing=group(g,1.95,0,-.2);

    box(wing,3.3,2.55,3.2,0,1.75,0,0xe4d0a7);
    box(wing,3.7,.25,3.6,0,3.15,0,C.wood);
    windowFrame(wing,0,1.9,1.65,1.25,1);
    awning(wing,0,2.85,2.2,3.5,1.6);
  }

  if(index===5){
    box(g,5.8,.4,4.5,0,.2,0,0xd7c7aa);
    box(g,5.1,3.1,3.8,0,1.95,0,0xe2c9a1);
    roof(g,5.8,4.5,3.5,0xa87965,.85);

    door(g,-1.6,1.35,1.98);
    windowFrame(g,.6,1.55,1.98,2.25,1.55);
    awning(g,0,2.8,2.7,5.4,1.6);

    for(let i=0;i<5;i++){
      box(g,.3,.45,.3,-.8+i*.4,.75,2.1,
        [0xc98d6b,0x9fc77f,0xe6c477][i%3]);
    }
  }

  if(index===6){
    box(g,6.4,.5,4.9,0,.25,0,0xd6d5c6);
    box(g,5.7,2.2,4.1,0,1.6,0,0xe1e9dd);

    for(let i=0;i<6;i++){
      const w=3.5-i*.32;

      box(g,w,1.1,w*.85,0,3.2+i*1.08,-.4,0x83b7b6);
      box(g,w+.25,.17,w*.85+.2,0,3.78+i*1.08,-.4,C.cream);

      for(let j=0;j<4;j++){
        box(g,.055,.9,.06,
          -w/2+(j+.5)*w/4,3.2+i*1.08,
          -.4+w*.85/2+.04,C.cream);
      }
    }

    cylinder(g,.05,.13,1.3,0,9.5,-.4,C.darkWood);
    door(g,0,1.35,2.12,1.3,1.9);
    windowFrame(g,-1.7,1.6,2.12,1.1,1.3);
    windowFrame(g,1.7,1.6,2.12,1.1,1.3);
  }

  textSign(g,eras[index].shop,0,
    index===6?2.6:index===3?5.45:3.05,
    index===4?2.5:2.5,3.2,.6);

  return g;
}

// ==================================================
// 13｜自然長髮曲面
// ==================================================

function makeHair(g,style){
  const color=style==="chestnut"?0x936547:0x554238;

  // 頭頂髮帽
  mesh(g,new THREE.SphereGeometry(
    .43,28,18,0,Math.PI*2,0,Math.PI*.58
  ),color,0,1.48,-.025);

  // 柔和的瀏海髮束
  for(let i=0;i<7;i++){
    const x=-.29+i*.095;

    const m=ball(g,.13,x,
      1.59-Math.abs(x)*.2,.31,
      color,.7,1.2,.52);

    m.rotation.z=(i-3)*.12;
  }

  const longStyles=["long","medium","tied","braids"];

  if(longStyles.includes(style)){
    const length=style==="medium"?.44:
      style==="tied"?.6:.85;

    // 連續的曲面後髮，不再使用橢圓球
    const rows=18;
    const cols=36;
    const pos=[];
    const idx=[];

    for(let r=0;r<=rows;r++){
      const t=r/rows;

      const y=1.55-length*t;
      const width=.39+.065*Math.sin(t*Math.PI)-.07*t;
      const depth=.39-.09*t;

      for(let c=0;c<=cols;c++){
        const a=Math.PI*.12+
          c/cols*Math.PI*1.76;

        const x=Math.sin(a)*width;
        const z=-Math.cos(a)*depth-.055;

        const wave=Math.sin(a*5)*.025*t*t;

        pos.push(
          x,
          y+wave,
          z-.08*t*t
        );

        if(r<rows&&c<cols){
          const k=r*(cols+1)+c;
          idx.push(
            k,k+1,k+cols+1,
            k+1,k+cols+2,k+cols+1
          );
        }
      }
    }

    // 改用背部半圓髮片，避免遮住臉部
    const backPos=[];
    const backIdx=[];

    for(let r=0;r<=rows;r++){
      const t=r/rows;
      const y=1.53-length*t;

      for(let c=0;c<=cols;c++){
        const a=-Math.PI*.57+
          c/cols*Math.PI*1.14;

        const width=.405+.045*Math.sin(t*Math.PI)-.045*t;

        backPos.push(
          Math.sin(a)*width,
          y+Math.sin(a*4)*.025*t*t,
          -Math.cos(a)*(.4-.07*t)-.055-.05*t
        );

        if(r<rows&&c<cols){
          const k=r*(cols+1)+c;
          backIdx.push(
            k,k+1,k+cols+1,
            k+1,k+cols+2,k+cols+1
          );
        }
      }
    }

    const geo=new THREE.BufferGeometry();
    geo.setAttribute("position",
      new THREE.Float32BufferAttribute(backPos,3));
    geo.setIndex(backIdx);
    geo.computeVertexNormals();

    const hair=new THREE.Mesh(
      geo,
      new THREE.MeshStandardMaterial({
        color,
        side:THREE.DoubleSide,
        roughness:.8
      })
    );

    hair.castShadow=true;
    hair.userData.privateMaterial=true;
    g.add(hair);

    // 兩側自然垂落的髮束
    for(const s of [-1,1]){
      tube(g,[
        V(s*.32,1.52,-.03),
        V(s*.39,1.3,-.04),
        V(s*.4,1.1,-.1),
        V(s*.32,1.53-length,-.16)
      ],.09,color);
    }

    // 髮尾圓滑收邊
    const hem=[];

    for(let i=0;i<=16;i++){
      const a=-Math.PI*.57+i/16*Math.PI*1.14;
      hem.push(V(
        Math.sin(a)*.36,
        1.53-length+Math.sin(a*4)*.025,
        -Math.cos(a)*.33-.105
      ));
    }

    tube(g,hem,.045,color);

    // 後髮細微層次
    for(let i=-2;i<=2;i++){
      const a=i*.22;
      const shade=new THREE.Color(color)
        .multiplyScalar(1.07).getHex();

      tube(g,[
        V(Math.sin(a)*.4,1.45,-Math.cos(a)*.43),
        V(Math.sin(a)*.42,1.18,-Math.cos(a)*.43),
        V(Math.sin(a)*.36,1.55-length,-Math.cos(a)*.36-.1)
      ],.012,shade);
    }
  }

  if(style==="ponytail"||style==="tied"){
    tube(g,[
      V(0,1.45,-.4),
      V(0,1.25,-.56),
      V(.05,.95,-.55),
      V(.08,.78,-.4)
    ],.14,color);

    ball(g,.12,0,1.45,-.43,0xe3c99a,1,.6,1);
  }

  if(style==="bun"){
    ball(g,.23,0,1.82,-.13,color,1,.9,1);
  }

  if(style==="braids"){
    for(const s of [-1,1]){
      for(let i=0;i<5;i++){
        ball(g,.105,s*.35,1.3-i*.13,.03,color,1,.9,.9);
      }
      ball(g,.07,s*.35,.68,.03,0xe2bd83);
    }
  }
}

// ==================================================
// 14｜大頭公仔角色
// ==================================================

function makeChibi(data){
  const g=group(null);
  const skin=0xf4d6b6;

  ball(g,.415,0,1.4,0,skin,1,1,.96);

  makeHair(g,data.hair);

  for(const s of [-1,1]){
    ball(g,.085,s*.4,1.37,0,skin,.65,1,.75);

    ball(g,.047,s*.14,1.4,.382,
      0x443b35,.8,1.25,.6);

    ball(g,.014,s*.14+.012,1.418,.407,0xffffff);

    ball(g,.065,s*.23,1.29,.35,
      0xe6ad9f,1,.45,.2);
  }

  tube(g,[
    V(-.035,1.29,.393),
    V(0,1.28,.397),
    V(.035,1.29,.393)
  ],.009,0xb57e6b);

  capsule(g,.235,.27,0,.79,0,data.clothes);

  if(data.bottom==="skirt"){
    cylinder(g,.235,.35,.35,0,.48,0,data.clothes,24);
  }else{
    for(const s of [-1,1]){
      capsule(g,.12,.1,s*.125,.47,0,data.clothes);
    }
  }

  const arms=[];
  const legs=[];

  for(const s of [-1,1]){
    const a=group(g,s*.27,.99,0);
    capsule(a,.087,.23,0,-.16,0,data.clothes);
    ball(a,.083,0,-.32,0,skin);
    arms.push(a);

    const l=group(g,s*.13,.43,0);
    capsule(l,.085,.2,0,-.13,0,skin);
    ball(l,.12,0,-.35,.055,0xa48b71,.8,.65,1.25);
    legs.push(l);
  }

  if(data.bag!==null){
    box(g,.4,.46,.25,0,.82,-.29,data.bag);
    ball(g,.2,0,.98,-.3,data.bag,1,.6,.65);

    box(g,.32,.14,.06,0,.72,-.43,C.cream);

    for(const s of [-1,1]){
      box(g,.06,.4,.06,s*.15,.85,.2,data.bag);
    }
  }

  g.userData.arms=arms;
  g.userData.legs=legs;
  return g;
}

function animateWalk(g,moving,t){
  if(!g)return;

  const a=moving?Math.sin(t*10)*.58:0;

  g.userData.arms.forEach((m,i)=>{
    m.rotation.x=a*(i?1:-1);
  });

  g.userData.legs.forEach((m,i)=>{
    m.rotation.x=a*(i?-1:1);
  });
}

// ==================================================
// 15｜可愛貓咪
// ==================================================

function makeCat(color,special=false){
  const g=group(null);

  ball(g,.27,0,.3,0,color,.9,.85,1.4);
  ball(g,.265,0,.53,.27,color,1,.94,.95);

  for(const s of [-1,1]){
    const e=mesh(g,new THREE.ConeGeometry(.13,.27,3),
      color,s*.17,.79,.27);

    e.rotation.z=-s*.17;

    const inner=mesh(g,new THREE.ConeGeometry(.075,.15,3),
      0xe6a7ad,s*.17,.78,.33);

    inner.rotation.z=-s*.17;

    ball(g,.037,s*.1,.55,.51,0x423d38);
  }

  ball(g,.033,0,.47,.54,0xc38b8d);

  const legs=[];

  for(const x of [-.15,.15]){
    for(const z of [-.2,.2]){
      const l=group(g,x,.25,z);
      capsule(l,.075,.1,0,-.1,0,color);
      legs.push(l);
    }
  }

  const tail=group(g,0,.34,-.31);

  tube(tail,[
    V(0,0,0),
    V(0,.15,-.15),
    V(.08,.35,-.22),
    V(.13,.42,-.16)
  ],.065,color);

  if(special){
    const shape=new THREE.Shape();

    for(let i=0;i<10;i++){
      const a=i*Math.PI/5+Math.PI/2;
      const r=i%2?.06:.13;
      const x=Math.cos(a)*r;
      const y=Math.sin(a)*r;
      if(i===0)shape.moveTo(x,y);
      else shape.lineTo(x,y);
    }
    shape.closePath();

    const star=mesh(g,new THREE.ExtrudeGeometry(shape,{
      depth:.035,bevelEnabled:false
    }),0xffdf7f,0,.84,.34);
  }

  g.userData.legs=legs;
  g.userData.tail=tail;
  return g;
}

function animateCat(g,t,moving){
  g.userData.tail.rotation.z=Math.sin(t*3)*.25;

  g.userData.legs.forEach((l,i)=>{
    l.rotation.x=moving?Math.sin(t*9+i*Math.PI)*.4:0;
  });
}

// ==================================================
// 16｜碰撞與島嶼行走範圍
// ==================================================

function canWalk(island,x,z,r=.3){
  if(!insidePolygon(x,z,island.poly))return false;

  for(const a of [0,Math.PI/2,Math.PI,Math.PI*1.5]){
    if(!insidePolygon(
      x+Math.cos(a)*r,
      z+Math.sin(a)*r,
      island.poly
    ))return false;
  }

  return !island.blocks.some(b=>
    Math.hypot(x-b.x,z-b.z)<b.r+r
  );
}

function randomPoint(island,center=null,radius=8){
  for(let i=0;i<250;i++){
    const x=center?
      center.x+(Math.random()-.5)*radius*2:
      (Math.random()-.5)*island.rx*1.8;

    const z=center?
      center.z+(Math.random()-.5)*radius*2:
      (Math.random()-.5)*island.rz*1.8;

    if(canWalk(island,x,z,.4)){
      return V(x,0,z);
    }
  }
  return island.spawn.clone();
}

function moveObject(island,obj,dx,dz,r=.3){
  let moved=false;

  if(Math.abs(dx)>.0001&&
    canWalk(island,obj.position.x+dx,obj.position.z,r)){
    obj.position.x+=dx;
    moved=true;
  }

  if(Math.abs(dz)>.0001&&
    canWalk(island,obj.position.x,obj.position.z+dz,r)){
    obj.position.z+=dz;
    moved=true;
  }

  return moved;
}

// ==================================================
// 17｜歷史介紹牌
// ==================================================

function feature(island,id,x,z){
  const data=eras[island.index].features[id];

  const g=group(island.g,x,0,z);

  cylinder(g,.07,.09,.95,0,.475,0,C.wood,8);
  box(g,.85,.55,.12,0,1,0,C.wood);
  textSign(g,"i",0,1,.07,.65,.4);

  island.features.push({
    id,
    key:island.index*3+id,
    name:data[0],
    content:data[1],
    g,
    pos:V(x,0,z)
  });
}

// ==================================================
// 18｜各時代專屬景觀
// ==================================================

function makeTrain(island,x,z){
  const g=group(island.g,x,0,z);

  for(let i=0;i<15;i++){
    box(g,.3,.08,1.5,-4.2+i*.6,.04,0,C.wood);
  }

  for(const s of [-1,1]){
    box(g,9,.08,.07,0,.12,s*.53,0x666e72);
  }

  const car=group(g,-.4,.2,0);

  box(car,3.7,1.4,1.3,0,.95,0,C.cream);
  box(car,3.75,.28,1.34,0,.51,0,0x88b579);
  box(car,3.5,.16,1.16,0,1.72,0,0xd3cfb7);

  for(const s of [-1,1]){
    for(let i=0;i<5;i++){
      box(car,.45,.55,.04,-1.4+i*.7,1.15,s*.67,C.glass);
    }

    for(const x of [-1.1,1.1]){
      const wheel=cylinder(car,.24,.24,.16,
        x,.24,s*.55,0x626763);
      wheel.rotation.x=Math.PI/2;
    }
  }

  box(car,.04,.65,.85,1.88,1.18,0,C.glass);

  island.blocks.push({x:x-.4,z,r:2.1});
}

function eraDecor(island){
  const g=island.g;
  const i=island.index;

  if(i===0){
    cottage(g,-6,-3,3,3,0xc9ad7c,0xbca36e,.2);
    cottage(g,6,-4,3,3,0xd3b889,0xbca36e,-.3);

    island.blocks.push(
      {x:-6,z:-3,r:2.1},
      {x:6,z:-4,r:2.1}
    );

    for(let a=0;a<4;a++){
      box(g,3,.1,.55,-6,.05,4+a*.7,0xa98c64);

      for(let b=0;b<5;b++){
        ball(g,.17,-7.2+b*.6,.23,4+a*.7,C.leaf);
      }
    }

    for(let j=0;j<5;j++){
      cylinder(g,.24,.17,.35,5+j*.5,.175,4,0xb7835d);
    }

    feature(island,0,-4,-.8);
    feature(island,1,5,3);
    feature(island,2,-4.2,5);
  }

  if(i===1){
    // 小型港口與帆船模型
    box(g,4.5,.2,3.4,-7,.1,3,C.wood);

    for(let j=0;j<6;j++){
      crate(g,-8+j%3*.8,3+Math.floor(j/3)*.8,.2);
    }

    const boat=group(g,7,0,3);

    ball(boat,1,0,.4,0,0x9b6848,1.9,.5,.75);
    cylinder(boat,.055,.065,2.8,0,1.8,0,C.wood);

    const sailShape=new THREE.Shape();
    sailShape.moveTo(0,0);
    sailShape.lineTo(0,2);
    sailShape.lineTo(1.4,.1);
    sailShape.closePath();

    const sail=new THREE.Mesh(
      new THREE.ShapeGeometry(sailShape),
      new THREE.MeshStandardMaterial({
        color:C.cream,
        side:THREE.DoubleSide
      })
    );

    sail.position.set(.08,.85,0);
    boat.add(sail);

    island.blocks.push(
      {x:7,z:3,r:2},
      {x:-7,z:3,r:1.7}
    );

    cottage(g,-7,-4,3,3,C.cream,0xbd7959);
    island.blocks.push({x:-7,z:-4,r:2});

    feature(island,0,3.5,-3);
    feature(island,1,5,3);
    feature(island,2,-5,3);
  }

  if(i===2){
    pond(g,6,4,2.2,1.5);
    decorativeBridge(island,6,4,0);

    for(let j=0;j<6;j++){
      cylinder(g,.08,.09,2.5,
        -7+j*.35,1.25,-3,C.grassDark,8);

      ball(g,.35,-7+j*.35,2.4,-3,C.leafLight);
    }

    for(let j=0;j<4;j++){
      box(g,3,.1,.5,-6,.05,4+j*.7,C.soil);
      for(let k=0;k<5;k++){
        ball(g,.17,-7.2+k*.6,.22,4+j*.7,C.leaf);
      }
    }

    feature(island,0,-3.5,-3);
    feature(island,1,-4.2,5);
    feature(island,2,4,2);
  }

  if(i===3){
    for(let j=0;j<2;j++){
      cottage(g,-7,-4+j*4,3.2,3.2,
        j?0xe4c4a0:0xd9ab90,0xa87862);

      island.blocks.push({
        x:-7,z:-4+j*4,r:2.1
      });
    }

    for(let row=0;row<3;row++){
      for(let col=0;col<4;col++){
        bush(g,5+col*.85,3+row*1.1,.65,0x78b45e);
      }
    }

    island.blocks.push({x:6.3,z:4,r:2});

    const stall=group(g,-4,6);
    box(stall,2.5,.8,1.3,0,.4,0,C.wood);
    awning(stall,0,2.2,0,2.8,1.7);

    feature(island,0,3.6,-3);
    feature(island,1,4,4);
    feature(island,2,-5,-1);
  }

  if(i===4){
    makeTrain(island,0,3);

    cottage(g,-7,-2,3.4,3.3,
      0xe7d3a9,0x8d9382,.1);

    island.blocks.push({x:-7,z:-2,r:2.2});

    tree(g,7,-3,1.1,"pink");
    tree(g,7,6,1,"pink");

    feature(island,0,3.8,-3);
    feature(island,1,3.3,3);
    feature(island,2,-4.7,-2);
  }

  if(i===5){
    for(let j=0;j<3;j++){
      cottage(g,-7,-4+j*4,3,2.9,
        [0xe6cba4,0xd5c8a6,0xdac0a0][j],
        0xaa8066);

      island.blocks.push({x:-7,z:-4+j*4,r:1.9});
    }

    // 復古電線桿
    for(const z of [-2,5]){
      cylinder(g,.09,.13,3.6,6,1.8,z,C.wood,8);
      box(g,1.2,.12,.13,6,3.3,z,C.darkWood);
    }

    tube(g,[
      V(5.6,3.3,-2),
      V(5.6,2.85,1.5),
      V(5.6,3.3,5)
    ],.018,0x645b54);

    feature(island,0,3.5,-3);
    feature(island,1,-4.5,0);
    feature(island,2,5,4);
  }

  if(i===6){
    for(let j=0;j<3;j++){
      const x=-7;
      const z=-5+j*4.2;
      const h=3.2+j*.9;
      const b=group(g,x,0,z);

      box(b,2.9,h,2.9,0,h/2,0,
        [0xe3d4b8,0xc4d9d5,0xe1c4bd][j]);

      box(b,3.1,.18,3.1,0,h,0,0x93b5ac);

      for(let y=.8;y<h-.3;y+=.8){
        for(const x of [-.7,.7]){
          windowFrame(b,x,y,1.49,.65,.5);
        }
      }

      island.blocks.push({x,z,r:2});
    }

    // 城市公園噴水池
    cylinder(g,1.8,1.9,.35,6,.175,4,0xd8d8cb);
    cylinder(g,1.6,1.6,.05,6,.38,4,C.water);
    cylinder(g,.23,.5,1.3,6,.95,4,0xe2e2d5);
    cylinder(g,.8,.45,.16,6,1.6,4,0xe2e2d5);

    for(let j=0;j<6;j++){
      const a=j/6*Math.PI*2;
      tube(g,[
        V(6,1.7,4),
        V(6+Math.cos(a)*.7,2,4+Math.sin(a)*.7),
        V(6+Math.cos(a)*1.2,.45,4+Math.sin(a)*1.2)
      ],.025,0xa6e6ed);
    }

    island.blocks.push({x:6,z:4,r:1.9});

    feature(island,0,3.6,-3);
    feature(island,1,-3,4);
    feature(island,2,4,4);
  }
}

// ==================================================
// 19｜傳送點及答題點
// ==================================================

function portal(island,x,z,direction){
  const color=direction<0?0xf18185:0x72bff4;
  const g=group(island.g,x,0,z);

  cylinder(g,1.08,1.15,.15,0,.075,0,0xd8cdb7,32);

  const ring=new THREE.Mesh(
    new THREE.TorusGeometry(.86,.085,10,40),
    new THREE.MeshStandardMaterial({
      color,
      emissive:color,
      emissiveIntensity:1.5
    })
  );

  ring.rotation.x=-Math.PI/2;
  ring.position.y=.18;
  ring.userData.privateMaterial=true;
  g.add(ring);

  const glow=new THREE.Mesh(
    new THREE.CircleGeometry(.78,40),
    new THREE.MeshBasicMaterial({
      color,
      transparent:true,
      opacity:.4,
      depthWrite:false
    })
  );

  glow.rotation.x=-Math.PI/2;
  glow.position.y=.17;
  glow.userData.privateMaterial=true;
  g.add(glow);

  island.portals.push({g,ring,glow,direction});
}

function quizMarker(island){
  const g=group(island.g,island.quiz.x,0,island.quiz.z);

  cylinder(g,1,1.08,.13,0,.065,0,0xe4d3ae,32);

  const ring=new THREE.Mesh(
    new THREE.TorusGeometry(.8,.075,8,40),
    new THREE.MeshBasicMaterial({
      color:rewarded.has(island.index)?0x8ac67b:0xffd46f
    })
  );

  ring.rotation.x=-Math.PI/2;
  ring.position.y=.18;
  ring.userData.privateMaterial=true;
  g.add(ring);

  const gem=mesh(g,new THREE.OctahedronGeometry(.28),
    0xffdb81,0,.8,0);

  island.quizGem=gem;
  island.quizRing=ring;
}

// ==================================================
// 20｜生成七座完整島嶼
// ==================================================

const portalPositions=[
  [[-8,0],[8,0]],
  [[-7,-.8],[8,-2]],
  [[-8,1],[7,-1]],
  [[-8,3],[8,-2]],
  [[-9,5],[8,0]],
  [[-8,8],[8,-4]],
  [[-8,7],[8,0]]
];

const quizPositions=[
  [1,7],[-2,7],[1,8],
  [0,7],[-2,7],[2,6],[0,7]
];

function buildIsland(index){
  const [x,y,z,rx,rz]=islandLayouts[index];

  const island={
    index,rx,rz,
    g:group(scene,x,y,z),
    poly:makeOutline(rx,rz,100+index*29),
    blocks:[],
    portals:[],
    features:[],
    cats:[],
    insects:[],
    spawn:V(0,0,-2.8),
    shopPos:V(0,0,-6.8),
    quiz:V(quizPositions[index][0],0,quizPositions[index][1]),
    npc:null
  };

  islands.push(island);

  makeIslandLand(island);

  // 各島道路並不使用同一個十字模板
  if(index!==0){
    curvedPath(island.g,[
      [0,-4],[.7,-1],[-1,2],
      [island.quiz.x,island.quiz.z]
    ],1.8);
  }else{
    curvedPath(island.g,[
      [0,-4],[-1,-1],[-2,2],[1,7]
    ],1.15);
  }

  if(index===3||index===5||index===6){
    curvedPath(island.g,[
      [-8,1],[-4,2],[0,1],[5,0],[8,-2]
    ],1.8);
  }

  island.shop=mainBuilding(index);
  island.shop.position.copy(island.shopPos);
  island.g.add(island.shop);

  island.blocks.push({
    x:island.shopPos.x,
    z:island.shopPos.z,
    r:index===4?3.8:3.1
  });

  flowerPot(island.g,-3.8,-4.4);
  flowerPot(island.g,3.8,-4.4);

  eraDecor(island);

  // 首尾沒有對應方向就完全不建立傳送點
  if(index>0){
    portal(island,...portalPositions[index][0],-1);
  }

  if(index<6){
    portal(island,...portalPositions[index][1],1);
  }

  quizMarker(island);

  // 避開互動區域的自然景觀
  const random=rng(300+index*17);

  function clearDecoration(x,z){
    if(!canWalk(island,x,z,.8))return false;

    if(Math.hypot(x-island.spawn.x,z-island.spawn.z)<2.2)
      return false;

    if(Math.hypot(x-island.quiz.x,z-island.quiz.z)<2)
      return false;

    if(island.portals.some(p=>
      Math.hypot(x-p.g.position.x,z-p.g.position.z)<2.2
    ))return false;

    if(island.features.some(f=>
      Math.hypot(x-f.pos.x,z-f.pos.z)<1.5
    ))return false;

    return true;
  }

  for(let i=0;i<18;i++){
    const a=random()*Math.PI*2;
    const r=.66+random()*.23;

    const x=Math.cos(a)*rx*r;
    const z=Math.sin(a)*rz*r;

    if(!clearDecoration(x,z))continue;

    const type=index===4&&i%3===0?"pink":
      i%4===0?"pine":"round";

    tree(island.g,x,z,.65+random()*.5,type);

    island.blocks.push({x,z,r:.5});
  }

  for(let i=0;i<40;i++){
    const x=(random()-.5)*rx*1.8;
    const z=(random()-.5)*rz*1.8;

    if(!clearDecoration(x,z))continue;
    if(Math.abs(x)<1.6)continue;

    if(i%4===0){
      bush(island.g,x,z,.6+random()*.4);
    }else if(i%4===1){
      rock(island.g,.35,x,.13,z,0xb5b8ad,1.4,.8,1);
    }else if(i%4===2){
      grassTuft(island.g,x,z);
    }else{
      flower(island.g,x,z,
        [0xffe2a0,0xf2b5c8,0xfff4db][i%3]);
    }
  }

  if(index!==0){
    bench(island.g,3.5,5,.3);
    lamp(island.g,-3,2);
    lamp(island.g,4,-1);
  }

  // 邊緣瀑布
  if([0,2,4,6].includes(index)){
    const p=island.poly.reduce((a,b)=>a.z>b.z?a:b);
    waterfall(island,p.x,p.z+.05);
  }

  // 歷史NPC
  const npc=makeChibi({
    hair:index%2?"short":"tied",
    bottom:"shorts",
    clothes:[
      0xc0a37c,0x91b3ca,0xa4c18a,
      0xc7a98b,0x8da8c3,0xd4b49b,0x9cc9ad
    ][index],
    bag:null
  });

  npc.position.copy(randomPoint(island,V(3,0,5),3));
  island.g.add(npc);

  island.npc={
    g:npc,
    home:npc.position.clone(),
    target:null,
    wait:1
  };

  createIslandCats(island);
  createInsects(island);
}

// ==================================================
// 21｜貓咪與昆蟲
// ==================================================

const wildColors=[
  0xe4b77e,0xf0e4cf,0x85858a,
  0xb38b65,0xd2c3b4,0xf1d2a0
];

function createIslandCats(island){
  for(let i=0;i<3;i++){
    const id=island.index*3+i;
    if(captured.has(id))continue;

    const g=makeCat(wildColors[id%wildColors.length]);
    g.position.copy(randomPoint(island));
    island.g.add(g);

    island.cats.push({
      id,g,target:null,wait:Math.random()*2
    });
  }
}

function createInsects(island){
  for(let i=0;i<5;i++){
    const pos=randomPoint(island);
    const g=group(island.g,pos.x,1,pos.z);

    const left=ball(g,.15,-.12,0,0,0xf6d88f,1,.12,.8);
    const right=ball(g,.15,.12,0,0,0xf6d88f,1,.12,.8);

    island.insects.push({
      g,left,right,pos,type:"butterfly",
      phase:Math.random()*6.28
    });
  }

  for(let i=0;i<7;i++){
    const pos=randomPoint(island);
    const g=group(island.g,pos.x,1,pos.z);

    const m=new THREE.Mesh(
      new THREE.SphereGeometry(.065,8,6),
      new THREE.MeshBasicMaterial({color:0xffed9e})
    );

    g.add(m);

    island.insects.push({
      g,pos,type:"firefly",
      phase:Math.random()*6.28
    });
  }
}

function captureCat(cat){
  const island=islands[currentIsland];

  if(!started||activeModal||transition)return;

  if(player.position.distanceTo(cat.g.position)>2.1){
    target=cat.g.position.clone();
    toast("靠近貓咪後按 E 收集");
    return;
  }

  if(captured.has(cat.id))return;

  captured.add(cat.id);
  points++;
  dispose(cat.g);

  island.cats=island.cats.filter(c=>c!==cat);

  toast("🐾 收集到貓咪！＋1");
  updateHUD();
  saveGame();
}

// ==================================================
// 22｜NPC自主散步
// ==================================================

function wander(island,actor,dt,t,speed,isCat=false){
  if(actor.wait>0){
    actor.wait-=dt;

    if(isCat)animateCat(actor.g,t,false);
    else animateWalk(actor.g,false,t);

    return;
  }

  if(!actor.target){
    actor.target=randomPoint(
      island,
      actor.home||null,
      actor.home?4.5:8
    );
  }

  const d=actor.target.clone().sub(actor.g.position);
  d.y=0;

  if(d.length()<.2){
    actor.target=null;
    actor.wait=1+Math.random()*3;
    return;
  }

  d.normalize();

  const moving=moveObject(
    island,actor.g,
    d.x*speed*dt,d.z*speed*dt,
    isCat?.15:.3
  );

  if(moving){
    actor.g.rotation.y=Math.atan2(d.x,d.z);
  }else{
    actor.target=null;
    actor.wait=.4;
  }

  if(isCat)animateCat(actor.g,t,moving);
  else animateWalk(actor.g,moving,t);
}

function updateNPC(island,dt,t){
  const npc=island.npc;

  if(!npc)return;

  if(player&&island.index===currentIsland&&
    player.position.distanceTo(npc.g.position)<2.6){

    const d=player.position.clone().sub(npc.g.position);
    npc.g.rotation.y=Math.atan2(d.x,d.z);
    animateWalk(npc.g,false,t);
    return;
  }

  wander(island,npc,dt,t,1.05,false);
}

// ==================================================
// 23｜建立玩家
// ==================================================

function rebuildPlayer(){
  const island=islands[currentIsland];
  if(!island)return;

  const oldPos=player&&player.parent===island.g?
    player.position.clone():island.spawn.clone();

  const oldRotation=player?player.rotation.y:0;

  dispose(player);
  dispose(pet);

  player=makeChibi(profile);
  player.position.copy(oldPos);
  player.rotation.y=oldRotation;
  island.g.add(player);

  pet=null;

  if(profile.pet!==null){
    pet=makeCat(profile.pet,true);
    pet.position.copy(oldPos).add(V(-.8,0,-.8));
    island.g.add(pet);
  }
}

function switchIsland(index){
  currentIsland=index;

  dispose(player);
  dispose(pet);
  player=null;
  pet=null;

  rebuildPlayer();

  const island=islands[index];

  player.position.copy(island.spawn);
  player.rotation.y=0;

  target=null;
  quizInside=false;
  portalCooldown=1.2;

  visited.add(index);
  updateHUD();
}

// ==================================================
// 24｜四階段日夜光影
// ==================================================

const timePalettes=[
  {
    time:0,
    sky:0x344e79,
    sea:0x426b93,
    sun:0xa8c5ff,
    intensity:.55,
    ambient:1.1
  },
  {
    time:330,
    sky:0xf5c5bc,
    sea:0xa4c9d9,
    sun:0xffc6a0,
    intensity:1.8,
    ambient:1.9
  },
  {
    time:480,
    sky:0xbce3ee,
    sea:0x7acbdc,
    sun:0xfff1cf,
    intensity:3,
    ambient:2.4
  },
  {
    time:900,
    sky:0xbce3ee,
    sea:0x7acbdc,
    sun:0xfff1cf,
    intensity:3,
    ambient:2.4
  },
  {
    time:1080,
    sky:0xf4b59e,
    sea:0x9ab4d1,
    sun:0xffa26d,
    intensity:2,
    ambient:1.8
  },
  {
    time:1200,
    sky:0x435d89,
    sea:0x4e729b,
    sun:0xb4c7ff,
    intensity:.65,
    ambient:1.2
  },
  {
    time:1440,
    sky:0x344e79,
    sea:0x426b93,
    sun:0xa8c5ff,
    intensity:.55,
    ambient:1.1
  }
];

function updateTime(dt,t){
  if(started&&autoTime){
    gameTime=(gameTime+dt*1440/DAY_SECONDS)%1440;
  }

  let a=timePalettes[0];
  let b=timePalettes[1];

  for(let i=0;i<timePalettes.length-1;i++){
    if(gameTime>=timePalettes[i].time&&
      gameTime<timePalettes[i+1].time){
      a=timePalettes[i];
      b=timePalettes[i+1];
      break;
    }
  }

  const u=smooth((gameTime-a.time)/(b.time-a.time));

  scene.background.set(a.sky).lerp(new THREE.Color(b.sky),u);
  scene.fog.color.copy(scene.background);

  sea.material.color.set(a.sea)
    .lerp(new THREE.Color(b.sea),u);

  sun.color.set(a.sun).lerp(new THREE.Color(b.sun),u);
  sun.intensity=lerp(a.intensity,b.intensity,u);
  ambient.intensity=lerp(a.ambient,b.ambient,u);

  const night=gameTime>=1170||gameTime<300;
  const dawn=gameTime>=300&&gameTime<450;
  const sunset=gameTime>=1020&&gameTime<1170;

  const phase=night?"☾ 夜晚":
    dawn?"🌅 黎明":
    sunset?"🌇 黃昏":"☀ 白天";

  glowingWindows.forEach(w=>{
    w.material.emissiveIntensity=night?.95:sunset?.5:0;
  });

  lanterns.forEach(l=>{
    l.material.emissiveIntensity=night?1.8:sunset?.7:.1;
  });

  islands.forEach(island=>{
    island.insects.forEach(a=>{
      a.g.visible=a.type==="firefly"?night:!night;

      a.g.position.x=a.pos.x+Math.sin(t*.7+a.phase)*.6;
      a.g.position.z=a.pos.z+Math.cos(t*.6+a.phase)*.6;
      a.g.position.y=1+Math.sin(t*1.4+a.phase)*.3;

      if(a.type==="butterfly"){
        a.left.rotation.z=Math.sin(t*13+a.phase)*.8;
        a.right.rotation.z=-a.left.rotation.z;
      }else{
        a.g.scale.setScalar(.7+Math.sin(t*3+a.phase)*.3);
      }
    });
  });

  const h=Math.floor(gameTime/60);
  const m=Math.floor(gameTime%60);

  $("clock").textContent=
    String(h).padStart(2,"0")+":"+
    String(m).padStart(2,"0");

  $("dayText").textContent=phase+
    (autoTime?" · 自動循環":" · 手動");

  $("timeRange").value=Math.floor(gameTime);
  $("autoBtn").classList.toggle("active",autoTime);
}

document.querySelectorAll("[data-time]").forEach(b=>{
  b.onclick=()=>{
    gameTime=Number(b.dataset.time);
    autoTime=false;
  };
});

$("autoBtn").onclick=()=>autoTime=!autoTime;

$("timeRange").oninput=e=>{
  gameTime=Number(e.target.value);
  autoTime=false;
};

// ==================================================
// 25｜攝影機
// ==================================================

function worldPosition(obj){
  return obj.getWorldPosition(V());
}

function updateCamera(dt){
  if(!player)return;

  const island=islands[currentIsland];
  const world=worldPosition(player);

  let desired=island.g.position.clone()
    .add(V(player.position.x*.4,.7,player.position.z*.4));

  let size=viewSize;
  let angle=cameraAngle;
  let yaw=cameraYaw;

  if(overview){
    desired=V(-5,0,-10);
    size=Math.max(viewSize,155);
    angle=48;
  }

  if(transition){
    const t=transition.elapsed;

    let amount=t<.55?smooth(t/.55):
      t<1.65?1:
      1-smooth((t-1.65)/1.05);

    desired.lerp(world.clone().add(V(0,1.15,0)),amount);
    size=lerp(viewSize,8.8,amount);
    angle=lerp(cameraAngle,20,amount);
    yaw=lerp(cameraYaw,0,amount);
  }

  focus.lerp(desired,1-Math.exp(-dt*6));

  const a=rad(angle);
  const y=rad(yaw);

  camera.position.set(
    focus.x+Math.sin(y)*Math.cos(a)*size,
    focus.y+Math.sin(a)*size,
    focus.z+Math.cos(y)*Math.cos(a)*size
  );

  camera.lookAt(focus);

  sun.target.position.copy(island.g.position);
  sun.position.copy(island.g.position).add(V(-20,35,22));
}

$("overviewBtn").onclick=()=>{
  overview=!overview;
  viewSize=overview?165:39;

  $("overviewBtn").textContent=
    overview?"返回島嶼":"群島視野";
};

$("resetCamera").onclick=()=>{
  overview=false;
  viewSize=39;
  cameraAngle=42;
  cameraYaw=38;
  $("overviewBtn").textContent="群島視野";
};

// ==================================================
// 26｜鍵盤與滑鼠
// ==================================================

const keys={};
const canvas=renderer.domElement;

window.addEventListener("keydown",e=>{
  if(e.target.matches("input,select,textarea"))return;

  keys[e.key.toLowerCase()]=true;

  if(["ArrowUp","ArrowDown","ArrowLeft","ArrowRight"," "]
    .includes(e.key))e.preventDefault();

  if(e.key.toLowerCase()==="e"&&!e.repeat){
    interactNearest();
  }

  if(e.key==="Escape"&&activeModal!=="startModal"){
    closeModal();
  }
});

window.addEventListener("keyup",e=>{
  keys[e.key.toLowerCase()]=false;
});

window.addEventListener("blur",()=>{
  Object.keys(keys).forEach(k=>keys[k]=false);
});

let dragging=false;
let moved=false;
let lastX=0,lastY=0,startX=0,startY=0;

canvas.addEventListener("pointerdown",e=>{
  if(e.button!==0||activeModal||transition)return;

  dragging=true;
  moved=false;
  lastX=startX=e.clientX;
  lastY=startY=e.clientY;

  canvas.setPointerCapture(e.pointerId);
});

canvas.addEventListener("pointermove",e=>{
  if(activeModal||transition)return;

  if(dragging){
    if(Math.hypot(e.clientX-startX,e.clientY-startY)>5){
      moved=true;
    }

    if(moved){
      cameraYaw-=(e.clientX-lastX)*.3;

      cameraAngle=clamp(
        cameraAngle+(e.clientY-lastY)*.12,20,50
      );
    }

    lastX=e.clientX;
    lastY=e.clientY;

  }else if(!overview){
    const wanted=lerp(50,20,e.clientY/innerHeight);

    // 降低滑鼠移動造成的攝影機晃動
    cameraAngle=lerp(cameraAngle,wanted,.065);
  }
});

canvas.addEventListener("pointerup",e=>{
  if(dragging&&!moved)clickWorld(e);
  dragging=false;
});

canvas.addEventListener("pointercancel",()=>{
  dragging=false;
});

canvas.addEventListener("wheel",e=>{
  e.preventDefault();

  if(activeModal||transition)return;

  viewSize=clamp(viewSize+e.deltaY*.045,10,190);

  if(viewSize<100&&overview){
    overview=false;
    $("overviewBtn").textContent="群島視野";
  }
},{passive:false});

const raycaster=new THREE.Raycaster();

function clickWorld(e){
  if(!started||activeModal||transition||overview)return;

  const island=islands[currentIsland];

  raycaster.setFromCamera(
    new THREE.Vector2(
      e.clientX/innerWidth*2-1,
      -e.clientY/innerHeight*2+1
    ),
    camera
  );

  for(const cat of island.cats){
    if(raycaster.intersectObject(cat.g,true).length){
      captureCat(cat);
      return;
    }
  }

  if(raycaster.intersectObject(island.npc.g,true).length){
    if(player.position.distanceTo(island.npc.g.position)<3){
      openNPC();
    }else{
      target=island.npc.g.position.clone();
    }
    return;
  }

  for(const f of island.features){
    if(raycaster.intersectObject(f.g,true).length){
      if(player.position.distanceTo(f.pos)<2.6){
        openFeature(f);
      }else{
        target=f.pos.clone();
      }
      return;
    }
  }

  for(const p of island.portals){
    if(raycaster.intersectObject(p.g,true).length){
      target=p.g.position.clone();
      return;
    }
  }

  if(raycaster.intersectObject(island.shop,true).length){
    if(player.position.distanceTo(island.shopPos)<5.6){
      showWardrobe("shop");
    }else{
      target=island.spawn.clone();
    }
    return;
  }

  const plane=new THREE.Plane(
    V(0,1,0),-island.g.position.y
  );

  const hit=V();

  if(raycaster.ray.intersectPlane(plane,hit)){
    island.g.worldToLocal(hit);

    if(canWalk(island,hit.x,hit.z)){
      hit.y=0;
      target=hit;
    }
  }
}

// ==================================================
// 27｜玩家移動與互動
// ==================================================

function updatePlayer(dt,t){
  if(!player)return;

  if(!started||activeModal||transition||overview){
    animateWalk(player,false,t);
    return;
  }

  const island=islands[currentIsland];

  let x=0,z=0;

  if(keys.w||keys.arrowup)z--;
  if(keys.s||keys.arrowdown)z++;
  if(keys.a||keys.arrowleft)x--;
  if(keys.d||keys.arrowright)x++;

  const direction=V();

  if(x||z){
    target=null;
    const y=rad(cameraYaw);

    direction.set(
      x*Math.cos(y)+z*Math.sin(y),
      0,
      -x*Math.sin(y)+z*Math.cos(y)
    ).normalize();

  }else if(target){
    direction.copy(target).sub(player.position);
    direction.y=0;

    if(direction.length()<.15){
      target=null;
      direction.set(0,0,0);
    }else{
      direction.normalize();
    }
  }

  let moving=false;

  if(direction.lengthSq()>0){
    moving=moveObject(
      island,player,
      direction.x*4.3*dt,
      direction.z*4.3*dt
    );

    if(moving){
      player.rotation.y=Math.atan2(direction.x,direction.z);
    }else{
      target=null;
    }
  }

  animateWalk(player,moving,t);

  // 寵物跟隨
  if(pet){
    const desired=player.position.clone().add(V(-.8,0,-.8));
    const d=desired.clone().sub(pet.position);
    const len=d.length();

    if(len>6){
      pet.position.copy(player.position);
    }else if(len>.3){
      d.normalize();

      moveObject(island,pet,d.x*dt*4,d.z*dt*4,.15);
      pet.rotation.y=Math.atan2(d.x,d.z);
    }

    animateCat(pet,t,len>.3);
  }

  // 自動進入答題區
  const inside=player.position.distanceTo(island.quiz)<1.2;

  if(inside&&!quizInside){
    quizInside=true;
    openQuiz();
    return;
  }

  if(!inside)quizInside=false;

  // 自動傳送，不需要額外按鍵
  portalCooldown=Math.max(0,portalCooldown-dt);

  if(portalCooldown===0){
    for(const p of island.portals){
      if(player.position.distanceTo(p.g.position)<1.3){
        beginTransition(currentIsland+p.direction);
        return;
      }
    }
  }

  // 靠近歷史介紹牌自動解鎖圖鑑
  for(const f of island.features){
    if(player.position.distanceTo(f.pos)<1.8&&
      !discovered.has(f.key)){

      discovered.add(f.key);
      openFeature(f);
      updateHUD();
      saveGame();
      return;
    }
  }
}

function interactNearest(){
  if(!started||activeModal||transition||overview)return;

  const island=islands[currentIsland];

  // 傳送點優先，亦可按 E 傳送
  for(const p of island.portals){
    if(player.position.distanceTo(p.g.position)<2){
      beginTransition(currentIsland+p.direction);
      return;
    }
  }

  const cat=island.cats.find(c=>
    c.g.position.distanceTo(player.position)<2.1
  );

  if(cat){
    captureCat(cat);
    return;
  }

  if(player.position.distanceTo(island.npc.g.position)<2.8){
    openNPC();
    return;
  }

  for(const f of island.features){
    if(player.position.distanceTo(f.pos)<2.6){
      openFeature(f);
      return;
    }
  }

  if(player.position.distanceTo(island.quiz)<2){
    openQuiz();
    return;
  }

  if(player.position.distanceTo(island.shopPos)<5.6){
    showWardrobe("shop");
    return;
  }

  toast("附近沒有可以互動的物件");
}

// ==================================================
// 28｜縮短的傳送動畫
// ==================================================

function beginTransition(index){
  if(index<0||index>6||transition)return;

  overview=false;
  viewSize=39;
  target=null;

  transition={
    next:index,
    elapsed:0,
    switched:false
  };
}

function updateTransition(dt){
  if(!transition)return;

  transition.elapsed+=dt;

  if(transition.elapsed>=.28&&!transition.switched){
    switchIsland(transition.next);

    focus.copy(worldPosition(player)).add(V(0,1,0));

    transition.switched=true;
    saveGame();
  }

  if(transition.elapsed>=2.7){
    transition=null;
    portalCooldown=1.2;
  }
}

// ==================================================
// 29｜介面控制
// ==================================================

function openModal(id){
  document.querySelectorAll(".modal").forEach(m=>{
    m.classList.remove("open");
  });

  activeModal=id;
  $(id).classList.add("open");
  target=null;
}

function closeModal(){
  if(activeModal==="startModal")return;

  if(activeModal)$(activeModal).classList.remove("open");

  activeModal=null;
  quizToken++;
}

document.querySelectorAll("[data-close]").forEach(b=>{
  b.onclick=closeModal;
});

let toastTimer;

function toast(message){
  $("toast").textContent=message;
  $("toast").style.display="block";

  clearTimeout(toastTimer);

  toastTimer=setTimeout(()=>{
    $("toast").style.display="none";
  },2000);
}

// ==================================================
// 30｜歷史NPC及圖鑑
// ==================================================

function openNPC(){
  const era=eras[currentIsland];

  $("storyTitle").textContent=era.npc;
  $("storyContent").textContent=era.hint;

  notes.add(currentIsland);
  openModal("storyModal");

  updateHUD();
  saveGame();
}

function openFeature(f){
  discovered.add(f.key);

  $("storyTitle").textContent=f.name;
  $("storyContent").textContent=f.content;

  openModal("storyModal");
  updateHUD();
  saveGame();
}

$("noteBtn").onclick=()=>{
  if(!started)return;

  let html="";

  eras.forEach((era,i)=>{
    html+=`<h3>${era.name}｜${era.year}</h3>`;

    if(notes.has(i)){
      html+=`<p>${era.hint}</p>`;
    }

    era.features.forEach((f,j)=>{
      const yes=discovered.has(i*3+j);

      html+=yes?
        `<p><b>✓ ${f[0]}</b><br>${f[1]}</p>`:
        `<p class="muted">🔒 尚未探索的歷史景觀</p>`;
    });

    if(quizStatus[i]!==null){
      html+=`<p><b>歷史挑戰解析：</b>${era.explanation}</p>`;
    }

    html+="<hr style='border:0;border-top:1px solid #e5dfd2'>";
  });

  $("noteContent").innerHTML=html;
  openModal("noteModal");
};

// ==================================================
// 31｜歷史問答
// ==================================================

function openQuiz(){
  const era=eras[currentIsland];

  $("quizTitle").textContent=era.name+"｜歷史挑戰";

  $("quizContent").innerHTML=`
    <p>${era.question}</p>
    <p class="muted">
      ${rewarded.has(currentIsland)?
        "已領取獎勵，可再次練習":
        "首次答對獲得3個貓咪點數"}
    </p>
    <div id="options"></div>
  `;

  era.options.forEach((text,i)=>{
    const b=document.createElement("button");
    b.className="option";
    b.textContent=String.fromCharCode(65+i)+". "+text;
    b.onclick=()=>answerQuiz(i);
    $("options").appendChild(b);
  });

  openModal("quizModal");
}

function answerQuiz(index){
  const era=eras[currentIsland];
  const correct=index===era.answer;

  quizStatus[currentIsland]=correct;

  document.querySelectorAll(".option").forEach(b=>{
    b.disabled=true;
  });

  if(correct){
    const first=!rewarded.has(currentIsland);

    if(first){
      rewarded.add(currentIsland);
      points+=3;

      islands[currentIsland].quizRing.material.color.set(
        0x8ac67b
      );
    }

    launchConfetti();

    $("quizContent").innerHTML=`
      <h2 style="color:#82a96a">答對了！</h2>
      <p>${first?"獲得3個貓咪點數！":"再次答對，不重複領取獎勵。"}</p>
    `;

    const token=++quizToken;

    setTimeout(()=>{
      if(activeModal==="quizModal"&&token===quizToken){
        showExplanation(true);
      }
    },3000);

  }else{
    $("world").classList.add("shake");
    $("quizModal").classList.add("shake");

    setTimeout(()=>{
      $("world").classList.remove("shake");
      $("quizModal").classList.remove("shake");
    },500);

    showExplanation(false);
  }

  updateHUD();
  saveGame();
}

function showExplanation(correct){
  const era=eras[currentIsland];

  $("quizContent").innerHTML=`
    <h2 style="color:${correct?"#82a96a":"#c67d78"}">
      ${correct?"回答正確":"回答錯誤"}
    </h2>
    <p><b>正確答案：</b>${era.options[era.answer]}</p>
    <p style="line-height:1.9">${era.explanation}</p>
    <div class="buttons">
      <button id="retryQuiz">再次練習</button>
      <button id="leaveQuiz">返回島嶼</button>
    </div>
  `;

  $("retryQuiz").onclick=openQuiz;
  $("leaveQuiz").onclick=closeModal;
}

// ==================================================
// 32｜角色360度預覽
// ==================================================

function createPreview(id){
  const host=$(id);
  const s=new THREE.Scene();

  s.background=new THREE.Color(0xe8efdb);

  const r=new THREE.WebGLRenderer({
    antialias:true
  });

  r.setPixelRatio(Math.min(devicePixelRatio,1.5));
  host.appendChild(r.domElement);

  const cam=new THREE.PerspectiveCamera(30,1,.1,50);
  cam.position.set(2.3,1.7,4.7);
  cam.lookAt(0,.85,0);

  s.add(new THREE.HemisphereLight(
    0xfff5e8,0xa4b6a2,2.5
  ));

  const light=new THREE.DirectionalLight(0xffefd0,2.8);
  light.position.set(3,5,4);
  s.add(light);

  cylinder(s,1.12,1.2,.2,0,-.1,0,0xc4dba3,40);

  let model=null;
  let companion=null;
  let angle=0;
  let down=false;
  let last=0;

  r.domElement.onpointerdown=e=>{
    down=true;
    last=e.clientX;
    r.domElement.setPointerCapture(e.pointerId);
  };

  r.domElement.onpointermove=e=>{
    if(down){
      angle+=(e.clientX-last)*.015;
      last=e.clientX;
    }
  };

  r.domElement.onpointerup=()=>down=false;
  r.domElement.onpointercancel=()=>down=false;

  return {
    set(data){
      dispose(model);
      dispose(companion);

      model=makeChibi(data);
      s.add(model);

      companion=null;

      if(data.pet!==null){
        companion=makeCat(data.pet,true);
        companion.position.set(.72,0,.2);
        s.add(companion);
      }
    },

    render(){
      if(!host.clientWidth||!host.clientHeight)return;

      const w=host.clientWidth;
      const h=host.clientHeight;

      if(r.domElement.clientWidth!==w||
        r.domElement.clientHeight!==h){

        r.setSize(w,h);
        cam.aspect=w/h;
        cam.updateProjectionMatrix();
      }

      if(model)model.rotation.y=angle;
      if(companion)companion.rotation.y=angle;

      r.render(s,cam);
    }
  };
}

const startPreview=createPreview("startPreview");
const wardrobePreview=createPreview("wardrobePreview");

function refreshStartPreview(){
  startPreview.set({
    hair:$("hairInput").value,
    bottom:$("bottomInput").value,
    clothes:C.white,
    bag:null,
    pet:null
  });
}

$("hairInput").onchange=refreshStartPreview;
$("bottomInput").onchange=refreshStartPreview;

refreshStartPreview();

// ==================================================
// 33｜商店與背包
// ==================================================

let wardrobeMode="bag";
let wardrobeType="hair";
let selectedItem=null;

const basicItems=[
  {id:"short",type:"hair",name:"初始短髮",value:"short",free:true},
  {id:"long",type:"hair",name:"初始長髮",value:"long",free:true},
  {id:"white",type:"clothes",name:"白色服裝",value:C.white,free:true},
  {id:"noBag",type:"bag",name:"不配戴背包",value:null,free:true},
  {id:"noPet",type:"pet",name:"不攜帶寵物",value:null,free:true},
  {id:"shorts",type:"bottom",name:"短褲",value:"shorts",free:true},
  {id:"skirt",type:"bottom",name:"裙子",value:"skirt",free:true}
];

function showWardrobe(mode){
  if(!started||transition)return;

  wardrobeMode=mode;
  wardrobeType="hair";
  selectedItem=null;

  $("wardrobeTitle").textContent=
    mode==="shop"?eras[currentIsland].shop:"我的背包";

  $("selectedName").textContent="選擇造型進行試穿";
  $("equipBtn").disabled=true;

  wardrobePreview.set(profile);
  openModal("wardrobeModal");
  renderItems();
}

function renderItems(){
  $("wardrobePoints").textContent="🐾 目前點數："+points;
  $("items").innerHTML="";

  document.querySelectorAll("[data-type]").forEach(b=>{
    b.classList.toggle("active",b.dataset.type===wardrobeType);
  });

  let list;

  if(wardrobeMode==="shop"){
    list=products.filter(p=>
      p.island===currentIsland&&p.type===wardrobeType
    );
  }else{
    list=[
      ...basicItems,
      ...products.filter(p=>owned.has(p.id))
    ].filter(p=>p.type===wardrobeType);
  }

  if(!list.length){
    $("items").textContent="目前沒有此類商品。";
    return;
  }

  list.forEach(item=>{
    const b=document.createElement("button");
    b.className="item";

    const bought=item.free||owned.has(item.id);

    b.textContent=item.name+(bought?"｜已擁有":"｜🐾 2");
    b.onclick=()=>selectItem(item);

    $("items").appendChild(b);
  });
}

function selectItem(item){
  selectedItem=item;

  wardrobePreview.set({
    ...profile,
    [item.type]:item.value
  });

  $("selectedName").textContent=item.name;

  const bought=item.free||owned.has(item.id);

  $("equipBtn").textContent=
    bought?"穿戴造型":"兌換並穿戴（2點）";

  $("equipBtn").disabled=!bought&&points<PRICE;
}

document.querySelectorAll("[data-type]").forEach(b=>{
  b.onclick=()=>{
    wardrobeType=b.dataset.type;
    selectedItem=null;

    $("equipBtn").disabled=true;
    $("selectedName").textContent="選擇造型";

    wardrobePreview.set(profile);
    renderItems();
  };
});

$("equipBtn").onclick=()=>{
  if(!selectedItem)return;

  const item=selectedItem;

  if(!item.free&&!owned.has(item.id)){
    if(points<PRICE){
      toast("貓咪點數不足");
      return;
    }

    points-=PRICE;
    owned.add(item.id);
  }

  profile[item.type]=item.value;

  rebuildPlayer();
  wardrobePreview.set(profile);
  renderItems();
  selectItem(item);

  updateHUD();
  saveGame();
  toast("造型已更換！");
};

$("bagBtn").onclick=()=>showWardrobe("bag");

// ==================================================
// 34｜集點卡
// ==================================================

$("stampBtn").onclick=()=>{
  if(!started)return;

  let html=`
    <p>累積收集：${captured.size+rewarded.size*3} / 42</p>
    <p>剩餘點數：${points}</p>
    <p>已兌換造型：${owned.size} / 21</p>
    <p class="muted">每列前三格為野生貓咪，後三格為答題獎勵。</p>
  `;

  eras.forEach((era,i)=>{
    html+=`<div class="stampRow"><span>${era.short}</span>`;

    for(let j=0;j<6;j++){
      const yes=j<3?
        captured.has(i*3+j):
        rewarded.has(i);

      html+=`<div class="stamp ${yes?"collected":""}">🐾</div>`;
    }

    html+="</div>";
  });

  $("stampContent").innerHTML=html;
  openModal("stampModal");
};

// ==================================================
// 35｜歷史時間軸
// ==================================================

function updateHUD(){
  $("playerName").textContent="旅人："+(profile.name||"尚未命名");

  $("eraName").textContent=
    eras[currentIsland].name+"｜"+eras[currentIsland].year;

  $("pointText").textContent="🐾 貓咪點數："+points;

  let count=0;

  for(let i=0;i<3;i++){
    if(captured.has(currentIsland*3+i))count++;
  }

  $("catText").textContent=`島上貓咪：${count}/3`;

  $("quizText").textContent="答題："+
    (rewarded.has(currentIsland)?"已通過":
      quizStatus[currentIsland]===false?"答錯":"尚未挑戰");

  $("progressText").textContent=
    `探索島嶼：${visited.size}/7`;

  $("discoverText").textContent=
    `歷史景觀：${discovered.size}/21`;

  $("timelineTrack").innerHTML=eras.map((era,i)=>`
    <div class="era
      ${visited.has(i)?"visited":""}
      ${currentIsland===i?"current":""}
      ${rewarded.has(i)?"done":""}">
      <div class="dot">${rewarded.has(i)?"✓":i+1}</div>
      <div>${era.name}</div>
      <div class="year">${era.year}</div>
    </div>
  `).join("");
}

// ==================================================
// 36｜遊戲存檔
// ==================================================

function saveGame(){
  if(!started)return;

  try{
    localStorage.setItem(SAVE_KEY,JSON.stringify({
      profile,points,currentIsland,
      gameTime,autoTime,
      owned:[...owned],
      captured:[...captured],
      rewarded:[...rewarded],
      visited:[...visited],
      notes:[...notes],
      discovered:[...discovered],
      quizStatus
    }));
  }catch(e){
    console.warn("存檔失敗",e);
  }
}

function refreshCollected(){
  islands.forEach(island=>{
    island.cats.forEach(c=>dispose(c.g));
    island.cats=[];
    createIslandCats(island);

    island.quizRing.material.color.set(
      rewarded.has(island.index)?0x8ac67b:0xffd46f
    );
  });
}

$("startBtn").onclick=()=>{
  const name=$("nameInput").value.trim();

  if(!name){
    toast("請先輸入旅人名稱");
    return;
  }

  if(localStorage.getItem(SAVE_KEY)&&
    !confirm("確定開始新旅行並覆蓋原本存檔？"))return;

  profile={
    name,
    hair:$("hairInput").value,
    bottom:$("bottomInput").value,
    clothes:C.white,
    bag:null,
    pet:null
  };

  points=0;
  owned.clear();
  captured.clear();
  rewarded.clear();
  visited.clear();
  notes.clear();
  discovered.clear();
  quizStatus=Array(7).fill(null);

  gameTime=480;
  autoTime=true;

  refreshCollected();

  started=true;
  $("startModal").classList.remove("open");
  activeModal=null;

  beginTransition(0);
};

$("continueBtn").disabled=!localStorage.getItem(SAVE_KEY);

$("continueBtn").onclick=()=>{
  try{
    const data=JSON.parse(localStorage.getItem(SAVE_KEY));
    if(!data)return;

    profile=data.profile;
    points=data.points;
    gameTime=data.gameTime;
    autoTime=data.autoTime;

    owned=new Set(data.owned);
    captured=new Set(data.captured);
    rewarded=new Set(data.rewarded);
    visited=new Set(data.visited);
    notes=new Set(data.notes);
    discovered=new Set(data.discovered||[]);
    quizStatus=data.quizStatus;

    refreshCollected();

    started=true;
    $("startModal").classList.remove("open");
    activeModal=null;

    beginTransition(clamp(data.currentIsland,0,6));

  }catch(e){
    toast("存檔無法讀取，請開始新旅行");
  }
};

window.addEventListener("beforeunload",saveGame);
setInterval(saveGame,15000);

// ==================================================
// 37｜p5.js彩帶
// ==================================================

let confetti=[];

function launchConfetti(){
  confetti=[];

  for(let i=0;i<160;i++){
    confetti.push({
      x:innerWidth/2+(Math.random()-.5)*150,
      y:innerHeight*.35,
      vx:(Math.random()-.5)*17,
      vy:-5-Math.random()*12,
      angle:Math.random()*6.28,
      spin:(Math.random()-.5)*.3,
      life:180,
      color:[
        "#f2a9bb","#f7d58a","#acd48d",
        "#a4d6ed","#c7b0e6"
      ][i%5]
    });
  }
}

new p5(p=>{
  p.setup=()=>{
    const c=p.createCanvas(innerWidth,innerHeight);
    c.parent("effects");
    p.pixelDensity(1);
  };

  p.draw=()=>{
    p.clear();

    const dt=Math.min(p.deltaTime/16.67,3);

    confetti.forEach(a=>{
      a.x+=a.vx*dt;
      a.y+=a.vy*dt;
      a.vy+=.17*dt;
      a.angle+=a.spin*dt;
      a.life-=dt;

      p.push();
      p.translate(a.x,a.y);
      p.rotate(a.angle);
      p.noStroke();
      p.fill(a.color);
      p.rect(-4,-2,8,5,1);
      p.pop();
    });

    confetti=confetti.filter(a=>a.life>0);
  };

  p.windowResized=()=>{
    p.resizeCanvas(innerWidth,innerHeight);
  };
});

// ==================================================
// 38｜環境動畫
// ==================================================

function updateEnvironment(dt,t){
  waterfalls.forEach(w=>{
    w.strips.forEach((s,i)=>{
      s.position.y=-((t*3+i*1.7)%w.len);
    });
  });

  clouds.forEach(c=>{
    c.g.position.x=c.x+Math.sin(t*.045+c.phase)*4;
    c.g.position.z=c.z+Math.cos(t*.04+c.phase)*2;
  });

  islands.forEach(island=>{
    const active=island.index===currentIsland;

    island.portals.forEach(p=>{
      p.ring.material.emissiveIntensity=
        1.3+Math.sin(t*3)*.5;

      p.glow.material.opacity=
        .3+Math.sin(t*3)*.1;
    });

    island.quizGem.position.y=.8+Math.sin(t*2)*.15;
    island.quizGem.rotation.y=t*.8;

    if(active){
      if(!activeModal)updateNPC(island,dt,t);

      island.cats.forEach(cat=>{
        wander(island,cat,dt,t,.85,true);
      });
    }
  });
}

// ==================================================
// 39｜3D座標轉換成p5.js畫面座標
// ==================================================

function project(position){
  const v=position.clone().project(camera);

  return {
    x:(v.x*.5+.5)*innerWidth,
    y:(-.5*v.y+.5)*innerHeight,
    visible:v.z>=-1&&v.z<=1
  };
}

function localToWorld(island,pos){
  return island.g.localToWorld(pos.clone());
}

// ==================================================
// 40｜p5.js標籤與遊戲主迴圈
// ==================================================

new p5(p=>{

  const occupied=[];

  function label(text,pos,color="#fffaf0",size=12){
    const s=project(pos);

    if(!s.visible||
      s.x<0||s.x>innerWidth||
      s.y<0||s.y>innerHeight)return;

    p.textSize(size);

    const w=p.textWidth(text)+18;
    const h=24;

    const rect={
      x:s.x-w/2,
      y:s.y-h/2,
      w,h
    };

    // 避免標籤彼此重疊
    if(occupied.some(r=>
      rect.x<r.x+r.w&&
      rect.x+rect.w>r.x&&
      rect.y<r.y+r.h&&
      rect.y+rect.h>r.y
    ))return;

    occupied.push(rect);

    p.noStroke();
    p.fill(color);
    p.rect(rect.x,rect.y,w,h,9);

    p.fill("#62594d");
    p.textAlign(p.CENTER,p.CENTER);
    p.text(text,s.x,s.y);
  }

  function drawLabels(){
    if(!started||transition||activeModal)return;

    occupied.length=0;

    const island=islands[currentIsland];

    // 遠距離：只顯示七座島的名稱
    if(overview||viewSize>75){
      islands.forEach(a=>{
        label(
          eras[a.index].name,
          a.g.position.clone().add(V(0,8.5,0)),
          a.index===currentIsland?"#e2f1c9":"#fffaf0",
          12
        );
      });

      return;
    }

    // 中距離：只顯示目前島嶼名稱
    if(viewSize>46){
      label(
        eras[currentIsland].name,
        island.g.position.clone().add(V(0,9,0))
      );
      return;
    }

    // 近距離：只顯示玩家附近的互動物件
    const near=viewSize<24?7:4.5;

    island.portals.forEach(a=>{
      if(player.position.distanceTo(a.g.position)<near){
        label(
          a.direction<0?"PAST · 過去":"FUTURE · 未來",
          worldPosition(a.g).add(V(0,.8,0)),
          a.direction<0?"#f8d1d4":"#d2eafa"
        );
      }
    });

    if(player.position.distanceTo(island.quiz)<near){
      label(
        rewarded.has(currentIsland)?"✓ 歷史挑戰":"歷史挑戰",
        localToWorld(island,island.quiz).add(V(0,1.4,0))
      );
    }

    if(player.position.distanceTo(island.npc.g.position)<near){
      label(
        eras[currentIsland].npc+" · E",
        worldPosition(island.npc.g).add(V(0,2.2,0))
      );
    }

    if(player.position.distanceTo(island.shopPos)<near+1.5){
      label(
        eras[currentIsland].shop+" · E",
        localToWorld(island,island.spawn).add(V(0,2.6,0))
      );
    }

    island.features.forEach(f=>{
      if(player.position.distanceTo(f.pos)<3.5){
        label(
          f.name+" · E",
          worldPosition(f.g).add(V(0,1.6,0))
        );
      }
    });

    island.cats.forEach(cat=>{
      if(player.position.distanceTo(cat.g.position)<2.6){
        label(
          "🐾 E 收集",
          worldPosition(cat.g).add(V(0,1.1,0))
        );
      }
    });
  }

  function drawTransition(){
    if(!transition)return;

    const t=transition.elapsed;

    if(t<.56){
      const a=210*(1-Math.abs(t-.28)/.28);
      p.noStroke();
      p.fill(255,250,235,clamp(a,0,255));
      p.rect(0,0,p.width,p.height);
    }

    if(t<.55)return;

    let alpha=255;

    if(t<.75)alpha=255*smooth((t-.55)/.2);
    if(t>1.75)alpha=255*(1-smooth((t-1.75)/.95));

    const s=project(
      worldPosition(player).add(V(0,2.5,0))
    );

    p.textAlign(p.CENTER,p.CENTER);
    p.textStyle(p.BOLD);
    p.textSize(27);

    const text=eras[currentIsland].name;
    const w=p.textWidth(text)+55;

    p.noStroke();
    p.fill(255,250,235,alpha*.94);
    p.rect(s.x-w/2,s.y-40,w,76,17);

    p.fill(95,82,64,alpha);
    p.text(text,s.x,s.y-9);

    p.textSize(14);
    p.textStyle(p.NORMAL);
    p.text(eras[currentIsland].year,s.x,s.y+20);
  }

  p.setup=()=>{
    const c=p.createCanvas(innerWidth,innerHeight);
    c.parent("hud");
    p.pixelDensity(1);

    // 七座島同時存在
    for(let i=0;i<7;i++){
      buildIsland(i);
    }

    // 遠處漂浮的雲朵
    for(let i=0;i<12;i++){
      makeCloud(
        -65+Math.random()*125,
        7+Math.random()*10,
        -65+Math.random()*100,
        .7+Math.random()*1.1
      );
    }

    // 水面微小波紋
    for(let i=0;i<80;i++){
      const x=(Math.random()-.5)*170;
      const z=(Math.random()-.5)*150;

      const m=box(scene,
        1+Math.random()*2,.015,.08,
        x,-8.97,z,0xc6eef0);

      m.castShadow=false;
      waterLines.push({m,x,phase:Math.random()*6.28});
    }

    rebuildPlayer();
    focus.copy(worldPosition(player));

    updateHUD();
    openModal("startModal");
  };

  p.draw=()=>{
    const dt=Math.min(p.deltaTime/1000,.05);
    const t=p.millis()/1000;

    p.clear();

    updateTransition(dt);
    updateTime(dt,t);
    updateEnvironment(dt,t);
    updatePlayer(dt,t);
    updateCamera(dt);

    waterLines.forEach(a=>{
      a.m.position.x=a.x+Math.sin(t*.3+a.phase)*.6;
    });

    renderer.render(scene,camera);

    drawLabels();
    drawTransition();

    if(activeModal==="startModal")startPreview.render();
    if(activeModal==="wardrobeModal")wardrobePreview.render();
  };

  p.windowResized=()=>{
    p.resizeCanvas(innerWidth,innerHeight);
    renderer.setSize(innerWidth,innerHeight);

    camera.aspect=innerWidth/innerHeight;
    camera.updateProjectionMatrix();
  };
});
