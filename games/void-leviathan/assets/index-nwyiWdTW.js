(function(){const e=document.createElement("link").relList;if(e&&e.supports&&e.supports("modulepreload"))return;for(const a of document.querySelectorAll('link[rel="modulepreload"]'))s(a);new MutationObserver(a=>{for(const r of a)if(r.type==="childList")for(const l of r.addedNodes)l.tagName==="LINK"&&l.rel==="modulepreload"&&s(l)}).observe(document,{childList:!0,subtree:!0});function t(a){const r={};return a.integrity&&(r.integrity=a.integrity),a.referrerPolicy&&(r.referrerPolicy=a.referrerPolicy),a.crossOrigin==="use-credentials"?r.credentials="include":a.crossOrigin==="anonymous"?r.credentials="omit":r.credentials="same-origin",r}function s(a){if(a.ep)return;a.ep=!0;const r=t(a);fetch(a.href,r)}})();let E=null;function R(n){return new Promise((e,t)=>{const s=new Image;s.onload=()=>e(s),s.onerror=()=>t(new Error(`Failed to load image: ${n}`)),s.src=n})}async function U(){if(E)return E;const[n,e,t]=await Promise.all([R("./assets/void_leviathan_sprite_512.png"),R("./assets/void_leviathan_portrait_512.png"),R("./assets/void_leviathan_concept_16x9.jpg")]);return E={leviathanSprite:n,leviathanPortrait:e,conceptBg:t},E}class J{ctx=null;enabled=!0;ensure(){if(!this.enabled)return null;if(!this.ctx){const e=window.AudioContext||window.webkitAudioContext;if(!e)return null;this.ctx=new e}return this.ctx.state==="suspended"&&this.ctx.resume(),this.ctx}unlock(){this.ensure()}playTone(e,t,s,a,r=.08,l=0){const h=this.ensure();if(!h)return;const o=h.currentTime+l,i=h.createOscillator(),c=h.createGain();i.type=a,i.frequency.setValueAtTime(e,o),i.frequency.exponentialRampToValueAtTime(Math.max(20,t),o+s),c.gain.setValueAtTime(1e-4,o),c.gain.linearRampToValueAtTime(r,o+.012),c.gain.exponentialRampToValueAtTime(1e-4,o+s),i.connect(c),c.connect(h.destination),i.start(o),i.stop(o+s+.02)}playTorpedo(e){e?(this.playTone(460,190,.14,"sawtooth",.045),this.playTone(720,320,.1,"triangle",.035,.02)):(this.playTone(320,95,.15,"sawtooth",.055),this.playTone(180,65,.16,"sine",.05,.01))}playExplosion(e=!1){const t=e?.36:.19;this.playTone(e?120:165,28,t,"sawtooth",e?.1:.06),this.playTone(e?85:110,22,t*1.1,"triangle",e?.09:.05,.02)}playInfect(){this.playTone(280,620,.18,"sine",.06),this.playTone(420,880,.16,"triangle",.05,.07)}playDash(){this.playTone(160,520,.22,"sine",.075),this.playTone(220,740,.18,"triangle",.05,.03)}playOverheat(){this.playTone(540,380,.16,"square",.05),this.playTone(480,310,.18,"square",.05,.18)}playIceCool(){this.playTone(620,1080,.2,"sine",.06)}playPodImpact(){this.playTone(150,34,.34,"sawtooth",.11),this.playTone(90,26,.4,"sine",.1,.01)}playUpgrade(){this.playTone(320,480,.11,"triangle",.07),this.playTone(480,720,.14,"triangle",.07,.09),this.playTone(720,960,.18,"sine",.07,.18)}playClick(){this.playTone(480,340,.05,"triangle",.04)}playVictory(){[262,330,392,523].forEach((t,s)=>this.playTone(t,t*1.02,.22,"triangle",.07,s*.11))}playDefeat(){[310,260,210,155].forEach((t,s)=>this.playTone(t,t*.94,.25,"sawtooth",.06,s*.12))}}const v=new J,ee={palette:{background:"#15131a",radiatorGlow:"#ff5e3a",plasmaExhaust:"#a9c8ff"}},te={visualDirection:ee},k=te.visualDirection.palette;function P(n,e){return!((e.biomass??0)>n.biomass||(e.ore??0)>n.oreStock||(e.ice??0)>n.iceStock||(e.genes??0)>n.genes)}function B(n,e){return P(n,e)?(n.biomass-=e.biomass??0,n.oreStock-=e.ore??0,n.iceStock-=e.ice??0,n.genes-=e.genes??0,!0):!1}function G(n){const e=[];return n.biomass&&e.push(`${n.biomass}🧬`),n.ore&&e.push(`${n.ore}🪨`),n.ice&&e.push(`${n.ice}❄️`),n.genes&&e.push(`${n.genes}🧫`),e.join(" ")}const O=[{stage:1,name:"深空幼鯨",en:"Void Juvenile",lengthMeters:320,wingspanMeters:210,massText:"42 萬噸",requiredGrowth:0,evolveCost:{},spriteScale:.72,escortTorpedoes:0,description:"剛脫離母星重力井的幼年星艦生物，需分別吞噬生質、小行星礦石與彗星水冰來擴張甲殼與器官。"},{stage:2,name:"巡航幼母體",en:"Orbital Adolescent",lengthMeters:1200,wingspanMeters:820,massText:"1,400 萬噸",requiredGrowth:180,evolveCost:{biomass:180,ore:20,ice:16,genes:1},spriteScale:.82,escortTorpedoes:2,description:"十字四翼紅外毛細血管網成形，背腹魚雷槽開始孕育第一批無翼骨鑽活體魚雷。"},{stage:3,name:"軌道掠食者",en:"LEO Predator Carrier",lengthMeters:2600,wingspanMeters:1750,massText:"6,800 萬噸",requiredGrowth:620,evolveCost:{biomass:560,ore:55,ice:45,genes:3},spriteScale:.92,escortTorpedoes:4,description:"前腹蜂巢空投艙全面啟用，能懸停於近地軌道傾瀉燒蝕孢子囊掠食殖民衛星。"},{stage:4,name:"深空寄生巨鯨母艦",en:"Void Brood Leviathan",lengthMeters:4200,wingspanMeters:2800,massText:"1.8 億噸",requiredGrowth:1650,evolveCost:{biomass:1500,ore:140,ice:120,genes:7},spriteScale:1,escortTorpedoes:6,description:"小行星級完全體生物航母！體長 4.2 公里、十字翼展 2.8 公里，足以令整座星區艦隊戰慄。"},{stage:5,name:"星域吞噬古神",en:"Apex Sector Behemoth",lengthMeters:8400,wingspanMeters:5600,massText:"9.6 億噸",requiredGrowth:3900,evolveCost:{biomass:3800,ore:320,ice:280,genes:15},spriteScale:1.08,escortTorpedoes:8,description:"超越已知生物尺度上限的活體星際要塞，周身環繞感染護衛艦與雙層紅外熔岩光環。"}],L=[{id:"ice_rock_armor",name:"冰岩複合裝甲",en:"Ice-Rock Carapace",icon:"🛡️",color:"#9e89ad",maxLevel:10,materialTag:"主食：🪨 冰岩礦石",lore:"分泌樹脂黏合「小行星礦石」構築抗射線防護殼，專靠礦石強化。",effectText:n=>`微隕石磨損 -${Math.min(72,(n-1)*8)}%｜遠征護甲戰力 +${(n-1)*14}%`,upgradeCost:n=>({ore:Math.round(8*Math.pow(1.45,n-1)),biomass:Math.round(35*Math.pow(1.4,n-1))})},{id:"cruciform_radiators",name:"十字脈管散熱翼",en:"Cruciform Radiators",icon:"🔥",color:"#ff5e3a",maxLevel:10,materialTag:"主食：❄️ 彗星水冰",lore:"透過「彗星水冰」冷卻循環擴張四翼紅外散熱脈管，專靠水冰強化。",effectText:n=>`過熱臨界 ${780+(n-1)*35} K｜被動排熱 ${(6.5+(n-1)*2.1).toFixed(1)} K/秒`,upgradeCost:n=>({ice:Math.round(8*Math.pow(1.45,n-1)),biomass:Math.round(35*Math.pow(1.4,n-1))})},{id:"dorsal_ventral_bays",name:"背腹寄生魚雷槽",en:"Void Scourge Bays",icon:"🚀",color:"#d772ff",maxLevel:10,materialTag:"主食：🧬 生質",lore:"純有機血肉發射腔，消耗「生質」擴增魚雷攔截速率與太空火力。",effectText:n=>`自動攔截漂流物每 ${Math.max(4,15-n)} 秒｜遠征火力 +${(n-1)*16}%`,upgradeCost:n=>({biomass:Math.round(85*Math.pow(1.48,n-1))})},{id:"ventral_drop_bay",name:"前腹軌道空投艙",en:"Orbital Drop-Pod Bay",icon:"☄️",color:"#ff9642",maxLevel:10,materialTag:"主食：🧬 生質 ＋ 🪨 礦石",lore:"巨型蜂巢腹腔（生質育繭＋礦石燒蝕防熱甲），解鎖高階空投蟲群。",effectText:n=>`孵化速度 +${(n-1)*18}%｜遠征上限 ${4+n*2} 單位｜解鎖 T${n>=5?3:n>=2?2:1}`,upgradeCost:n=>({biomass:Math.round(70*Math.pow(1.48,n-1)),ore:Math.round(5*Math.pow(1.42,n-1))})},{id:"sphincter_thrusters",name:"尾端四聯電漿噴口",en:"Sphincter Thrusters",icon:"⚡",color:"#a9c8ff",maxLevel:10,materialTag:"主食：❄️ 彗星水冰 ＋ 🪨 礦石",lore:"以「彗星水冰」為反應質量並以「礦石」強化耐熱括約肌噴嘴。",effectText:n=>`巡航生質 +${(n-1)*24}%｜遠征耗時縮短 ${Math.min(45,(n-1)*5)}%`,upgradeCost:n=>({ice:Math.round(6*Math.pow(1.45,n-1)),ore:Math.round(6*Math.pow(1.45,n-1))})}],F=[{id:"resin_regen",name:"樹脂自癒甲殼",icon:"🪨",geneCost:2,reqStage:1,desc:"冰岩裝甲每分鐘自動緩慢回修 +3%，休眠偽裝時回修效率加倍。"},{id:"thermal_incubator",name:"紅外餘熱催孵",icon:"🌡️",geneCost:2,reqStage:1,desc:"處於最佳代謝體溫區間（350–680 K）時，孵化速度額外 +35%。"},{id:"cryo_digestion",name:"超低溫彗星消化胃",icon:"❄️",geneCost:3,reqStage:2,desc:"攔截或投餵彗星水冰時，額外轉化 +28 生質與 +18 體長成長。"},{id:"auto_harvester",name:"複眼鎖定自動收割",icon:"👁️",geneCost:4,reqStage:2,desc:"背腹魚雷槽自動鎖定深空漂流物頻率提高，漂流物（冰/礦/生質）採集量 +50%。"},{id:"parasite_beacon",name:"寄生奪艦信標",icon:"👾",geneCost:5,reqStage:3,desc:"軌道遠征帶回稀有基因樣本機率 +25%，所有資源戰利品 +30%。"},{id:"twin_brood",name:"蜂巢雙胎分裂",icon:"🥚",geneCost:6,reqStage:3,desc:"孵化任何魚雷或空投孢子囊完成時，有 35% 機率額外多產出 1 枚。"},{id:"void_metabolism",name:"零重力永動代謝",icon:"🌌",geneCost:8,reqStage:4,desc:"離線深空巡航收益上限延長至 24 小時，且總產出倍率 ×1.6。"}],_=[{id:"torp_explosive",category:"torpedo",tier:1,name:"烈爆破盾魚雷",en:"Explosive Bio-Torpedo",icon:"🔥",color:"#ff7048",biomassCost:24,hatchSec:12,power:28,reqDropBayLv:1,desc:"雙液高能爆轟彈頭，撕裂敵艦護盾與軌道防線。"},{id:"torp_parasitic",category:"torpedo",tier:1,name:"破甲寄生魚雷",en:"Parasitic Boarding Torpedo",icon:"🦠",color:"#d772ff",biomassCost:32,hatchSec:16,power:38,reqDropBayLv:1,desc:"骨鑽融穿敵艦船殼灌入突擊蟲，奪艦並大幅提升戰力。"},{id:"pod_drone",category:"pod",tier:1,name:"T1 先遣建巢囊",en:"Pioneer Hive Pod",icon:"🟣",color:"#b05ce8",biomassCost:36,hatchSec:18,power:42,reqDropBayLv:1,desc:"內載工蜂全能種子，落地侵蝕地表建立採集前哨。"},{id:"pod_assault",category:"pod",tier:1,name:"T1 突擊登陸囊",en:"Assault Swarm Pod",icon:"🪲",color:"#e05043",biomassCost:44,hatchSec:20,power:56,reqDropBayLv:1,desc:"異化蟲群＋自爆蟲混編，落地瞬清地表防空陣地。"},{id:"pod_acid",category:"pod",tier:2,name:"T2 酸液砲甲獸繭",en:"Acid Artillery Cocoon",icon:"🧪",color:"#76e872",biomassCost:88,hatchSec:32,power:125,reqDropBayLv:2,desc:"厚甲碳化重繭，破繭後遠距溶穿人類重裝堡壘與坦克。"},{id:"pod_lurker",category:"pod",tier:2,name:"T2 寄生潛伏者繭",en:"Lurker Spine Cocoon",icon:"🦂",color:"#9b59b6",biomassCost:96,hatchSec:36,power:142,reqDropBayLv:3,desc:"潛地穿刺地刺突襲敵軍裝甲縱隊，極難被攔截。"},{id:"pod_ultralisk",category:"pod",tier:3,name:"T3 破城雷獸重繭",en:"Siege Ultralisk Pod",icon:"🦏",color:"#ff9642",biomassCost:210,hatchSec:55,power:340,reqDropBayLv:5,desc:"35 公尺級重型燒蝕空投繭，落地動能震碎城牆並橫掃戰場。"},{id:"pod_broodlord",category:"pod",tier:3,name:"T3 大氣寄生王蟲繭",en:"Atmospheric Broodlord Pod",icon:"👑",color:"#f5c25b",biomassCost:240,hatchSec:60,power:390,reqDropBayLv:5,desc:"行星大氣制空旗艦生物，全面統御地表蟲群斬首敵方指揮核心。"}],A=[{id:"ice_belt",code:"ZONE 01",name:"幽影彗星冰礦帶",en:"Umbra Comet Belt",reqStage:1,durationSec:25,recommendedPower:65,specialtyTag:"主產 ❄️水冰・🪨礦石",biomassMin:50,biomassMax:85,oreMin:9,oreMax:15,iceMin:10,iceMax:16,growthReward:42,geneChance:.4,geneMax:1,armorWear:5,heatGain:32,planetColor:"#4a6b8c",atmosphereColor:"#a9c8ff",desc:"無人冰岩小行星帶，專門補貨「彗星水冰」與「冰岩礦石」強化散熱翼、噴口與裝甲。",logSnippets:["骨鑽魚雷擊碎富冰小行星核，滿載純淨彗星水冰與碎岩回艦！","先遣工蜂囊在暗礁表層建立微型採集瘤，帶回大量礦石與水冰。"]},{id:"kepler_outpost",code:"ZONE 02",name:"凱普勒前哨星",en:"Kepler Outpost IV",reqStage:1,durationSec:40,recommendedPower:170,specialtyTag:"主產 🧬海量生質",biomassMin:220,biomassMax:320,oreMin:6,oreMax:10,iceMin:5,iceMax:9,growthReward:95,geneChance:.65,geneMax:2,armorWear:10,heatGain:55,planetColor:"#3f5a78",atmosphereColor:"#6ca8e6",desc:"人類邊境農業前哨星，地表儲備海量「生質」，最適合擴充魚雷槽與孵化大軍。",logSnippets:["寄生魚雷咬穿巡邏護衛艦裝甲，成功奪取艦體能源核心。","燒蝕空投囊直擊前哨農牧區，大量生質已透過王蟲回運入胃。"]},{id:"anvil_forge",code:"ZONE 03",name:"鐵砧重工衛星",en:"Anvil Forge Moon",reqStage:2,durationSec:60,recommendedPower:390,specialtyTag:"主產 🪨重礦・🧫基因",biomassMin:360,biomassMax:520,oreMin:26,oreMax:40,iceMin:12,iceMax:20,growthReward:195,geneChance:.88,geneMax:3,armorWear:15,heatGain:78,planetColor:"#6b4738",atmosphereColor:"#e68c53",desc:"重工業冶煉衛星，盛產高密度「冰岩礦石」與高純度「基因突變樣本」。",logSnippets:["酸液砲甲獸熔穿軌道防空砲台，前腹蜂巢順利掠奪冶煉廠重礦。","熔煉區下層檢獲人類生化實驗樣本，已送入母艦基因庫解析。"]},{id:"wreck_graveyard",code:"ZONE 04",name:"巡洋艦殘骸墓場",en:"Federal Cruiser Graveyard",reqStage:3,durationSec:85,recommendedPower:780,specialtyTag:"主產 ❄️冷卻冰・🧬生質・🧫基因",biomassMin:820,biomassMax:1180,oreMin:34,oreMax:50,iceMin:38,iceMax:56,growthReward:390,geneChance:1,geneMax:4,armorWear:20,heatGain:105,planetColor:"#4c3e66",atmosphereColor:"#d772ff",desc:"戰後漂流的巨艦殘骸帶，蘊藏大量低溫冷卻水冰、艦體生質與高階基因樣本。",logSnippets:["破甲寄生群成功癱瘓自動防禦無畏艦，將整座船塢生質與冷卻液吞噬殆盡。","母艦吸收反應爐冷卻水冰，十字散熱翼短暫呈現熾白紅外輝光。"]},{id:"aegis_prime",code:"ZONE 05",name:"神盾星區首府星",en:"Aegis Citadel Prime",reqStage:4,durationSec:110,recommendedPower:1550,specialtyTag:"全資源超量豐收",biomassMin:1850,biomassMax:2550,oreMin:75,oreMax:110,iceMin:75,iceMax:110,growthReward:780,geneChance:1,geneMax:6,armorWear:26,heatGain:135,planetColor:"#5c2d4a",atmosphereColor:"#ff5e3a",desc:"人類星區司令部所在行星，唯有完全體 4.2km 巨鯨母艦與 T3 重繭軍團足以吞噬。",logSnippets:["破城雷獸重繭如流星雨砸碎行星護盾發生器，紫色菌毯覆蓋整座首都大陸！","大氣寄生王蟲壓制軌道防空網，母艦完成史詩級行星全資源收割。"]}];function I(n){return O.find(e=>e.stage===n)??O[0]}function C(n){return O.find(e=>e.stage===n+1)??null}function w(n){return _.find(e=>e.id===n)??_[0]}function $(n){return A.find(e=>e.id===n)??A[0]}function x(n){const e=n.organs.ice_rock_armor??1,t=n.organs.cruciform_radiators??1,s=n.organs.dorsal_ventral_bays??1,a=n.organs.ventral_drop_bay??1,r=n.organs.sphincter_thrusters??1,l=Z=>n.mutations.includes(Z),h=780+(t-1)*35,o=350,i=Math.min(h-90,680+(t-1)*15),c=n.tempK>=o&&n.tempK<=i&&!n.dormant,d=n.tempK>=h*.94,m=(6.5+(t-1)*2.1)*(n.dormant?2.1:1),g=32+(t-1)*9,f=1+(n.stage-1)*.55,T=n.stomachPct>20?1:.45,M=d?.45:c?1.35:1,b=n.dormant?.35:1,p=l("void_metabolism")?1.6:1,y=(1.45+(r-1)*.55)*f*T*M*b*p,D=(.42+(r-1)*.14)*(n.stomachPct>30?1:.3)*M*(n.dormant?.25:1),K=(1+(a-1)*.18)*(c&&l("thermal_incubator")?1.35:c?1.15:1)*(d?.45:1),j=4+a*2,z=Math.max(.55,1-(r-1)*.05),Q=1+(e-1)*.14+(s-1)*.16,V=Math.max(4,15-s)*(l("auto_harvester")?.72:1),X=Math.min(.72,(e-1)*.08),Y=l("auto_harvester")?1.5:1;return{maxTempK:h,optimalMinK:o,optimalMaxK:i,inOptimalTemp:c,isOverheated:d,passiveCoolingPerSec:m,manualCoolAmount:g,biomassPerSec:y,growthPerSec:D,hatchSpeedMult:K,maxExpeditionSlots:j,expeditionTimeMult:z,organPowerMult:Q,autoInterceptSec:V,armorWearResist:X,driftHarvestMult:Y,hasMut:l}}class se{canvas;ctx;assets;getSave;callbacks;width=390;height=300;dpr=1;rafId=null;lastTs=0;elapsed=0;running=!1;shipX=195;shipY=148;shipPulse=0;thrustBoost=0;scanWave=0;evolveFlash=0;nextDriftId=1;driftSpawnTimer=2.5;autoInterceptTimer=8;stars=[];drifts=[];torpedoes=[];outboundPods=[];particles=[];rings=[];callouts=[];constructor(e,t,s,a){this.canvas=e,this.ctx=e.getContext("2d"),this.assets=t,this.getSave=s,this.callbacks=a,this.resize(),this.initStars(),this.spawnDrift("ice"),this.canvas.addEventListener("pointerdown",this.onPointerDown),window.addEventListener("resize",this.resize)}resize=()=>{const e=this.canvas.parentElement;if(!e)return;const t=e.getBoundingClientRect();this.width=Math.max(300,t.width),this.height=Math.max(175,t.height),this.dpr=Math.min(window.devicePixelRatio||1,2),this.canvas.width=Math.round(this.width*this.dpr),this.canvas.height=Math.round(this.height*this.dpr),this.ctx.setTransform(this.dpr,0,0,this.dpr,0,0),this.shipX=this.width*.51,this.shipY=this.height*.49};initStars(){this.stars=[];const e=["#ffffff","#a9c8ff","#d772ff","#ffcab0"];for(let t=0;t<64;t++)this.stars.push({x:Math.random()*this.width,y:Math.random()*this.height,r:.6+Math.random()*1.6,speed:6+Math.random()*26,alpha:.25+Math.random()*.7,color:e[t%e.length]})}start(){this.running||(this.running=!0,this.lastTs=performance.now(),this.loop(this.lastTs))}destroy(){this.running=!1,this.rafId!==null&&(cancelAnimationFrame(this.rafId),this.rafId=null),this.canvas.removeEventListener("pointerdown",this.onPointerDown),window.removeEventListener("resize",this.resize)}spawnDrift(e){if(this.drifts.length>=4)return;const t=Math.random(),s=e??(t<.4?"ice":t<.75?"ore":"wreck"),a=Math.random()<.5,r=a?-22:this.width+22,l=34+Math.random()*(this.height-82),h=(a?1:-1)*(16+Math.random()*18),o=(Math.random()-.5)*10;this.drifts.push({id:this.nextDriftId++,kind:s,x:r,y:l,vx:h,vy:o,r:s==="wreck"?16:14,rot:Math.random()*Math.PI*2,vrot:(Math.random()-.5)*1.2,targeted:!1})}emitZoneEffect(e,t,s){this.shipPulse=1;const a=this.currentShipDrawSize();let r=this.shipX,l=this.shipY;if(e==="head")r-=a*.3,l+=a*.08,this.scanWave=1;else if(e==="radiators"){l-=a*.1;for(let h=0;h<16;h++){const o=Math.PI*2*h/16;this.particles.push({x:this.shipX,y:this.shipY,vx:Math.cos(o)*75,vy:Math.sin(o)*65,life:.55,maxLife:.55,size:4,color:k.radiatorGlow})}}else if(e==="drop_bay")r-=a*.14,l+=a*.22;else if(e==="thrusters"){r+=a*.34,l-=a*.14,this.thrustBoost=1.1;for(let h=0;h<18;h++)this.particles.push({x:r+(Math.random()-.5)*16,y:l+(Math.random()-.5)*16,vx:65+Math.random()*105,vy:-35+(Math.random()-.5)*65,life:.45+Math.random()*.25,maxLife:.7,size:3.5+Math.random()*3,color:k.plasmaExhaust})}else if(e==="torpedo_bay"){const h=this.drifts.find(o=>!o.targeted);h&&this.launchInterceptorAt(h,!1)}this.rings.push({x:r,y:l,r:8,maxR:e==="head"?130:62,life:.55,maxLife:.55,color:s}),this.callouts.push({x:Math.max(70,Math.min(this.width-70,r)),y:Math.max(30,l-16),text:t,color:s,life:1.3,maxLife:1.3})}triggerFeedEffect(e){const t=e==="ice"?"#a9c8ff":e==="ore"?"#c2b0cc":"#d772ff",s=e==="ice"?"❄️ 吞噬彗星水冰 · 核心降溫":e==="ore"?"🪨 黏合小行星碎石 · 甲殼修復":"🧬 消化胃注入高能生質";this.shipPulse=1;for(let a=0;a<18;a++){const r=Math.random()*Math.PI*2,l=62+Math.random()*32,h=this.shipX+Math.cos(r)*l,o=this.shipY+Math.sin(r)*l;this.particles.push({x:h,y:o,vx:(this.shipX-h)*2.1,vy:(this.shipY-o)*2.1,life:.48,maxLife:.48,size:3.4,color:t})}this.rings.push({x:this.shipX,y:this.shipY,r:16,maxR:78,life:.55,maxLife:.55,color:t}),this.callouts.push({x:this.shipX,y:this.shipY-54,text:s,color:t,life:1.4,maxLife:1.4})}triggerEvolveEffect(e){this.evolveFlash=1.4,this.shipPulse=1.5;for(let t=0;t<42;t++){const s=Math.PI*2*t/42,a=55+Math.random()*145;this.particles.push({x:this.shipX,y:this.shipY,vx:Math.cos(s)*a,vy:Math.sin(s)*a,life:.8+Math.random()*.4,maxLife:1.2,size:3.5+Math.random()*4,color:t%2===0?"#f5c25b":"#d772ff"})}this.rings.push({x:this.shipX,y:this.shipY,r:10,maxR:165,life:.9,maxLife:.9,color:"#f5c25b"}),this.callouts.push({x:this.shipX,y:this.shipY-68,text:`✨ 體型蛻變：${e}`,color:"#f5c25b",life:2,maxLife:2})}triggerExpeditionLaunch(e){const t=Math.max(3,Math.min(12,e)),s=this.currentShipDrawSize(),a=this.shipX-s*.14,r=this.shipY+s*.22;for(let l=0;l<t;l++)this.outboundPods.push({x:a+(Math.random()-.5)*26,y:r+(Math.random()-.5)*12,vx:-48-Math.random()*60,vy:85+Math.random()*65,color:l%2===0?"#ff6f42":"#d772ff",life:1.6});this.rings.push({x:a,y:r,r:8,maxR:68,life:.6,maxLife:.6,color:"#ff6f42"}),this.callouts.push({x:this.shipX,y:this.shipY-58,text:"☄️ 遠征空投蟲群出艙！",color:"#ff9642",life:1.5,maxLife:1.5})}launchInterceptorAt(e,t){e.targeted=!0,v.playTorpedo(!t);const s=Math.atan2(e.y-this.shipY,e.x-this.shipX);this.torpedoes.push({x:this.shipX+(Math.random()-.5)*18,y:this.shipY+(Math.random()-.5)*14,vx:Math.cos(s)*240,vy:Math.sin(s)*240,targetId:e.id,color:e.kind==="ice"?"#a9c8ff":e.kind==="wreck"?"#d772ff":"#ff8a52",life:2.4})}currentShipDrawSize(){const e=this.getSave(),t=I(e.stage);return Math.min(this.width*.64,this.height*.84,245)*t.spriteScale}onPointerDown=e=>{v.unlock();const t=this.canvas.getBoundingClientRect(),s=e.clientX-t.left,a=e.clientY-t.top;for(const i of this.drifts)if(!i.targeted&&Math.hypot(i.x-s,i.y-a)<=i.r+22){this.launchInterceptorAt(i,!1);return}const r=this.currentShipDrawSize(),l=(s-this.shipX)/r,h=(a-this.shipY)/r;if(Math.hypot(l,h)>.52)return;let o="torpedo_bay";l<-.22&&h>-.1&&h<.28?o="head":l<.04&&h>=.16?o="drop_bay":l>.22&&h<.06?o="thrusters":(h<-.15||l>.12&&h>.06)&&(o="radiators"),this.callbacks.onZoneTap(o,s,a)};loop=e=>{if(!this.running)return;const t=Math.min(.05,Math.max(.001,(e-this.lastTs)/1e3));this.lastTs=e,this.elapsed+=t,this.update(t),this.render(),this.rafId=requestAnimationFrame(this.loop)};update(e){const t=this.getSave(),s=x(t);this.shipPulse>0&&(this.shipPulse=Math.max(0,this.shipPulse-e*3.2)),this.thrustBoost>0&&(this.thrustBoost=Math.max(0,this.thrustBoost-e*1.4)),this.scanWave>0&&(this.scanWave=Math.max(0,this.scanWave-e*1.5)),this.evolveFlash>0&&(this.evolveFlash=Math.max(0,this.evolveFlash-e*1.1));const a=t.dormant?.25:1+this.thrustBoost*2.2;for(const o of this.stars)o.x+=o.speed*.72*a*e,o.y-=o.speed*.36*a*e,o.x>this.width+4&&(o.x=-4),o.y<-4&&(o.y=this.height+4);const r=this.currentShipDrawSize(),l=this.shipX+r*.36,h=this.shipY-r*.14;if(!t.dormant&&Math.random()<(this.thrustBoost>0?.9:.32)&&this.particles.push({x:l+(Math.random()-.5)*14,y:h+(Math.random()-.5)*14,vx:36+Math.random()*44,vy:-16+(Math.random()-.5)*18,life:.38+Math.random()*.22,maxLife:.6,size:this.thrustBoost>0?3.8:2.1,color:k.plasmaExhaust}),t.dormant&&Math.random()<.2&&this.particles.push({x:this.shipX+(Math.random()-.5)*r*.6,y:this.shipY+(Math.random()-.5)*r*.4,vx:(Math.random()-.5)*10,vy:-12-Math.random()*14,life:.7,maxLife:.7,size:2.2,color:"#a9e2ff"}),this.driftSpawnTimer-=e,this.driftSpawnTimer<=0&&(this.driftSpawnTimer=5.2+Math.random()*3.5,this.spawnDrift()),!t.dormant&&(this.autoInterceptTimer-=e,this.autoInterceptTimer<=0)){const o=this.drifts.find(i=>!i.targeted);o?(this.launchInterceptorAt(o,!0),this.autoInterceptTimer=s.autoInterceptSec):this.autoInterceptTimer=2}for(let o=this.drifts.length-1;o>=0;o--){const i=this.drifts[o];i.x+=i.vx*e,i.y+=i.vy*e,i.rot+=i.vrot*e,(i.x<-55||i.x>this.width+55||i.y<-45||i.y>this.height+45)&&this.drifts.splice(o,1)}for(let o=this.torpedoes.length-1;o>=0;o--){const i=this.torpedoes[o];i.life-=e;const c=this.drifts.find(d=>d.id===i.targetId);if(c){const d=Math.atan2(c.y-i.y,c.x-i.x);if(i.vx=Math.cos(d)*280,i.vy=Math.sin(d)*280,i.x+=i.vx*e,i.y+=i.vy*e,Math.hypot(c.x-i.x,c.y-i.y)<c.r+10){this.harvestDrift(c),this.torpedoes.splice(o,1);continue}}else i.x+=i.vx*e,i.y+=i.vy*e;Math.random()<.65&&this.particles.push({x:i.x,y:i.y,vx:-i.vx*.08,vy:-i.vy*.08,life:.22,maxLife:.22,size:2.2,color:i.color}),i.life<=0&&this.torpedoes.splice(o,1)}for(let o=this.outboundPods.length-1;o>=0;o--){const i=this.outboundPods[o];i.life-=e,i.x+=i.vx*e,i.y+=i.vy*e,Math.random()<.7&&this.particles.push({x:i.x,y:i.y,vx:-i.vx*.12,vy:-i.vy*.12,life:.28,maxLife:.28,size:2.8,color:"#ff8a47"}),i.life<=0&&this.outboundPods.splice(o,1)}for(let o=this.particles.length-1;o>=0;o--){const i=this.particles[o];i.life-=e,i.x+=i.vx*e,i.y+=i.vy*e,i.life<=0&&this.particles.splice(o,1)}for(let o=this.rings.length-1;o>=0;o--){const i=this.rings[o];i.life-=e,i.r=i.maxR*(1-i.life/i.maxLife),i.life<=0&&this.rings.splice(o,1)}for(let o=this.callouts.length-1;o>=0;o--){const i=this.callouts[o];i.life-=e,i.y-=22*e,i.life<=0&&this.callouts.splice(o,1)}}harvestDrift(e){const t=this.drifts.findIndex(a=>a.id===e.id);t>=0&&this.drifts.splice(t,1);const s=e.kind==="ice"?"#a9c8ff":e.kind==="ore"?"#c2b0cc":"#d772ff";for(let a=0;a<14;a++){const r=Math.random()*Math.PI*2,l=28+Math.random()*88;this.particles.push({x:e.x,y:e.y,vx:Math.cos(r)*l,vy:Math.sin(r)*l,life:.35+Math.random()*.22,maxLife:.58,size:2.8,color:s})}this.rings.push({x:e.x,y:e.y,r:4,maxR:38,life:.35,maxLife:.35,color:s}),this.callouts.push({x:Math.max(60,Math.min(this.width-60,e.x)),y:Math.max(24,e.y-10),text:e.kind==="ice"?"❄️ 捕獲彗星水冰!":e.kind==="ore"?"🪨 採集冰岩礦石!":"🛰️ 吞噬殘骸生質!",color:s,life:1.25,maxLife:1.25}),this.callbacks.onDriftHarvested(e.kind,!1)}render(){const e=this.ctx,t=this.getSave(),s=I(t.stage),a=x(t),r=e.createLinearGradient(0,0,0,this.height);r.addColorStop(0,"#0b0911"),r.addColorStop(.55,k.background),r.addColorStop(1,"#22172a"),e.fillStyle=r,e.fillRect(0,0,this.width,this.height);const l=e.createRadialGradient(this.width*.72,this.height*.24,10,this.width*.72,this.height*.24,this.width*.65);l.addColorStop(0,"rgba(138, 62, 168, 0.16)"),l.addColorStop(.6,"rgba(255, 94, 58, 0.05)"),l.addColorStop(1,"transparent"),e.fillStyle=l,e.fillRect(0,0,this.width,this.height);for(const p of this.stars)e.globalAlpha=p.alpha,e.fillStyle=p.color,e.beginPath(),e.arc(p.x,p.y,p.r,0,Math.PI*2),e.fill();e.globalAlpha=1;const h=this.width*.95,o=this.width*.12,i=this.height+h*.78,c=e.createRadialGradient(o,i,h*.92,o,i,h*1.09);c.addColorStop(0,"#2c3d59"),c.addColorStop(.5,"rgba(124, 174, 240, 0.26)"),c.addColorStop(1,"transparent"),e.fillStyle=c,e.beginPath(),e.arc(o,i,h*1.09,0,Math.PI*2),e.fill(),e.strokeStyle="rgba(169, 200, 255, 0.14)",e.lineWidth=1;const d=10,m=14;e.beginPath(),e.moveTo(d,d+m),e.lineTo(d,d),e.lineTo(d+m,d),e.moveTo(this.width-d-m,d),e.lineTo(this.width-d,d),e.lineTo(this.width-d,d+m),e.moveTo(d,this.height-d-m),e.lineTo(d,this.height-d),e.lineTo(d+m,this.height-d),e.moveTo(this.width-d-m,this.height-d),e.lineTo(this.width-d,this.height-d),e.lineTo(this.width-d,this.height-d-m),e.stroke();for(const p of this.drifts)this.drawDriftObject(e,p);const g=Math.sin(this.elapsed*(t.dormant?1:2))*4.5,f=this.currentShipDrawSize()*(1+this.shipPulse*.045),T=Math.max(0,Math.min(1,(t.tempK-280)/(a.maxTempK-280)));e.save(),e.translate(this.shipX,this.shipY+g);const M=f*.56,b=e.createRadialGradient(0,0,f*.08,0,0,M);if(t.dormant)b.addColorStop(0,"rgba(130, 198, 255, 0.34)"),b.addColorStop(.65,"rgba(92, 134, 196, 0.12)"),b.addColorStop(1,"transparent");else{const p=.85+Math.sin(this.elapsed*(a.isOverheated?14:4.2))*.15;b.addColorStop(0,`rgba(255, 94, 58, ${Math.min(.72,(.14+T*.52)*p)})`),b.addColorStop(.55,`rgba(215, 114, 255, ${.14+t.stage*.03})`),b.addColorStop(1,"transparent")}if(e.fillStyle=b,e.beginPath(),e.arc(0,0,M,0,Math.PI*2),e.fill(),t.stage>=5&&(e.strokeStyle="rgba(245, 194, 91, 0.25)",e.lineWidth=1.5,e.beginPath(),e.ellipse(0,0,f*.56,f*.34,-.35,0,Math.PI*2),e.stroke()),t.dormant?e.filter="saturate(0.45) brightness(0.84) hue-rotate(15deg)":this.evolveFlash>.1&&(e.filter=`brightness(${1+this.evolveFlash*.65})`),e.drawImage(this.assets.leviathanSprite,-f/2,-f/2,f,f),e.filter="none",s.escortTorpedoes>0)for(let p=0;p<s.escortTorpedoes;p++){const y=this.elapsed*.85+Math.PI*2*p/s.escortTorpedoes,D=Math.cos(y)*f*.5,K=Math.sin(y)*f*.28;e.fillStyle=p%2===0?"#d772ff":"#a9c8ff",e.beginPath(),e.arc(D,K,2.4,0,Math.PI*2),e.fill()}e.restore();for(const p of this.torpedoes)e.save(),e.translate(p.x,p.y),e.rotate(Math.atan2(p.vy,p.vx)),e.fillStyle=p.color,e.beginPath(),e.ellipse(0,0,7,2.4,0,0,Math.PI*2),e.fill(),e.restore();for(const p of this.outboundPods)e.fillStyle=p.color,e.beginPath(),e.arc(p.x,p.y,4.2,0,Math.PI*2),e.fill();for(const p of this.rings)e.globalAlpha=Math.max(0,p.life/p.maxLife),e.strokeStyle=p.color,e.lineWidth=2,e.beginPath(),e.arc(p.x,p.y,p.r,0,Math.PI*2),e.stroke();e.globalAlpha=1;for(const p of this.particles){const y=Math.max(0,p.life/p.maxLife);e.globalAlpha=y,e.fillStyle=p.color,e.beginPath(),e.arc(p.x,p.y,p.size*y,0,Math.PI*2),e.fill()}e.globalAlpha=1,e.textAlign="center";for(const p of this.callouts)e.globalAlpha=Math.max(0,p.life/p.maxLife),e.font="700 12px system-ui, -apple-system, sans-serif",e.fillStyle="#08060c",e.fillText(p.text,p.x+1,p.y+1),e.fillStyle=p.color,e.fillText(p.text,p.x,p.y);e.globalAlpha=1}drawDriftObject(e,t){e.save(),e.translate(t.x,t.y),e.rotate(t.rot);const s=t.kind==="ice"?"rgba(169, 200, 255, 0.45)":t.kind==="ore"?"rgba(196, 170, 212, 0.4)":"rgba(215, 114, 255, 0.55)";e.strokeStyle=s,e.lineWidth=1.2,e.beginPath(),e.arc(0,0,t.r+5+Math.sin(this.elapsed*4+t.id)*2,0,Math.PI*2),e.stroke(),t.kind==="ice"?(e.fillStyle="#9dd2ff",e.strokeStyle="#ffffff",e.lineWidth=1.4,e.beginPath(),e.moveTo(-10,-6),e.lineTo(3,-12),e.lineTo(12,-2),e.lineTo(7,10),e.lineTo(-9,8),e.closePath(),e.fill(),e.stroke()):t.kind==="ore"?(e.fillStyle="#6f5c78",e.strokeStyle="#b99fc4",e.lineWidth=1.4,e.beginPath(),e.moveTo(-11,-3),e.lineTo(-4,-11),e.lineTo(10,-8),e.lineTo(11,6),e.lineTo(-2,11),e.closePath(),e.fill(),e.stroke()):(e.fillStyle="#5a6c82",e.strokeStyle="#d772ff",e.lineWidth=1.6,e.beginPath(),e.rect(-11,-7,22,14),e.fill(),e.stroke(),e.fillStyle="#d772ff",e.beginPath(),e.arc(0,0,3.2,0,Math.PI*2),e.fill()),e.restore()}}const N="void_leviathan_nurture_v2";function W(){const n=new Date,e=String(n.getHours()).padStart(2,"0"),t=String(n.getMinutes()).padStart(2,"0");return`${e}:${t}`}function u(n,e,t="info"){n.logs.unshift({time:W(),text:e,tone:t}),n.logs.length>24&&(n.logs.length=24)}function q(){return{version:3,lastSavedAt:Date.now(),soundEnabled:!0,biomass:140,oreStock:12,iceStock:12,genes:2,growthExp:25,stage:1,totalDistanceKm:1240,tempK:410,armorPct:92,stomachPct:76,dormant:!1,organs:{ice_rock_armor:1,cruciform_radiators:1,dorsal_ventral_bays:1,ventral_drop_bay:1,sphincter_thrusters:1},mutations:[],broods:{torp_explosive:2,pod_drone:1},totalHatched:{torp_explosive:2,pod_drone:1},hatchQueue:[],activeExpedition:null,completedExpeditions:0,logs:[{time:W(),text:"深空幼鯨進入軌道：🧬生質育蟲／🪨礦石強化裝甲／❄️水冰強化散熱與噴口。",tone:"info"}]}}function ae(){try{const n=localStorage.getItem(N);if(!n)return{save:q(),offlineReport:null};const e=JSON.parse(n),t=q(),s={...t,...e,organs:{...t.organs,...e.organs??{}},mutations:Array.isArray(e.mutations)?e.mutations:[],broods:{...e.broods??{}},totalHatched:{...e.totalHatched??{}},hatchQueue:Array.isArray(e.hatchQueue)?e.hatchQueue:[],logs:Array.isArray(e.logs)&&e.logs.length>0?e.logs:t.logs};(s.version??2)<3&&(s.version=3,s.oreStock=Math.max(s.oreStock,12),s.iceStock=Math.max(s.iceStock,12));const a=Date.now(),r=Math.max(0,Math.floor((a-(s.lastSavedAt||a))/1e3));if(s.lastSavedAt=a,r<45)return{save:s,offlineReport:null};const l=x(s),h=l.hasMut("void_metabolism")?24*3600:8*3600,o=Math.min(r,h),i=Math.round(l.biomassPerSec*o*.7),c=Math.max(1,Math.round(o/90*(1+s.stage*.4))),d=Math.max(1,Math.round(o/90*(1+s.stage*.4))),m=Math.round(l.growthPerSec*o*.55),g=Math.round(o*(18+s.organs.sphincter_thrusters*9));s.biomass+=i,s.oreStock+=c,s.iceStock+=d,s.growthExp+=m,s.totalDistanceKm+=g;const f=s.tempK;s.tempK=Math.max(300,s.tempK-l.passiveCoolingPerSec*o*.15);const T=Math.max(0,Math.round(f-s.tempK));(s.dormant||l.hasMut("resin_regen"))&&(s.armorPct=Math.min(100,s.armorPct+o/60*(s.dormant?5:2.5)));let M=o*l.hatchSpeedMult,b=0;for(;s.hatchQueue.length>0&&M>0;){const p=s.hatchQueue[0];if(M>=p.remainingSec){M-=p.remainingSec,s.hatchQueue.shift();const y=l.hasMut("twin_brood")&&Math.random()<.35?2:1;s.broods[p.broodId]=(s.broods[p.broodId]??0)+y,s.totalHatched[p.broodId]=(s.totalHatched[p.broodId]??0)+y,b+=y}else p.remainingSec-=M,M=0}return s.activeExpedition&&(s.activeExpedition.remainingSec=Math.max(0,s.activeExpedition.remainingSec-o)),u(s,`離線深空巡航 ${Math.round(o/60)} 分鐘：+${i}🧬、+${c}🪨、+${d}❄️。`,"info"),S(s),{save:s,offlineReport:{elapsedSec:o,distanceKm:g,biomassGained:i,oreGained:c,iceGained:d,growthGained:m,hatchedCount:b,cooledKelvin:T}}}catch{return{save:q(),offlineReport:null}}}function S(n){try{n.lastSavedAt=Date.now(),localStorage.setItem(N,JSON.stringify(n))}catch{}}function ie(){const n=q();return S(n),n}function oe(n){return Object.values(n.broods).reduce((e,t)=>e+t,0)}function ne(n,e){let t=0;for(const[s,a]of Object.entries(n))a<=0||(t+=w(s).power*a);return Math.round(t*e)}class re{root;frame;assets;save;habitat=null;activeTab="care";selectedZoneId=A[0].id;draftSquad={};lastTickAt=performance.now();lastSaveAt=performance.now();lastNavHash="";elStageTitle;elStageKicker;elBiomass;elOre;elIce;elGenes;elStatusPill;elRateTag;elScaleTag;elLiveChips;elTempVal;elTempFill;elArmorVal;elArmorFill;elStomachVal;elStomachFill;elGrowthLabel;elGrowthFill;elEvolveMiniWrap;elLogText;elPanel;elNav;elModalRoot;constructor(e){this.root=e;const t=ae();this.save=t.save,v.enabled=this.save.soundEnabled,this.root.innerHTML='<div class="mobile-frame" id="mobile-frame"><div style="margin:auto;color:#b0a3bd;font-size:13px">深空生態觀測連線中...</div></div>',this.frame=this.root.querySelector("#mobile-frame"),this.boot(t.offlineReport)}async boot(e){this.assets=await U(),this.mountShell(),this.renderPanel(),this.renderNav(),this.updateLiveTelemetry(),e&&this.showOfflineModal(e),this.lastTickAt=performance.now(),window.setInterval(()=>this.simTick(),250),window.addEventListener("beforeunload",()=>S(this.save)),document.addEventListener("visibilitychange",()=>{document.visibilityState==="hidden"&&S(this.save)})}mountShell(){this.frame.innerHTML=`
      <header class="top-header">
        <div class="top-header-row">
          <div class="stage-title-wrap">
            <span class="stage-kicker" id="ui-stage-kicker">STAGE 1</span>
            <span class="stage-name" id="ui-stage-name">深空幼鯨</span>
          </div>
          <button class="icon-mini-btn" id="btn-sound-toggle" title="音效">${this.save.soundEnabled?"🔊":"🔇"}</button>
        </div>
        <div class="currency-bar">
          <span class="res-pill" title="生質：孵化蟲群與魚雷／空投艙">🧬 <b id="ui-biomass">0</b></span>
          <span class="res-pill ore" title="冰岩礦石：修補與升級冰岩裝甲">🪨 <b id="ui-ore">0</b></span>
          <span class="res-pill ice" title="彗星水冰：降溫與升級散熱翼／噴口">❄️ <b id="ui-ice">0</b></span>
          <span class="res-pill gene" title="稀有基因樣本：基因突變與蛻變">🧫 <b id="ui-genes">0</b></span>
        </div>
      </header>

      <section class="habitat-wrap">
        <canvas id="habitat-canvas"></canvas>
        <div class="habitat-overlay-tl">
          <div class="status-pill" id="ui-status-pill">● 穩定巡航</div>
          <div class="rate-tag" id="ui-rate-tag">+0.0 🧬/s</div>
        </div>
        <div class="habitat-overlay-tr">
          <div class="scale-tag" id="ui-scale-tag">LEN 320m</div>
        </div>
        <div class="habitat-overlay-bl">
          <div style="display:flex;gap:5px;flex-wrap:wrap" id="ui-live-chips"></div>
          <div class="tap-hint-mini">點擊母艦／漂流物互動</div>
        </div>
      </section>

      <section class="telemetry-strip">
        <div class="vitals-grid">
          <div class="vital-item">
            <div class="vital-head"><span>🌡️ 體溫</span><b id="ui-temp-val">410K</b></div>
            <div class="meter-track"><div class="meter-fill temp" id="ui-temp-fill" style="width:45%"></div></div>
          </div>
          <div class="vital-item">
            <div class="vital-head"><span>🛡️ 裝甲</span><b id="ui-armor-val">92%</b></div>
            <div class="meter-track"><div class="meter-fill armor" id="ui-armor-fill" style="width:92%"></div></div>
          </div>
          <div class="vital-item">
            <div class="vital-head"><span>🍖 消化胃</span><b id="ui-stomach-val">76%</b></div>
            <div class="meter-track"><div class="meter-fill stomach" id="ui-stomach-fill" style="width:76%"></div></div>
          </div>
        </div>

        <div class="growth-row">
          <div class="growth-bar-wrap">
            <div class="vital-head">
              <span>📏 體長演化</span>
              <b id="ui-growth-label">25 / 180</b>
            </div>
            <div class="meter-track"><div class="growth-fill" id="ui-growth-fill" style="width:14%"></div></div>
          </div>
          <div id="ui-evolve-mini-wrap"></div>
        </div>

        <div class="bio-log-bar" id="btn-open-logs">
          <span>📡</span>
          <span class="bio-log-text" id="ui-log-text">觀測中...</span>
          <span style="font-size:10px;opacity:.6">日誌 ▸</span>
        </div>
      </section>

      <main class="panel-scroll" id="ui-panel"></main>

      <nav class="bottom-nav" id="ui-nav"></nav>

      <div id="ui-modal-root"></div>
    `,this.elStageTitle=this.frame.querySelector("#ui-stage-name"),this.elStageKicker=this.frame.querySelector("#ui-stage-kicker"),this.elBiomass=this.frame.querySelector("#ui-biomass"),this.elOre=this.frame.querySelector("#ui-ore"),this.elIce=this.frame.querySelector("#ui-ice"),this.elGenes=this.frame.querySelector("#ui-genes"),this.elStatusPill=this.frame.querySelector("#ui-status-pill"),this.elRateTag=this.frame.querySelector("#ui-rate-tag"),this.elScaleTag=this.frame.querySelector("#ui-scale-tag"),this.elLiveChips=this.frame.querySelector("#ui-live-chips"),this.elTempVal=this.frame.querySelector("#ui-temp-val"),this.elTempFill=this.frame.querySelector("#ui-temp-fill"),this.elArmorVal=this.frame.querySelector("#ui-armor-val"),this.elArmorFill=this.frame.querySelector("#ui-armor-fill"),this.elStomachVal=this.frame.querySelector("#ui-stomach-val"),this.elStomachFill=this.frame.querySelector("#ui-stomach-fill"),this.elGrowthLabel=this.frame.querySelector("#ui-growth-label"),this.elGrowthFill=this.frame.querySelector("#ui-growth-fill"),this.elEvolveMiniWrap=this.frame.querySelector("#ui-evolve-mini-wrap"),this.elLogText=this.frame.querySelector("#ui-log-text"),this.elPanel=this.frame.querySelector("#ui-panel"),this.elNav=this.frame.querySelector("#ui-nav"),this.elModalRoot=this.frame.querySelector("#ui-modal-root"),this.frame.querySelector("#btn-sound-toggle")?.addEventListener("click",()=>{this.save.soundEnabled=!this.save.soundEnabled,v.enabled=this.save.soundEnabled;const t=this.frame.querySelector("#btn-sound-toggle");t.textContent=this.save.soundEnabled?"🔊":"🔇",this.save.soundEnabled&&v.playClick(),S(this.save)}),this.frame.querySelector("#btn-open-logs")?.addEventListener("click",()=>{v.playClick(),this.showLogsModal()});const e=this.frame.querySelector("#habitat-canvas");this.habitat=new se(e,this.assets,()=>this.save,{onZoneTap:t=>this.handleZoneTap(t),onDriftHarvested:t=>this.handleDriftHarvest(t)}),this.habitat.start()}simTick(){const e=performance.now(),t=Math.min(2,Math.max(.05,(e-this.lastTickAt)/1e3));this.lastTickAt=e;const s=x(this.save);this.save.biomass+=s.biomassPerSec*t,this.save.growthExp+=s.growthPerSec*t,this.save.totalDistanceKm+=t*(this.save.dormant?4:18+this.save.organs.sphincter_thrusters*9);const r=((this.save.dormant?.8:4.2+(this.save.hatchQueue.length>0?3.5:0))-s.passiveCoolingPerSec*.45)*t;if(this.save.tempK=Math.max(260,Math.min(s.maxTempK,this.save.tempK+r)),this.save.dormant)this.save.armorPct=Math.min(100,this.save.armorPct+.65*t);else{this.save.stomachPct=Math.max(0,this.save.stomachPct-.14*t);const o=.045*(1-s.armorWearResist)*t;this.save.armorPct=Math.max(15,this.save.armorPct-o)}s.hasMut("resin_regen")&&(this.save.armorPct=Math.min(100,this.save.armorPct+(this.save.dormant?.15:.06)*t));let l=!1;if(this.save.hatchQueue.length>0){const o=this.save.hatchQueue[0];if(o.remainingSec-=t*s.hatchSpeedMult,o.remainingSec<=0){this.save.hatchQueue.shift();const i=w(o.broodId),c=s.hasMut("twin_brood")&&Math.random()<.35?2:1;this.save.broods[o.broodId]=(this.save.broods[o.broodId]??0)+c,this.save.totalHatched[o.broodId]=(this.save.totalHatched[o.broodId]??0)+c,v.playUpgrade(),u(this.save,`前腹蜂巢孵化完成：${i.name} ×${c}${c>1?"（雙胎分裂！）":""}`,"gene"),this.habitat?.emitZoneEffect("drop_bay",`🥚 ${i.name} +${c}`,i.color),l=!0}}let h=!1;if(this.save.activeExpedition&&this.save.activeExpedition.remainingSec>0&&(this.save.activeExpedition.remainingSec=Math.max(0,this.save.activeExpedition.remainingSec-t),this.save.activeExpedition.remainingSec===0)){h=!0,v.playVictory();const o=$(this.save.activeExpedition.targetId);u(this.save,`軌道遠征「${o.name}」返航！請前往遠征分頁回收戰利品。`,"gene")}this.updateLiveTelemetry(),this.updateDynamicTimersInPlace(),(l||h)&&this.renderPanel(),this.maybeRefreshNavDots(),e-this.lastSaveAt>6e3&&(this.lastSaveAt=e,S(this.save))}updateDynamicTimersInPlace(){if(this.activeTab==="hatchery"&&this.save.hatchQueue.length>0){const e=this.save.hatchQueue[0],t=this.elPanel.querySelector("#hatch-rem-0"),s=this.elPanel.querySelector("#hatch-bar-0");if(t&&(t.textContent=`${Math.ceil(e.remainingSec)}s`),s){const a=Math.max(0,Math.min(100,(e.totalSec-e.remainingSec)/e.totalSec*100));s.style.width=`${a}%`}}if(this.activeTab==="expedition"&&this.save.activeExpedition){const e=this.save.activeExpedition,t=this.elPanel.querySelector("#exp-rem-text"),s=this.elPanel.querySelector("#exp-bar-fill"),a=this.elPanel.querySelector("#btn-claim-expedition");if(t&&(t.textContent=e.remainingSec<=0?"100%":`${Math.ceil(e.remainingSec)}s`),s){const r=Math.min(100,(e.durationSec-e.remainingSec)/e.durationSec*100);s.style.width=`${r}%`}a&&e.remainingSec>0&&(a.textContent=`距離蟲群返航剩餘 ${Math.ceil(e.remainingSec)} 秒`)}}handleZoneTap(e){const t=x(this.save);if(e==="head")v.playClick(),this.habitat?.spawnDrift(),this.save.biomass+=6*this.save.stage,this.habitat?.emitZoneEffect("head","👁️ 複眼深空掃描 · 吸引漂流物","#d772ff"),u(this.save,"鯨首感測複眼發出神經掃描波，吸引附近彗星／小行星進入軌道。","info");else if(e==="radiators"){v.playIceCool();const s=t.manualCoolAmount;this.save.tempK=Math.max(265,this.save.tempK-s),this.save.growthExp+=2,this.habitat?.emitZoneEffect("radiators",`🔥 十字散熱翼排熱 -${s} K`,"#ff5e3a"),u(this.save,`展開十字四翼紅外毛細血管網，手動輻射排熱 ${s} K。`,"warm")}else if(e==="drop_bay")if(v.playInfect(),this.save.hatchQueue.length>0){const s=this.save.hatchQueue[0],a=Math.max(2,s.totalSec*.14);s.remainingSec=Math.max(.2,s.remainingSec-a),this.save.tempK=Math.min(t.maxTempK,this.save.tempK+12),this.habitat?.emitZoneEffect("drop_bay",`🥚 蜂巢脈動 · 孵化 -${a.toFixed(0)}s`,"#ff9642")}else this.save.biomass+=8*this.save.stage,this.habitat?.emitZoneEffect("drop_bay",`🥚 蜂巢待命中 +${8*this.save.stage}🧬`,"#ff9642");else if(e==="thrusters"){v.playDash();const s=Math.round(14*(1+(this.save.organs.sphincter_thrusters-1)*.35)*this.save.stage);this.save.biomass+=s,this.save.growthExp+=4,this.save.tempK=Math.min(t.maxTempK,this.save.tempK+22),this.save.dormant=!1,this.habitat?.emitZoneEffect("thrusters",`⚡ 電漿推進 +${s}🧬 (+22K)`,"#a9c8ff"),u(this.save,`尾端四聯括約肌噴口短促點火，加速航程並收集 +${s} 生質。`,"info")}else{v.playTorpedo(!0);const s=Math.round(10*this.save.stage);this.save.biomass+=s,this.save.tempK=Math.min(t.maxTempK,this.save.tempK+10),this.habitat?.emitZoneEffect("torpedo_bay",`🚀 背腹魚雷槽巡檢 +${s}🧬`,"#d772ff")}this.updateLiveTelemetry(),this.updateDynamicTimersInPlace()}handleDriftHarvest(e){const t=x(this.save);if(e==="ice"){v.playIceCool();const s=Math.round((3+this.save.stage)*t.driftHarvestMult);this.save.iceStock+=s,this.save.tempK=Math.max(265,this.save.tempK-32),t.hasMut("cryo_digestion")&&(this.save.biomass+=28,this.save.growthExp+=18),u(this.save,`攔截彗星水冰塊：獲得 +${s}❄️ 水冰（可升級散熱翼／噴口）、即時降溫 32 K。`,"info")}else if(e==="ore"){v.playExplosion(!1);const s=Math.round((3+this.save.stage)*t.driftHarvestMult);this.save.oreStock+=s,this.save.armorPct=Math.min(100,this.save.armorPct+5),u(this.save,`粉碎小行星碎石：獲得 +${s}🪨 冰岩礦石（可升級冰岩裝甲／空投艙）、甲殼 +5%。`,"info")}else{v.playInfect();const s=Math.round(42*this.save.stage*t.driftHarvestMult);this.save.biomass+=s,this.save.stomachPct=Math.min(100,this.save.stomachPct+12),this.save.growthExp+=10*this.save.stage;let a=!1;Math.random()<.34&&(this.save.genes+=1,a=!0),u(this.save,`寄生魚雷拆解人類殘骸：掠奪 +${s}🧬 生質${a?"，並擷取 1 份稀有基因樣本🧫！":"。"}`,a?"gene":"warm")}this.updateLiveTelemetry(),(this.activeTab==="care"||this.activeTab==="organs")&&this.renderPanel()}canEvolveStage(){const e=C(this.save.stage);return e?this.save.growthExp>=e.requiredGrowth&&P(this.save,e.evolveCost):!1}performEvolveStage(){const e=C(this.save.stage);!e||!this.canEvolveStage()||B(this.save,e.evolveCost)&&(this.save.stage=e.stage,this.save.armorPct=100,this.save.stomachPct=100,this.save.tempK=460,v.playVictory(),this.habitat?.triggerEvolveEffect(e.name),u(this.save,`【重大蛻變】母艦演化為「${e.name}」！體長達 ${e.lengthMeters>=1e3?`${(e.lengthMeters/1e3).toFixed(1)} km`:`${e.lengthMeters} m`}！`,"gene"),S(this.save),this.updateLiveTelemetry(),this.renderPanel(),this.renderNav())}updateLiveTelemetry(){const e=I(this.save.stage),t=C(this.save.stage),s=x(this.save),a=e.lengthMeters>=1e3?`${(e.lengthMeters/1e3).toFixed(1)} km`:`${e.lengthMeters} m`;this.elStageKicker.textContent=`STAGE ${e.stage}`,this.elStageTitle.textContent=`${e.name} (${a})`,this.elBiomass.textContent=Math.floor(this.save.biomass).toLocaleString(),this.elOre.textContent=Math.floor(this.save.oreStock).toLocaleString(),this.elIce.textContent=Math.floor(this.save.iceStock).toLocaleString(),this.elGenes.textContent=String(this.save.genes),this.elScaleTag.textContent=`${a} · ${e.massText}`,this.elRateTag.textContent=`+${s.biomassPerSec.toFixed(1)} 🧬/s · ${Math.round(this.save.totalDistanceKm).toLocaleString()} km`,this.elStatusPill.className="status-pill",this.save.dormant?(this.elStatusPill.classList.add("dormant"),this.elStatusPill.textContent="🧊 玻璃化休眠偽裝（雙倍降溫/修甲）"):s.isOverheated?(this.elStatusPill.classList.add("hot"),this.elStatusPill.textContent="🔥 散熱翼過熱！點四翼或餵水冰"):s.inOptimalTemp?(this.elStatusPill.classList.add("optimal"),this.elStatusPill.textContent="● 最佳代謝體溫 (+35%)"):this.elStatusPill.textContent="● 深空低溫巡航中";const r=[];if(this.save.hatchQueue.length>0){const o=this.save.hatchQueue[0],i=w(o.broodId);r.push(`<span class="live-chip" data-jump="hatchery">🥚 ${i.name.slice(0,5)} ${Math.ceil(o.remainingSec)}s</span>`)}if(this.save.activeExpedition){const o=Math.ceil(this.save.activeExpedition.remainingSec),i=$(this.save.activeExpedition.targetId);r.push(o<=0?`<span class="live-chip ready" data-jump="expedition">☄️ ${i.name.slice(0,5)} 已返航！</span>`:`<span class="live-chip" data-jump="expedition">🪐 遠征中 ${o}s</span>`)}this.elLiveChips.innerHTML=r.join(""),this.elLiveChips.querySelectorAll("[data-jump]").forEach(o=>{o.addEventListener("click",i=>{i.stopPropagation(),v.playClick(),this.activeTab=o.dataset.jump,this.renderPanel(),this.renderNav()})});const l=Math.max(0,Math.min(100,(this.save.tempK-240)/(s.maxTempK-240)*100));if(this.elTempVal.textContent=`${Math.round(this.save.tempK)}K`,this.elTempFill.style.width=`${l}%`,this.elArmorVal.textContent=`${Math.round(this.save.armorPct)}%`,this.elArmorFill.style.width=`${this.save.armorPct}%`,this.elStomachVal.textContent=`${Math.round(this.save.stomachPct)}%`,this.elStomachFill.style.width=`${this.save.stomachPct}%`,t){const o=Math.min(100,this.save.growthExp/t.requiredGrowth*100);this.elGrowthLabel.textContent=`${Math.floor(this.save.growthExp)} / ${t.requiredGrowth} → ${t.name}`,this.elGrowthFill.style.width=`${o}%`,this.canEvolveStage()?this.elEvolveMiniWrap.querySelector("button")||(this.elEvolveMiniWrap.innerHTML='<button class="evolve-mini-btn" id="btn-mini-evolve">✨ 蛻變</button>',this.elEvolveMiniWrap.querySelector("#btn-mini-evolve")?.addEventListener("click",()=>this.performEvolveStage())):this.elEvolveMiniWrap.innerHTML=""}else this.elGrowthLabel.textContent="已達最終星域古神型態",this.elGrowthFill.style.width="100%",this.elEvolveMiniWrap.innerHTML="";const h=this.save.logs[0];h&&(this.elLogText.className=`bio-log-text ${h.tone}`,this.elLogText.textContent=`[${h.time}] ${h.text}`)}maybeRefreshNavDots(){const e=L.some(a=>{const r=this.save.organs[a.id]??1;return r<a.maxLevel&&P(this.save,a.upgradeCost(r))}),t=!!(this.save.activeExpedition&&this.save.activeExpedition.remainingSec<=0),s=`${this.activeTab}-${this.canEvolveStage()}-${e}-${this.save.hatchQueue.length===0&&this.save.biomass>=36}-${t}`;s!==this.lastNavHash&&(this.lastNavHash=s,this.renderNav())}renderNav(){const e=L.some(a=>{const r=this.save.organs[a.id]??1;return r<a.maxLevel&&P(this.save,a.upgradeCost(r))}),t=!!(this.save.activeExpedition&&this.save.activeExpedition.remainingSec<=0),s=[{id:"care",icon:"🐋",label:"照護",dot:this.canEvolveStage()},{id:"organs",icon:"🧬",label:"器官",dot:e},{id:"hatchery",icon:"🥚",label:"孵化",dot:this.save.hatchQueue.length===0&&this.save.biomass>=36},{id:"expedition",icon:"🪐",label:"遠征",dot:t}];this.elNav.innerHTML=s.map(a=>`
      <button class="nav-btn ${this.activeTab===a.id?"active":""}" data-tab="${a.id}">
        <span class="nav-ico">${a.icon}</span>
        <span>${a.label}</span>
        ${a.dot?'<span class="nav-dot"></span>':""}
      </button>
    `).join(""),this.elNav.querySelectorAll(".nav-btn").forEach(a=>{a.addEventListener("click",()=>{v.unlock(),v.playClick(),this.activeTab=a.dataset.tab,this.elPanel.scrollTop=0,this.renderPanel(),this.renderNav()})})}renderPanel(){this.activeTab==="care"?this.renderCareTab():this.activeTab==="organs"?this.renderOrgansTab():this.activeTab==="hatchery"?this.renderHatcheryTab():this.renderExpeditionTab()}renderCareTab(){const e=I(this.save.stage),t=C(this.save.stage),s=x(this.save),a=Math.round(35*this.save.stage);this.elPanel.innerHTML=`
      <div class="section-head">
        <span>專項物質生態照護</span>
        <span>不同物質強化不同器官</span>
      </div>

      <div class="care-grid">
        <button class="care-btn" id="act-feed-ice" ${this.save.iceStock<2?"disabled":""}>
          <div class="care-btn-top">
            <span>❄️ 吞噬彗星水冰</span>
            <span class="care-cost">2❄️</span>
          </div>
          <div class="care-desc">降溫 -105 K（水冰同時用於升級散熱翼與尾噴口）</div>
        </button>

        <button class="care-btn" id="act-feed-ore" ${this.save.oreStock<2?"disabled":""}>
          <div class="care-btn-top">
            <span>🪨 黏合冰岩礦石</span>
            <span class="care-cost">2🪨</span>
          </div>
          <div class="care-desc">修復裝甲 +28%（礦石同時用於強化冰岩裝甲與空投艙）</div>
        </button>

        <button class="care-btn" id="act-feed-bio" ${this.save.biomass<a?"disabled":""}>
          <div class="care-btn-top">
            <span>🍖 濃縮生質灌注</span>
            <span class="care-cost">${a}🧬</span>
          </div>
          <div class="care-desc">補滿消化胃 +45%、推進體長成長 +${28*this.save.stage}</div>
        </button>

        <button class="care-btn ${this.save.dormant?"active-dormant":""}" id="act-dormant">
          <div class="care-btn-top">
            <span>🧊 休眠暗礁偽裝</span>
            <span class="care-cost">${this.save.dormant?"開啟中":"切換"}</span>
          </div>
          <div class="care-desc">玻璃化低溫偽裝：免耗資源雙倍降溫並緩慢回修甲殼</div>
        </button>
      </div>

      <div class="card-box evolve-card">
        <div class="item-top">
          <div class="item-title">🐋 演化階段：${e.name}</div>
          <span class="stock-pill">翼展 ${e.wingspanMeters>=1e3?`${(e.wingspanMeters/1e3).toFixed(1)}km`:`${e.wingspanMeters}m`}</span>
        </div>
        <div class="item-sub">${e.description}</div>
        ${t?`
          <div class="item-sub" style="color:#ffe299">
            下一階段【${t.name} (${t.lengthMeters>=1e3?`${(t.lengthMeters/1e3).toFixed(1)} km`:`${t.lengthMeters} m`})】<br/>
            需求：成長 ${Math.floor(this.save.growthExp)}/${t.requiredGrowth} · 材料 ${G(t.evolveCost)}
          </div>
          <button class="evolve-btn" id="btn-stage-evolve" ${this.canEvolveStage()?"":"disabled"}>
            ${this.canEvolveStage()?`✨ 啟動體型蛻變 → ${t.name}`:"持續採集四種宇宙物質與成長以蛻變"}
          </button>`:'<div class="owned-tag" style="width:fit-content">👑 已達成最終深空星域古神型態</div>'}
      </div>

      <div class="card-box">
        <div class="item-title" style="font-size:12px">🧭 四大宇宙物質分工指南</div>
        <div class="zone-guide">
          · <b>🧬 生質</b>：孵化魚雷與蟲群、升級「魚雷槽／空投艙」、灌注成長<br/>
          · <b>🪨 冰岩礦石</b>：修補甲殼、升級「冰岩裝甲／空投艙／電漿噴口」<br/>
          · <b>❄️ 彗星水冰</b>：核心降溫、升級「十字散熱翼／電漿噴口」<br/>
          · <b>🧫 稀有基因</b>：解鎖永久「基因突變」與「體型蛻變」
        </div>
      </div>
    `,this.elPanel.querySelector("#act-feed-ice")?.addEventListener("click",()=>{v.unlock(),!(this.save.iceStock<2)&&(this.save.iceStock-=2,v.playIceCool(),this.save.tempK=Math.max(265,this.save.tempK-105),s.hasMut("cryo_digestion")&&(this.save.biomass+=28,this.save.growthExp+=18),this.habitat?.triggerFeedEffect("ice"),u(this.save,"吞噬 2 份彗星水冰，十字散熱翼核心降溫 105 K。","info"),this.afterUserAction())}),this.elPanel.querySelector("#act-feed-ore")?.addEventListener("click",()=>{v.unlock(),!(this.save.oreStock<2)&&(this.save.oreStock-=2,v.playUpgrade(),this.save.armorPct=Math.min(100,this.save.armorPct+28),this.save.growthExp+=12,this.habitat?.triggerFeedEffect("ore"),u(this.save,"黏合 2 份小行星冰岩礦石，複合裝甲修復 +28%。","info"),this.afterUserAction())}),this.elPanel.querySelector("#act-feed-bio")?.addEventListener("click",()=>{v.unlock(),!(this.save.biomass<a)&&(this.save.biomass-=a,v.playInfect(),this.save.stomachPct=Math.min(100,this.save.stomachPct+45),this.save.growthExp+=28*this.save.stage,this.save.tempK=Math.min(s.maxTempK,this.save.tempK+28),this.habitat?.triggerFeedEffect("biomass"),u(this.save,`零重力消化胃吸收濃縮生質，體長成長 +${28*this.save.stage}。`,"warm"),this.afterUserAction())}),this.elPanel.querySelector("#act-dormant")?.addEventListener("click",()=>{v.unlock(),v.playClick(),this.save.dormant=!this.save.dormant,u(this.save,this.save.dormant?"收縮四翼進入玻璃化休眠偽裝，開始低溫降熱與自動修甲。":"解除玻璃化休眠，四聯電漿噴口重新點火巡航！","info"),this.afterUserAction()}),this.elPanel.querySelector("#btn-stage-evolve")?.addEventListener("click",()=>{v.unlock(),this.performEvolveStage()})}renderOrgansTab(){this.elPanel.innerHTML=`
      <div class="section-head">
        <span>五大活體器官（專屬物質強化）</span>
        <span>Lv.1 – Lv.10</span>
      </div>

      ${L.map(e=>{const t=this.save.organs[e.id]??1,s=t>=e.maxLevel,a=e.upgradeCost(t),r=!s&&P(this.save,a);return`
          <div class="item-card" style="--c:${e.color}">
            <div class="item-top">
              <div>
                <div class="item-title">${e.icon} ${e.name} <span style="font-size:11px;color:#a699b5">Lv.${t}/${e.maxLevel}</span></div>
                <span class="material-pill">${e.materialTag}</span>
                <div class="pips-row">
                  ${Array.from({length:e.maxLevel},(l,h)=>`<span class="pip ${h<t?"on":""}"></span>`).join("")}
                </div>
              </div>
              <button class="act-btn" data-organ="${e.id}" ${r?"":"disabled"}>
                ${s?"已滿級":`進化 ${G(a)}`}
              </button>
            </div>
            <div class="item-sub" style="color:#d6e5ff">${e.effectText(t)}</div>
            <div class="item-sub">${e.lore}</div>
          </div>
        `}).join("")}

      <div class="section-head" style="margin-top:8px">
        <span>深空基因突變庫</span>
        <span>可用樣本 ${this.save.genes}🧫</span>
      </div>

      ${F.map(e=>{const t=this.save.mutations.includes(e.id),s=this.save.stage>=e.reqStage,a=!t&&s&&this.save.genes>=e.geneCost;return`
          <div class="item-card">
            <div class="item-top">
              <div class="item-title">${e.icon} ${e.name}</div>
              ${t?'<span class="owned-tag">已突變</span>':`<button class="act-btn purple" data-mut="${e.id}" ${a?"":"disabled"}>
                      ${s?`解析 ${e.geneCost}🧫`:`需 Stage ${e.reqStage}`}
                    </button>`}
            </div>
            <div class="item-sub">${e.desc}</div>
          </div>
        `}).join("")}
    `,this.elPanel.querySelectorAll("[data-organ]").forEach(e=>{e.addEventListener("click",()=>{v.unlock();const t=e.dataset.organ,s=L.find(l=>l.id===t);if(!s)return;const a=this.save.organs[t]??1;if(a>=s.maxLevel)return;const r=s.upgradeCost(a);B(this.save,r)&&(this.save.organs[t]=a+1,this.save.growthExp+=18*a,v.playUpgrade(),this.habitat?.emitZoneEffect("radiators",`🧬 ${s.name} Lv.${a+1}`,s.color),u(this.save,`消耗 ${G(r)}，${s.name} 進化至 Lv.${a+1}！`,"gene"),this.afterUserAction())})}),this.elPanel.querySelectorAll("[data-mut]").forEach(e=>{e.addEventListener("click",()=>{v.unlock();const t=e.dataset.mut,s=F.find(a=>a.id===t);!s||this.save.mutations.includes(t)||this.save.stage<s.reqStage||this.save.genes<s.geneCost||(this.save.genes-=s.geneCost,this.save.mutations.push(t),this.save.growthExp+=35,v.playVictory(),this.habitat?.emitZoneEffect("head",`🧬 基因突變：${s.name}`,"#d772ff"),u(this.save,`基因庫成功表達永久突變特質【${s.name}】！`,"gene"),this.afterUserAction())})})}renderHatcheryTab(){const e=this.save.organs.ventral_drop_bay??1,t=x(this.save),s=oe(this.save);this.elPanel.innerHTML=`
      <div class="section-head">
        <span>前腹蜂巢孵化佇列 (${this.save.hatchQueue.length}/5)</span>
        <span>孵化速率 ×${t.hatchSpeedMult.toFixed(2)}</span>
      </div>

      <div class="queue-box">
        ${this.save.hatchQueue.length===0?'<div class="item-card"><div class="item-sub">蜂巢孵化腔閒置中，請從下方排入魚雷或空投孢子囊。（點擊上方母艦腹下可加速孵化！）</div></div>':this.save.hatchQueue.map((a,r)=>{const l=w(a.broodId),h=Math.max(0,Math.min(100,(a.totalSec-a.remainingSec)/a.totalSec*100));return`
                  <div class="queue-job">
                    <div class="vital-head">
                      <span>${r===0?"🥚 孵化中":`排隊 #${r}`}：${l.icon} ${l.name}</span>
                      <b ${r===0?'id="hatch-rem-0"':""}>${Math.ceil(a.remainingSec)}s</b>
                    </div>
                    <div class="meter-track"><div class="growth-fill" ${r===0?'id="hatch-bar-0"':""} style="width:${h}%"></div></div>
                  </div>`}).join("")}
      </div>

      <div class="section-head" style="margin-top:6px">
        <span>母艦活體武裝與蟲群培育</span>
        <span>總庫存 ${s} 單位</span>
      </div>

      <div class="brood-grid">
        ${_.map(a=>{const r=e>=a.reqDropBayLv,l=this.save.broods[a.id]??0,h=r&&this.save.hatchQueue.length<5&&this.save.biomass>=a.biomassCost;return`
            <div class="item-card">
              <div class="item-top">
                <div>
                  <div class="item-title">${a.icon} ${a.name}</div>
                  <div class="brood-meta-pills">
                    <span class="stock-pill">庫存 ${l}</span>
                    <span>⚔️ 戰力 ${a.power}</span>
                    <span>⏱️ ${a.hatchSec}s</span>
                  </div>
                </div>
                <button class="act-btn ${a.category==="torpedo"?"purple":""}" data-hatch="${a.id}" ${h?"":"disabled"}>
                  ${r?`孵化 ${a.biomassCost}🧬`:`空投艙 Lv.${a.reqDropBayLv}`}
                </button>
              </div>
              <div class="item-sub">${a.desc}</div>
            </div>
          `}).join("")}
      </div>
    `,this.elPanel.querySelectorAll("[data-hatch]").forEach(a=>{a.addEventListener("click",()=>{v.unlock();const r=a.dataset.hatch,l=w(r);this.save.hatchQueue.length>=5||this.save.biomass<l.biomassCost||(this.save.biomass-=l.biomassCost,this.save.hatchQueue.push({id:`${Date.now()}-${Math.random()}`,broodId:r,totalSec:l.hatchSec,remainingSec:l.hatchSec}),v.playClick(),this.afterUserAction())})})}renderExpeditionTab(){const e=x(this.save),t=this.save.activeExpedition;if(t){const i=$(t.targetId),c=Math.min(100,(t.durationSec-t.remainingSec)/t.durationSec*100),d=t.remainingSec<=0,m=Object.entries(t.sentBroods).filter(([,g])=>g>0).map(([g,f])=>`${w(g).icon}${w(g).name} ×${f}`).join("、");this.elPanel.innerHTML=`
        <div class="section-head">
          <span>軌道掠食遠征進行中</span>
          <span>已完成 ${this.save.completedExpeditions} 次</span>
        </div>

        <div class="card-box evolve-card">
          <div class="item-top">
            <div class="item-title">🪐 ${i.name} (${i.code})</div>
            <span class="stock-pill">預估勝率 ${t.successRate}%</span>
          </div>
          <div class="item-sub">派遣蟲群：${m}</div>
          <div class="vital-head" style="margin-top:4px">
            <span>${d?"☄️ 滿載資源已返抵近地軌道！":"軌道空投與掠食作業進行中..."}</span>
            <b id="exp-rem-text">${d?"100%":`${Math.ceil(t.remainingSec)}s`}</b>
          </div>
          <div class="meter-track"><div class="growth-fill" id="exp-bar-fill" style="width:${c}%"></div></div>
          <button class="evolve-btn" id="btn-claim-expedition" ${d?"":"disabled"}>
            ${d?"☄️ 回收戰利品並檢視掠食戰報":`距離蟲群返航剩餘 ${Math.ceil(t.remainingSec)} 秒`}
          </button>
        </div>
      `,this.elPanel.querySelector("#btn-claim-expedition")?.addEventListener("click",()=>{v.unlock(),this.claimExpedition()});return}const s=$(this.selectedZoneId),a=Math.round(s.durationSec*e.expeditionTimeMult);let r=0;for(const i of Object.keys(this.draftSquad)){const c=this.save.broods[i]??0;this.draftSquad[i]=Math.min(c,Math.max(0,this.draftSquad[i]??0)),r+=this.draftSquad[i]}const l=ne(this.draftSquad,e.organPowerMult),h=r===0?0:Math.min(99,Math.max(20,Math.round(l/s.recommendedPower*82))),o=_.filter(i=>(this.save.broods[i.id]??0)>0);this.elPanel.innerHTML=`
      <div class="section-head">
        <span>點選目標星域（依缺的物質挑選）</span>
        <span>載運 ${r}/${e.maxExpeditionSlots}</span>
      </div>

      <div class="zone-grid">
        ${A.map(i=>{const c=this.save.stage>=i.reqStage;return`
            <button type="button" class="zone-card-btn ${i.id===s.id?"active":""} ${c?"":"locked"}" data-zone="${i.id}" ${c?"":"disabled"}>
              <span class="zone-card-name">${c?i.name:`🔒 ${i.name}`}</span>
              <span class="zone-card-spec">${c?i.specialtyTag:`需 Stage ${i.reqStage} 解鎖`}</span>
            </button>
          `}).join("")}
      </div>

      <div class="card-box">
        <div class="item-top">
          <div class="item-title">🪐 ${s.name}</div>
          <span class="stock-pill">⏱️ ${a}s</span>
        </div>
        <div class="item-sub">${s.desc}</div>
        <div class="brood-meta-pills">
          <span>⚔️ 推薦 ${s.recommendedPower}</span>
          <span>🧬 ${s.biomassMin}~${s.biomassMax}</span>
          <span>🪨 ${s.oreMin}~${s.oreMax}</span>
          <span>❄️ ${s.iceMin}~${s.iceMax}</span>
          <span>🧫 ${Math.round(s.geneChance*100)}%</span>
        </div>
      </div>

      <div class="section-head">
        <span>編組出擊魚雷與空投囊</span>
        <button type="button" class="act-btn purple" id="btn-auto-squad" ${o.length===0?"disabled":""}>⚡ 自動最強編組</button>
      </div>

      <div class="squad-picker">
        ${o.length===0?'<div class="item-card"><div class="item-sub">目前尚無已孵化的魚雷或空投囊，請先前往「🥚 孵化」培育蟲群！</div></div>':o.map(i=>{const c=this.save.broods[i.id]??0,d=this.draftSquad[i.id]??0;return`
                  <div class="squad-row">
                    <span>${i.icon} <b>${i.name}</b> <small style="color:#a699b5">(存 ${c} · 戰力 ${i.power})</small></span>
                    <div class="stepper">
                      <button type="button" class="step-btn" data-dec="${i.id}" ${d<=0?"disabled":""}>−</button>
                      <b style="min-width:18px;text-align:center">${d}</b>
                      <button type="button" class="step-btn" data-inc="${i.id}" ${d>=c||r>=e.maxExpeditionSlots?"disabled":""}>+</button>
                    </div>
                  </div>`}).join("")}
      </div>

      <div class="exp-summary-bar">
        <span>編隊戰力：<b style="color:#a9c8ff">${l}</b> / ${s.recommendedPower}</span>
        <span>預估成功率：<b>${h}%</b></span>
      </div>

      <button type="button" class="evolve-btn" id="btn-launch-expedition" ${r===0?"disabled":""}>
        ☄️ 啟動軌道掠食遠征（熱量 +${s.heatGain}K）
      </button>
    `,this.elPanel.querySelectorAll("[data-zone]").forEach(i=>{i.addEventListener("click",()=>{const c=$(i.dataset.zone);this.save.stage<c.reqStage||(v.unlock(),v.playClick(),this.selectedZoneId=c.id,this.renderPanel())})}),this.elPanel.querySelector("#btn-auto-squad")?.addEventListener("click",()=>{v.unlock(),v.playClick(),this.draftSquad={};let i=e.maxExpeditionSlots;const c=[...o].sort((d,m)=>m.power-d.power);for(const d of c){if(i<=0)break;const m=Math.min(i,this.save.broods[d.id]??0);m>0&&(this.draftSquad[d.id]=m,i-=m)}this.renderPanel()}),this.elPanel.querySelectorAll("[data-inc]").forEach(i=>{i.addEventListener("click",()=>{const c=i.dataset.inc;this.draftSquad[c]=(this.draftSquad[c]??0)+1,v.playClick(),this.renderPanel()})}),this.elPanel.querySelectorAll("[data-dec]").forEach(i=>{i.addEventListener("click",()=>{const c=i.dataset.dec;this.draftSquad[c]=Math.max(0,(this.draftSquad[c]??0)-1),v.playClick(),this.renderPanel()})}),this.elPanel.querySelector("#btn-launch-expedition")?.addEventListener("click",()=>{if(v.unlock(),r===0)return;const i={};for(const[c,d]of Object.entries(this.draftSquad))d<=0||(this.save.broods[c]=Math.max(0,(this.save.broods[c]??0)-d),i[c]=d);this.draftSquad={},this.save.dormant=!1,this.save.tempK=Math.min(e.maxTempK,this.save.tempK+s.heatGain),this.save.activeExpedition={targetId:s.id,startedAt:Date.now(),durationSec:a,remainingSec:a,sentBroods:i,fleetPower:l,successRate:h},v.playPodImpact(),this.habitat?.triggerExpeditionLaunch(r),u(this.save,`已向「${s.name}」派出 ${r} 單位蟲群執行軌道掠食！`,"warm"),this.afterUserAction()})}claimExpedition(){const e=this.save.activeExpedition;if(!e||e.remainingSec>0)return;const t=$(e.targetId),s=x(this.save),a=Math.random()*100<=e.successRate,r=(a?1:.45)*(s.hasMut("parasite_beacon")?1.3:1),l=Math.round((t.biomassMin+Math.random()*(t.biomassMax-t.biomassMin))*r),h=Math.round((t.oreMin+Math.random()*(t.oreMax-t.oreMin))*r),o=Math.round((t.iceMin+Math.random()*(t.iceMax-t.iceMin))*r),i=Math.round(t.growthReward*(a?1:.4)),c=Math.min(1,t.geneChance+(s.hasMut("parasite_beacon")?.25:0));let d=0;a&&Math.random()<c&&(d=1+Math.floor(Math.random()*t.geneMax));const m=Math.round(t.armorWear*(1-s.armorWearResist)*(a?.7:1.2));this.save.biomass+=l,this.save.oreStock+=h,this.save.iceStock+=o,this.save.growthExp+=i,this.save.genes+=d,this.save.armorPct=Math.max(15,this.save.armorPct-m),this.save.stomachPct=Math.min(100,this.save.stomachPct+(a?28:10)),this.save.completedExpeditions+=1,this.save.activeExpedition=null,a?v.playVictory():v.playDefeat();const g=t.logSnippets[Math.floor(Math.random()*t.logSnippets.length)];u(this.save,`遠征「${t.name}」${a?"大捷":"撤回"}：+${l}🧬 +${h}🪨 +${o}❄️${d>0?` +${d}🧫`:""}。`,a?"gene":"alert"),S(this.save),this.showModal(`
      <h3>${a?"☄️ 軌道掠食大捷":"⚠️ 遠征遭遇強襲撤回"}</h3>
      <div class="item-sub" style="color:#d6e5ff">${g}</div>
      <div class="modal-row"><span>目標星域</span><b>${t.name}</b></div>
      <div class="modal-row"><span>掠奪生質</span><b style="color:#e4b5ff">+${l.toLocaleString()} 🧬</b></div>
      <div class="modal-row"><span>採集冰岩礦石</span><b style="color:#e4d8ee">+${h} 🪨</b></div>
      <div class="modal-row"><span>回收彗星水冰</span><b style="color:#a9c8ff">+${o} ❄️</b></div>
      <div class="modal-row"><span>體長成長經驗</span><b style="color:#f5c25b">+${i}</b></div>
      <div class="modal-row"><span>稀有基因樣本</span><b style="color:#ffe3a3">+${d} 🧫</b></div>
      <div class="modal-row"><span>冰岩裝甲磨損</span><b style="color:#ff8a70">-${m}%</b></div>
      <button class="evolve-btn" id="btn-close-modal">收下戰利品</button>
    `),this.afterUserAction()}showOfflineModal(e){const t=Math.max(1,Math.round(e.elapsedSec/60));this.showModal(`
      <h3>🌌 深空離線巡航報告</h3>
      <div class="item-sub">在你離開觀測艙的 ${t} 分鐘內，巨鯨母艦自主巡航並吞噬星際物質：</div>
      <div class="modal-row"><span>深空航行距離</span><b>${e.distanceKm.toLocaleString()} km</b></div>
      <div class="modal-row"><span>回收生質</span><b style="color:#e4b5ff">+${e.biomassGained.toLocaleString()} 🧬</b></div>
      <div class="modal-row"><span>採集冰岩礦石</span><b style="color:#e4d8ee">+${e.oreGained} 🪨</b></div>
      <div class="modal-row"><span>採集彗星水冰</span><b style="color:#a9c8ff">+${e.iceGained} ❄️</b></div>
      <div class="modal-row"><span>體長自然成長</span><b style="color:#f5c25b">+${e.growthGained}</b></div>
      <div class="modal-row"><span>離線完成孵化</span><b>${e.hatchedCount} 單位</b></div>
      <button class="evolve-btn" id="btn-close-modal">確認並繼續觀測</button>
    `)}showLogsModal(){this.showModal(`
      <h3>📡 深空生物觀測日誌</h3>
      <div class="log-list">
        ${this.save.logs.map(e=>`<div class="log-item"><b>[${e.time}]</b>${e.text}</div>`).join("")}
      </div>
      <div style="display:flex;gap:8px;margin-top:4px">
        <button class="act-btn" id="btn-reset-save" style="background:rgba(160,40,40,0.65)">重置存檔</button>
        <button class="evolve-btn" id="btn-close-modal" style="flex:1">關閉</button>
      </div>
    `),this.elModalRoot.querySelector("#btn-reset-save")?.addEventListener("click",()=>{window.confirm("確定要重新培育一隻全新的深空幼鯨嗎？目前養成進度將清空。")&&(this.save=ie(),this.draftSquad={},this.closeModal(),this.afterUserAction())})}showModal(e){this.elModalRoot.innerHTML=`<div class="modal-backdrop"><div class="modal-card">${e}</div></div>`,this.elModalRoot.querySelector("#btn-close-modal")?.addEventListener("click",()=>{v.playClick(),this.closeModal()})}closeModal(){this.elModalRoot.innerHTML=""}afterUserAction(){S(this.save),this.updateLiveTelemetry(),this.renderPanel(),this.renderNav()}}const H=document.getElementById("app");H&&new re(H);"serviceWorker"in navigator&&window.addEventListener("load",()=>{navigator.serviceWorker.register("./sw.js",{scope:"./"}).catch(()=>{})});
