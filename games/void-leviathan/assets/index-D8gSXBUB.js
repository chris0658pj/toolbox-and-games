(function(){const t=document.createElement("link").relList;if(t&&t.supports&&t.supports("modulepreload"))return;for(const a of document.querySelectorAll('link[rel="modulepreload"]'))s(a);new MutationObserver(a=>{for(const n of a)if(n.type==="childList")for(const l of n.addedNodes)l.tagName==="LINK"&&l.rel==="modulepreload"&&s(l)}).observe(document,{childList:!0,subtree:!0});function e(a){const n={};return a.integrity&&(n.integrity=a.integrity),a.referrerPolicy&&(n.referrerPolicy=a.referrerPolicy),a.crossOrigin==="use-credentials"?n.credentials="include":a.crossOrigin==="anonymous"?n.credentials="omit":n.credentials="same-origin",n}function s(a){if(a.ep)return;a.ep=!0;const n=e(a);fetch(a.href,n)}})();let P=null;function K(r){return new Promise((t,e)=>{const s=new Image;s.onload=()=>t(s),s.onerror=()=>e(new Error(`Failed to load image: ${r}`)),s.src=r})}async function X(){if(P)return P;const[r,t,e]=await Promise.all([K("./assets/void_leviathan_sprite_512.png"),K("./assets/void_leviathan_portrait_512.png"),K("./assets/void_leviathan_concept_16x9.jpg")]);return P={leviathanSprite:r,leviathanPortrait:t,conceptBg:e},P}class Y{ctx=null;enabled=!0;ensure(){if(!this.enabled)return null;if(!this.ctx){const t=window.AudioContext||window.webkitAudioContext;if(!t)return null;this.ctx=new t}return this.ctx.state==="suspended"&&this.ctx.resume(),this.ctx}unlock(){this.ensure()}playTone(t,e,s,a,n=.08,l=0){const c=this.ensure();if(!c)return;const o=c.currentTime+l,i=c.createOscillator(),h=c.createGain();i.type=a,i.frequency.setValueAtTime(t,o),i.frequency.exponentialRampToValueAtTime(Math.max(20,e),o+s),h.gain.setValueAtTime(1e-4,o),h.gain.linearRampToValueAtTime(n,o+.012),h.gain.exponentialRampToValueAtTime(1e-4,o+s),i.connect(h),h.connect(c.destination),i.start(o),i.stop(o+s+.02)}playTorpedo(t){t?(this.playTone(460,190,.14,"sawtooth",.045),this.playTone(720,320,.1,"triangle",.035,.02)):(this.playTone(320,95,.15,"sawtooth",.055),this.playTone(180,65,.16,"sine",.05,.01))}playExplosion(t=!1){const e=t?.36:.19;this.playTone(t?120:165,28,e,"sawtooth",t?.1:.06),this.playTone(t?85:110,22,e*1.1,"triangle",t?.09:.05,.02)}playInfect(){this.playTone(280,620,.18,"sine",.06),this.playTone(420,880,.16,"triangle",.05,.07)}playDash(){this.playTone(160,520,.22,"sine",.075),this.playTone(220,740,.18,"triangle",.05,.03)}playOverheat(){this.playTone(540,380,.16,"square",.05),this.playTone(480,310,.18,"square",.05,.18)}playIceCool(){this.playTone(620,1080,.2,"sine",.06)}playPodImpact(){this.playTone(150,34,.34,"sawtooth",.11),this.playTone(90,26,.4,"sine",.1,.01)}playUpgrade(){this.playTone(320,480,.11,"triangle",.07),this.playTone(480,720,.14,"triangle",.07,.09),this.playTone(720,960,.18,"sine",.07,.18)}playClick(){this.playTone(480,340,.05,"triangle",.04)}playVictory(){[262,330,392,523].forEach((e,s)=>this.playTone(e,e*1.02,.22,"triangle",.07,s*.11))}playDefeat(){[310,260,210,155].forEach((e,s)=>this.playTone(e,e*.94,.25,"sawtooth",.06,s*.12))}}const p=new Y,Z={palette:{background:"#15131a",radiatorGlow:"#ff5e3a",plasmaExhaust:"#a9c8ff"}},U={visualDirection:Z},E=U.visualDirection.palette,R=[{stage:1,name:"深空幼鯨",en:"Void Juvenile",lengthMeters:320,wingspanMeters:210,massText:"42 萬噸",requiredGrowth:0,evolveBiomassCost:0,evolveGeneCost:0,spriteScale:.72,escortTorpedoes:0,description:"剛脫離母星重力井的幼年星艦生物，幾丁質甲殼尚薄，需吞噬彗星水冰與碎石累積質量。"},{stage:2,name:"巡航幼母體",en:"Orbital Adolescent",lengthMeters:1200,wingspanMeters:820,massText:"1,400 萬噸",requiredGrowth:180,evolveBiomassCost:220,evolveGeneCost:1,spriteScale:.82,escortTorpedoes:2,description:"十字四翼紅外毛細血管網成形，背腹魚雷槽開始孕育第一批無翼骨鑽活體魚雷。"},{stage:3,name:"軌道掠食者",en:"LEO Predator Carrier",lengthMeters:2600,wingspanMeters:1750,massText:"6,800 萬噸",requiredGrowth:620,evolveBiomassCost:680,evolveGeneCost:3,spriteScale:.92,escortTorpedoes:4,description:"前腹蜂巢空投艙全面啟用，能懸停於近地軌道傾瀉燒蝕孢子囊掠食殖民衛星。"},{stage:4,name:"深空寄生巨鯨母艦",en:"Void Brood Leviathan",lengthMeters:4200,wingspanMeters:2800,massText:"1.8 億噸",requiredGrowth:1650,evolveBiomassCost:1850,evolveGeneCost:7,spriteScale:1,escortTorpedoes:6,description:"小行星級完全體生物航母！體長 4.2 公里、十字翼展 2.8 公里，足以令整座星區艦隊戰慄。"},{stage:5,name:"星域吞噬古神",en:"Apex Sector Behemoth",lengthMeters:8400,wingspanMeters:5600,massText:"9.6 億噸",requiredGrowth:3900,evolveBiomassCost:4800,evolveGeneCost:15,spriteScale:1.08,escortTorpedoes:8,description:"超越已知生物尺度上限的活體星際要塞，周身環繞感染護衛艦與雙層紅外熔岩光環。"}],D=[{id:"ice_rock_armor",name:"冰岩複合裝甲",en:"Ice-Rock Carapace",icon:"🛡️",color:"#8f7d99",maxLevel:10,lore:"分泌生物樹脂黏合小行星碎石與水冰，抵抗宇宙射線與遠征防空火力。",effectText:r=>`微隕石磨損 -${Math.min(72,(r-1)*8)}%｜遠征護甲戰力 +${(r-1)*14}%`,upgradeCost:r=>Math.round(75*Math.pow(1.48,r-1))},{id:"cruciform_radiators",name:"十字脈管散熱翼",en:"Cruciform Radiators",icon:"🔥",color:"#ff5e3a",maxLevel:10,lore:"真空無空氣對流，靠上下左右四片紅外薄膜翼將體內廢熱輻射排入深空。",effectText:r=>`過熱臨界 ${780+(r-1)*35} K｜被動排熱 ${(6.5+(r-1)*2.1).toFixed(1)} K/秒`,upgradeCost:r=>Math.round(80*Math.pow(1.48,r-1))},{id:"dorsal_ventral_bays",name:"背腹寄生魚雷槽",en:"Void Scourge Bays",icon:"🚀",color:"#d772ff",maxLevel:10,lore:"中段背腹雙面發射腔，自動攔截飄過的小行星殘骸並強化遠征太空火力。",effectText:r=>`魚雷自動攔截採集每 ${Math.max(4,15-r)} 秒｜遠征火力 +${(r-1)*16}%`,upgradeCost:r=>Math.round(90*Math.pow(1.5,r-1))},{id:"ventral_drop_bay",name:"前腹軌道空投艙",en:"Orbital Drop-Pod Bay",icon:"☄️",color:"#ff9642",maxLevel:10,lore:"鯨首後方巨型暗紅蜂巢腔，負責孵化並向行星傾瀉高階燒蝕空投孢子囊。",effectText:r=>`孵化速度 +${(r-1)*18}%｜遠征載運上限 ${4+r*2} 單位｜解鎖至 T${r>=5?3:r>=2?2:1}`,upgradeCost:r=>Math.round(95*Math.pow(1.52,r-1))},{id:"sphincter_thrusters",name:"尾端四聯電漿噴口",en:"Sphincter Thrusters",icon:"⚡",color:"#a9c8ff",maxLevel:10,lore:"吞噬彗星水冰作為反應質量，驅動星際巡航採集與加速軌道遠征往返。",effectText:r=>`巡航產出 +${(r-1)*24}%｜遠征耗時縮短 ${Math.min(45,(r-1)*5)}%`,upgradeCost:r=>Math.round(85*Math.pow(1.48,r-1))}],B=[{id:"resin_regen",name:"樹脂自癒甲殼",icon:"🪨",geneCost:2,reqStage:1,desc:"冰岩裝甲每分鐘自動緩慢回修 +3%，休眠偽裝時回修效率加倍。"},{id:"thermal_incubator",name:"紅外餘熱催孵",icon:"🌡️",geneCost:2,reqStage:1,desc:"處於最佳代謝體溫區間（360–680 K）時，孵化速度額外 +35%。"},{id:"cryo_digestion",name:"超低溫彗星消化胃",icon:"❄️",geneCost:3,reqStage:2,desc:"每次吞噬或投餵彗星水冰時，額外轉化 +28 生質與 +18 體長成長。"},{id:"auto_harvester",name:"複眼鎖定自動收割",icon:"👁️",geneCost:4,reqStage:2,desc:"背腹魚雷槽會更主動鎖定飄過深空的資源，並使漂流物收割量 +45%。"},{id:"parasite_beacon",name:"寄生奪艦信標",icon:"👾",geneCost:5,reqStage:3,desc:"軌道遠征帶回稀有基因樣本機率 +25%，生質戰利品 +30%。"},{id:"twin_brood",name:"蜂巢雙胎分裂",icon:"🥚",geneCost:6,reqStage:3,desc:"孵化任何魚雷或空投孢子囊完成時，有 35% 機率額外多產出 1 枚。"},{id:"void_metabolism",name:"零重力永動代謝",icon:"🌌",geneCost:8,reqStage:4,desc:"離線深空巡航收益上限延長至 24 小時，且總產出倍率 ×1.6。"}],L=[{id:"torp_explosive",category:"torpedo",tier:1,name:"烈爆破盾魚雷",en:"Explosive Bio-Torpedo",icon:"🔥",color:"#ff7048",biomassCost:24,hatchSec:12,power:28,reqDropBayLv:1,desc:"雙液高能爆轟彈頭，撕裂敵艦護盾與軌道防線。"},{id:"torp_parasitic",category:"torpedo",tier:1,name:"破甲寄生魚雷",en:"Parasitic Boarding Torpedo",icon:"🦠",color:"#d772ff",biomassCost:32,hatchSec:16,power:38,reqDropBayLv:1,desc:"骨鑽融穿敵艦船殼灌入突擊蟲，奪艦並大幅提升基因樣本掉落。"},{id:"pod_drone",category:"pod",tier:1,name:"T1 先遣建巢囊",en:"Pioneer Hive Pod",icon:"🟣",color:"#b05ce8",biomassCost:36,hatchSec:18,power:42,reqDropBayLv:1,desc:"內載工蜂全能種子，落地侵蝕地表建立前哨採集額外生質。"},{id:"pod_assault",category:"pod",tier:1,name:"T1 突擊登陸囊",en:"Assault Swarm Pod",icon:"🪲",color:"#e05043",biomassCost:44,hatchSec:20,power:56,reqDropBayLv:1,desc:"異化蟲群＋自爆蟲混編，落地瞬清地表防空陣地。"},{id:"pod_acid",category:"pod",tier:2,name:"T2 酸液砲甲獸繭",en:"Acid Artillery Cocoon",icon:"🧪",color:"#76e872",biomassCost:88,hatchSec:32,power:125,reqDropBayLv:2,desc:"厚甲碳化重繭，破繭後遠距溶穿人類重裝堡壘與坦克。"},{id:"pod_lurker",category:"pod",tier:2,name:"T2 寄生潛伏者繭",en:"Lurker Spine Cocoon",icon:"🦂",color:"#9b59b6",biomassCost:96,hatchSec:36,power:142,reqDropBayLv:3,desc:"潛地穿刺地刺突襲敵軍裝甲縱隊，極難被攔截。"},{id:"pod_ultralisk",category:"pod",tier:3,name:"T3 破城雷獸重繭",en:"Siege Ultralisk Pod",icon:"🦏",color:"#ff9642",biomassCost:210,hatchSec:55,power:340,reqDropBayLv:5,desc:"35 公尺級重型燒蝕空投繭，落地動能震碎城牆並橫掃戰場。"},{id:"pod_broodlord",category:"pod",tier:3,name:"T3 大氣寄生王蟲繭",en:"Atmospheric Broodlord Pod",icon:"👑",color:"#f5c25b",biomassCost:240,hatchSec:60,power:390,reqDropBayLv:5,desc:"行星大氣制空旗艦生物，全面統御地表蟲群斬首敵方指揮核心。"}],q=[{id:"ice_belt",code:"ZONE 01",name:"幽影彗星冰礦帶",en:"Umbra Comet Belt",reqStage:1,durationSec:25,recommendedPower:65,biomassMin:95,biomassMax:145,growthReward:42,geneChance:.45,geneMax:1,armorWear:5,heatGain:32,planetColor:"#4a6b8c",atmosphereColor:"#a9c8ff",desc:"無人冰岩小行星帶，適合初期派出魚雷與工蜂囊低風險收割生質與水冰。",logSnippets:["骨鑽魚雷擊碎富冰小行星核，引流液態水冰與有機塵埃回艦。","先遣工蜂囊在暗礁表層建立微型採集瘤，滿載生質脫離重力井。"]},{id:"kepler_outpost",code:"ZONE 02",name:"凱普勒前哨殖民星",en:"Kepler Outpost IV",reqStage:1,durationSec:40,recommendedPower:170,biomassMin:210,biomassMax:310,growthReward:92,geneChance:.65,geneMax:2,armorWear:10,heatGain:55,planetColor:"#3f5a78",atmosphereColor:"#6ca8e6",desc:"人類邊境前哨星，軌道有輕型護衛艦巡邏，地表儲備豐富生質庫。",logSnippets:["寄生魚雷咬穿巡邏護衛艦裝甲，成功奪取艦體能源核心。","燒蝕空投囊劃破大氣層直擊前哨農牧區，大量生質已透過王蟲回運。"]},{id:"anvil_forge",code:"ZONE 03",name:"鐵砧重工礦業衛星",en:"Anvil Forge Moon",reqStage:2,durationSec:60,recommendedPower:390,biomassMin:460,biomassMax:650,growthReward:195,geneChance:.85,geneMax:3,armorWear:15,heatGain:78,planetColor:"#6b4738",atmosphereColor:"#e68c53",desc:"遍布重型防空陣地與軌道冶煉廠的衛星，可掠奪高純度基因變異樣本。",logSnippets:["酸液砲甲獸破繭後熔穿軌道防空砲台，前腹蜂巢順利擴大投送窗口。","熔煉區下層檢獲人類生化實驗樣本，已送入母艦基因庫解析。"]},{id:"wreck_graveyard",code:"ZONE 04",name:"聯邦巡洋艦墓場",en:"Federal Cruiser Graveyard",reqStage:3,durationSec:85,recommendedPower:780,biomassMin:920,biomassMax:1280,growthReward:390,geneChance:1,geneMax:4,armorWear:20,heatGain:105,planetColor:"#4c3e66",atmosphereColor:"#d772ff",desc:"戰後漂流的巨艦殘骸帶，殘留高能反應爐與自動化防禦砲網。",logSnippets:["破甲寄生群成功癱瘓自動防禦無畏艦，將整座船塢生質與重金屬吞噬殆盡。","母艦消化胃吸收高能有機冷卻液，十字散熱翼短暫呈現熾白紅外輝光。"]},{id:"aegis_prime",code:"ZONE 05",name:"神盾星區首府星",en:"Aegis Citadel Prime",reqStage:4,durationSec:110,recommendedPower:1550,biomassMin:1850,biomassMax:2550,growthReward:780,geneChance:1,geneMax:6,armorWear:26,heatGain:135,planetColor:"#5c2d4a",atmosphereColor:"#ff5e3a",desc:"人類星區司令部所在行星，唯有完全體 4.2km 巨鯨母艦與 T3 重繭軍團足以吞噬。",logSnippets:["破城雷獸重繭如流星雨砸碎行星護盾發生器，紫色菌毯覆蓋整座首都大陸！","大氣寄生王蟲壓制軌道防空網，母艦完成史詩級行星生質收割。"]}];function A(r){return R.find(t=>t.stage===r)??R[0]}function k(r){return R.find(t=>t.stage===r+1)??null}function w(r){return L.find(t=>t.id===r)??L[0]}function T(r){return q.find(t=>t.id===r)??q[0]}function b(r){const t=r.organs.ice_rock_armor??1,e=r.organs.cruciform_radiators??1,s=r.organs.dorsal_ventral_bays??1,a=r.organs.ventral_drop_bay??1,n=r.organs.sphincter_thrusters??1,l=Q=>r.mutations.includes(Q),c=780+(e-1)*35,o=350,i=Math.min(c-90,680+(e-1)*15),h=r.tempK>=o&&r.tempK<=i&&!r.dormant,d=r.tempK>=c*.94,m=(6.5+(e-1)*2.1)*(r.dormant?2.1:1),y=32+(e-1)*9,u=1+(r.stage-1)*.55,$=r.stomachPct>20?1:.45,M=d?.45:h?1.35:1,g=r.dormant?.35:1,v=l("void_metabolism")?1.6:1,x=(1.45+(n-1)*.55)*u*$*M*g*v,_=(.42+(n-1)*.14)*(r.stomachPct>30?1:.3)*M*(r.dormant?.25:1),I=(1+(a-1)*.18)*(h&&l("thermal_incubator")?1.35:h?1.15:1)*(d?.45:1),H=4+a*2,N=Math.max(.55,1-(n-1)*.05),W=1+(t-1)*.14+(s-1)*.16,z=Math.max(4,15-s)*(l("auto_harvester")?.72:1),j=Math.min(.72,(t-1)*.08),V=l("auto_harvester")?1.45:1;return{maxTempK:c,optimalMinK:o,optimalMaxK:i,inOptimalTemp:h,isOverheated:d,passiveCoolingPerSec:m,manualCoolAmount:y,biomassPerSec:x,growthPerSec:_,hatchSpeedMult:I,maxExpeditionSlots:H,expeditionTimeMult:N,organPowerMult:W,autoInterceptSec:z,armorWearResist:j,driftHarvestMult:V,hasMut:l}}class J{canvas;ctx;assets;getSave;callbacks;width=390;height=300;dpr=1;rafId=null;lastTs=0;elapsed=0;running=!1;shipX=195;shipY=148;shipPulse=0;thrustBoost=0;scanWave=0;evolveFlash=0;nextDriftId=1;driftSpawnTimer=2.5;autoInterceptTimer=8;stars=[];drifts=[];torpedoes=[];outboundPods=[];particles=[];rings=[];callouts=[];constructor(t,e,s,a){this.canvas=t,this.ctx=t.getContext("2d"),this.assets=e,this.getSave=s,this.callbacks=a,this.resize(),this.initStars(),this.spawnDrift("ice"),this.canvas.addEventListener("pointerdown",this.onPointerDown),window.addEventListener("resize",this.resize)}resize=()=>{const t=this.canvas.parentElement;if(!t)return;const e=t.getBoundingClientRect();this.width=Math.max(300,e.width),this.height=Math.max(220,e.height),this.dpr=Math.min(window.devicePixelRatio||1,2),this.canvas.width=Math.round(this.width*this.dpr),this.canvas.height=Math.round(this.height*this.dpr),this.ctx.setTransform(this.dpr,0,0,this.dpr,0,0),this.shipX=this.width*.51,this.shipY=this.height*.49};initStars(){this.stars=[];const t=["#ffffff","#a9c8ff","#d772ff","#ffcab0"];for(let e=0;e<64;e++)this.stars.push({x:Math.random()*this.width,y:Math.random()*this.height,r:.6+Math.random()*1.6,speed:6+Math.random()*26,alpha:.25+Math.random()*.7,color:t[e%t.length]})}start(){this.running||(this.running=!0,this.lastTs=performance.now(),this.loop(this.lastTs))}destroy(){this.running=!1,this.rafId!==null&&(cancelAnimationFrame(this.rafId),this.rafId=null),this.canvas.removeEventListener("pointerdown",this.onPointerDown),window.removeEventListener("resize",this.resize)}spawnDrift(t){if(this.drifts.length>=4)return;const e=Math.random(),s=t??(e<.4?"ice":e<.75?"ore":"wreck"),a=Math.random()<.5,n=a?-22:this.width+22,l=34+Math.random()*(this.height-82),c=(a?1:-1)*(16+Math.random()*18),o=(Math.random()-.5)*10;this.drifts.push({id:this.nextDriftId++,kind:s,x:n,y:l,vx:c,vy:o,r:s==="wreck"?16:14,rot:Math.random()*Math.PI*2,vrot:(Math.random()-.5)*1.2,targeted:!1})}emitZoneEffect(t,e,s){this.shipPulse=1;const a=this.currentShipDrawSize();let n=this.shipX,l=this.shipY;if(t==="head")n-=a*.3,l+=a*.08,this.scanWave=1;else if(t==="radiators"){l-=a*.1;for(let c=0;c<16;c++){const o=Math.PI*2*c/16;this.particles.push({x:this.shipX,y:this.shipY,vx:Math.cos(o)*75,vy:Math.sin(o)*65,life:.55,maxLife:.55,size:4,color:E.radiatorGlow})}}else if(t==="drop_bay")n-=a*.14,l+=a*.22;else if(t==="thrusters"){n+=a*.34,l-=a*.14,this.thrustBoost=1.1;for(let c=0;c<18;c++)this.particles.push({x:n+(Math.random()-.5)*16,y:l+(Math.random()-.5)*16,vx:65+Math.random()*105,vy:-35+(Math.random()-.5)*65,life:.45+Math.random()*.25,maxLife:.7,size:3.5+Math.random()*3,color:E.plasmaExhaust})}else if(t==="torpedo_bay"){const c=this.drifts.find(o=>!o.targeted);c&&this.launchInterceptorAt(c,!1)}this.rings.push({x:n,y:l,r:8,maxR:t==="head"?130:62,life:.55,maxLife:.55,color:s}),this.callouts.push({x:Math.max(70,Math.min(this.width-70,n)),y:Math.max(30,l-16),text:e,color:s,life:1.3,maxLife:1.3})}triggerFeedEffect(t){const e=t==="ice"?"#a9c8ff":t==="ore"?"#c2b0cc":"#d772ff",s=t==="ice"?"❄️ 吞噬彗星水冰 · 核心降溫":t==="ore"?"🪨 黏合小行星碎石 · 甲殼修復":"🧬 消化胃注入高能生質";this.shipPulse=1;for(let a=0;a<18;a++){const n=Math.random()*Math.PI*2,l=62+Math.random()*32,c=this.shipX+Math.cos(n)*l,o=this.shipY+Math.sin(n)*l;this.particles.push({x:c,y:o,vx:(this.shipX-c)*2.1,vy:(this.shipY-o)*2.1,life:.48,maxLife:.48,size:3.4,color:e})}this.rings.push({x:this.shipX,y:this.shipY,r:16,maxR:78,life:.55,maxLife:.55,color:e}),this.callouts.push({x:this.shipX,y:this.shipY-54,text:s,color:e,life:1.4,maxLife:1.4})}triggerEvolveEffect(t){this.evolveFlash=1.4,this.shipPulse=1.5;for(let e=0;e<42;e++){const s=Math.PI*2*e/42,a=55+Math.random()*145;this.particles.push({x:this.shipX,y:this.shipY,vx:Math.cos(s)*a,vy:Math.sin(s)*a,life:.8+Math.random()*.4,maxLife:1.2,size:3.5+Math.random()*4,color:e%2===0?"#f5c25b":"#d772ff"})}this.rings.push({x:this.shipX,y:this.shipY,r:10,maxR:165,life:.9,maxLife:.9,color:"#f5c25b"}),this.callouts.push({x:this.shipX,y:this.shipY-68,text:`✨ 體型蛻變：${t}`,color:"#f5c25b",life:2,maxLife:2})}triggerExpeditionLaunch(t){const e=Math.max(3,Math.min(12,t)),s=this.currentShipDrawSize(),a=this.shipX-s*.14,n=this.shipY+s*.22;for(let l=0;l<e;l++)this.outboundPods.push({x:a+(Math.random()-.5)*26,y:n+(Math.random()-.5)*12,vx:-48-Math.random()*60,vy:85+Math.random()*65,color:l%2===0?"#ff6f42":"#d772ff",life:1.6});this.rings.push({x:a,y:n,r:8,maxR:68,life:.6,maxLife:.6,color:"#ff6f42"}),this.callouts.push({x:this.shipX,y:this.shipY-58,text:"☄️ 遠征空投蟲群出艙！",color:"#ff9642",life:1.5,maxLife:1.5})}launchInterceptorAt(t,e){t.targeted=!0,p.playTorpedo(!e);const s=Math.atan2(t.y-this.shipY,t.x-this.shipX);this.torpedoes.push({x:this.shipX+(Math.random()-.5)*18,y:this.shipY+(Math.random()-.5)*14,vx:Math.cos(s)*240,vy:Math.sin(s)*240,targetId:t.id,color:t.kind==="ice"?"#a9c8ff":t.kind==="wreck"?"#d772ff":"#ff8a52",life:2.4})}currentShipDrawSize(){const t=this.getSave(),e=A(t.stage);return Math.min(this.width*.64,this.height*.84,245)*e.spriteScale}onPointerDown=t=>{p.unlock();const e=this.canvas.getBoundingClientRect(),s=t.clientX-e.left,a=t.clientY-e.top;for(const i of this.drifts)if(!i.targeted&&Math.hypot(i.x-s,i.y-a)<=i.r+22){this.launchInterceptorAt(i,!1);return}const n=this.currentShipDrawSize(),l=(s-this.shipX)/n,c=(a-this.shipY)/n;if(Math.hypot(l,c)>.52)return;let o="torpedo_bay";l<-.22&&c>-.1&&c<.28?o="head":l<.04&&c>=.16?o="drop_bay":l>.22&&c<.06?o="thrusters":(c<-.15||l>.12&&c>.06)&&(o="radiators"),this.callbacks.onZoneTap(o,s,a)};loop=t=>{if(!this.running)return;const e=Math.min(.05,Math.max(.001,(t-this.lastTs)/1e3));this.lastTs=t,this.elapsed+=e,this.update(e),this.render(),this.rafId=requestAnimationFrame(this.loop)};update(t){const e=this.getSave(),s=b(e);this.shipPulse>0&&(this.shipPulse=Math.max(0,this.shipPulse-t*3.2)),this.thrustBoost>0&&(this.thrustBoost=Math.max(0,this.thrustBoost-t*1.4)),this.scanWave>0&&(this.scanWave=Math.max(0,this.scanWave-t*1.5)),this.evolveFlash>0&&(this.evolveFlash=Math.max(0,this.evolveFlash-t*1.1));const a=e.dormant?.25:1+this.thrustBoost*2.2;for(const o of this.stars)o.x+=o.speed*.72*a*t,o.y-=o.speed*.36*a*t,o.x>this.width+4&&(o.x=-4),o.y<-4&&(o.y=this.height+4);const n=this.currentShipDrawSize(),l=this.shipX+n*.36,c=this.shipY-n*.14;if(!e.dormant&&Math.random()<(this.thrustBoost>0?.9:.32)&&this.particles.push({x:l+(Math.random()-.5)*14,y:c+(Math.random()-.5)*14,vx:36+Math.random()*44,vy:-16+(Math.random()-.5)*18,life:.38+Math.random()*.22,maxLife:.6,size:this.thrustBoost>0?3.8:2.1,color:E.plasmaExhaust}),e.dormant&&Math.random()<.2&&this.particles.push({x:this.shipX+(Math.random()-.5)*n*.6,y:this.shipY+(Math.random()-.5)*n*.4,vx:(Math.random()-.5)*10,vy:-12-Math.random()*14,life:.7,maxLife:.7,size:2.2,color:"#a9e2ff"}),this.driftSpawnTimer-=t,this.driftSpawnTimer<=0&&(this.driftSpawnTimer=5.2+Math.random()*3.5,this.spawnDrift()),!e.dormant&&(this.autoInterceptTimer-=t,this.autoInterceptTimer<=0)){const o=this.drifts.find(i=>!i.targeted);o?(this.launchInterceptorAt(o,!0),this.autoInterceptTimer=s.autoInterceptSec):this.autoInterceptTimer=2}for(let o=this.drifts.length-1;o>=0;o--){const i=this.drifts[o];i.x+=i.vx*t,i.y+=i.vy*t,i.rot+=i.vrot*t,(i.x<-55||i.x>this.width+55||i.y<-45||i.y>this.height+45)&&this.drifts.splice(o,1)}for(let o=this.torpedoes.length-1;o>=0;o--){const i=this.torpedoes[o];i.life-=t;const h=this.drifts.find(d=>d.id===i.targetId);if(h){const d=Math.atan2(h.y-i.y,h.x-i.x);if(i.vx=Math.cos(d)*280,i.vy=Math.sin(d)*280,i.x+=i.vx*t,i.y+=i.vy*t,Math.hypot(h.x-i.x,h.y-i.y)<h.r+10){this.harvestDrift(h),this.torpedoes.splice(o,1);continue}}else i.x+=i.vx*t,i.y+=i.vy*t;Math.random()<.65&&this.particles.push({x:i.x,y:i.y,vx:-i.vx*.08,vy:-i.vy*.08,life:.22,maxLife:.22,size:2.2,color:i.color}),i.life<=0&&this.torpedoes.splice(o,1)}for(let o=this.outboundPods.length-1;o>=0;o--){const i=this.outboundPods[o];i.life-=t,i.x+=i.vx*t,i.y+=i.vy*t,Math.random()<.7&&this.particles.push({x:i.x,y:i.y,vx:-i.vx*.12,vy:-i.vy*.12,life:.28,maxLife:.28,size:2.8,color:"#ff8a47"}),i.life<=0&&this.outboundPods.splice(o,1)}for(let o=this.particles.length-1;o>=0;o--){const i=this.particles[o];i.life-=t,i.x+=i.vx*t,i.y+=i.vy*t,i.life<=0&&this.particles.splice(o,1)}for(let o=this.rings.length-1;o>=0;o--){const i=this.rings[o];i.life-=t,i.r=i.maxR*(1-i.life/i.maxLife),i.life<=0&&this.rings.splice(o,1)}for(let o=this.callouts.length-1;o>=0;o--){const i=this.callouts[o];i.life-=t,i.y-=22*t,i.life<=0&&this.callouts.splice(o,1)}}harvestDrift(t){const e=this.drifts.findIndex(a=>a.id===t.id);e>=0&&this.drifts.splice(e,1);const s=t.kind==="ice"?"#a9c8ff":t.kind==="ore"?"#c2b0cc":"#d772ff";for(let a=0;a<14;a++){const n=Math.random()*Math.PI*2,l=28+Math.random()*88;this.particles.push({x:t.x,y:t.y,vx:Math.cos(n)*l,vy:Math.sin(n)*l,life:.35+Math.random()*.22,maxLife:.58,size:2.8,color:s})}this.rings.push({x:t.x,y:t.y,r:4,maxR:38,life:.35,maxLife:.35,color:s}),this.callouts.push({x:Math.max(60,Math.min(this.width-60,t.x)),y:Math.max(24,t.y-10),text:t.kind==="ice"?"❄️ +1 彗星水冰":t.kind==="ore"?"🪨 +1 小行星碎石":"🛰️ 吞噬殘骸生質!",color:s,life:1.25,maxLife:1.25}),this.callbacks.onDriftHarvested(t.kind,!1)}render(){const t=this.ctx,e=this.getSave(),s=A(e.stage),a=b(e),n=t.createLinearGradient(0,0,0,this.height);n.addColorStop(0,"#0b0911"),n.addColorStop(.55,E.background),n.addColorStop(1,"#22172a"),t.fillStyle=n,t.fillRect(0,0,this.width,this.height);const l=t.createRadialGradient(this.width*.72,this.height*.24,10,this.width*.72,this.height*.24,this.width*.65);l.addColorStop(0,"rgba(138, 62, 168, 0.16)"),l.addColorStop(.6,"rgba(255, 94, 58, 0.05)"),l.addColorStop(1,"transparent"),t.fillStyle=l,t.fillRect(0,0,this.width,this.height);for(const v of this.stars)t.globalAlpha=v.alpha,t.fillStyle=v.color,t.beginPath(),t.arc(v.x,v.y,v.r,0,Math.PI*2),t.fill();t.globalAlpha=1;const c=this.width*.95,o=this.width*.12,i=this.height+c*.78,h=t.createRadialGradient(o,i,c*.92,o,i,c*1.09);h.addColorStop(0,"#2c3d59"),h.addColorStop(.5,"rgba(124, 174, 240, 0.26)"),h.addColorStop(1,"transparent"),t.fillStyle=h,t.beginPath(),t.arc(o,i,c*1.09,0,Math.PI*2),t.fill(),t.strokeStyle="rgba(169, 200, 255, 0.14)",t.lineWidth=1;const d=10,m=14;t.beginPath(),t.moveTo(d,d+m),t.lineTo(d,d),t.lineTo(d+m,d),t.moveTo(this.width-d-m,d),t.lineTo(this.width-d,d),t.lineTo(this.width-d,d+m),t.moveTo(d,this.height-d-m),t.lineTo(d,this.height-d),t.lineTo(d+m,this.height-d),t.moveTo(this.width-d-m,this.height-d),t.lineTo(this.width-d,this.height-d),t.lineTo(this.width-d,this.height-d-m),t.stroke();for(const v of this.drifts)this.drawDriftObject(t,v);const y=Math.sin(this.elapsed*(e.dormant?1:2))*4.5,u=this.currentShipDrawSize()*(1+this.shipPulse*.045),$=Math.max(0,Math.min(1,(e.tempK-280)/(a.maxTempK-280)));t.save(),t.translate(this.shipX,this.shipY+y);const M=u*.56,g=t.createRadialGradient(0,0,u*.08,0,0,M);if(e.dormant)g.addColorStop(0,"rgba(130, 198, 255, 0.34)"),g.addColorStop(.65,"rgba(92, 134, 196, 0.12)"),g.addColorStop(1,"transparent");else{const v=.85+Math.sin(this.elapsed*(a.isOverheated?14:4.2))*.15;g.addColorStop(0,`rgba(255, 94, 58, ${Math.min(.72,(.14+$*.52)*v)})`),g.addColorStop(.55,`rgba(215, 114, 255, ${.14+e.stage*.03})`),g.addColorStop(1,"transparent")}if(t.fillStyle=g,t.beginPath(),t.arc(0,0,M,0,Math.PI*2),t.fill(),e.stage>=5&&(t.strokeStyle="rgba(245, 194, 91, 0.25)",t.lineWidth=1.5,t.beginPath(),t.ellipse(0,0,u*.56,u*.34,-.35,0,Math.PI*2),t.stroke()),e.dormant?t.filter="saturate(0.45) brightness(0.84) hue-rotate(15deg)":this.evolveFlash>.1&&(t.filter=`brightness(${1+this.evolveFlash*.65})`),t.drawImage(this.assets.leviathanSprite,-u/2,-u/2,u,u),t.filter="none",s.escortTorpedoes>0)for(let v=0;v<s.escortTorpedoes;v++){const x=this.elapsed*.85+Math.PI*2*v/s.escortTorpedoes,_=Math.cos(x)*u*.5,I=Math.sin(x)*u*.28;t.fillStyle=v%2===0?"#d772ff":"#a9c8ff",t.beginPath(),t.arc(_,I,2.4,0,Math.PI*2),t.fill()}t.restore();for(const v of this.torpedoes)t.save(),t.translate(v.x,v.y),t.rotate(Math.atan2(v.vy,v.vx)),t.fillStyle=v.color,t.beginPath(),t.ellipse(0,0,7,2.4,0,0,Math.PI*2),t.fill(),t.restore();for(const v of this.outboundPods)t.fillStyle=v.color,t.beginPath(),t.arc(v.x,v.y,4.2,0,Math.PI*2),t.fill();for(const v of this.rings)t.globalAlpha=Math.max(0,v.life/v.maxLife),t.strokeStyle=v.color,t.lineWidth=2,t.beginPath(),t.arc(v.x,v.y,v.r,0,Math.PI*2),t.stroke();t.globalAlpha=1;for(const v of this.particles){const x=Math.max(0,v.life/v.maxLife);t.globalAlpha=x,t.fillStyle=v.color,t.beginPath(),t.arc(v.x,v.y,v.size*x,0,Math.PI*2),t.fill()}t.globalAlpha=1,t.textAlign="center";for(const v of this.callouts)t.globalAlpha=Math.max(0,v.life/v.maxLife),t.font="700 12px system-ui, -apple-system, sans-serif",t.fillStyle="#08060c",t.fillText(v.text,v.x+1,v.y+1),t.fillStyle=v.color,t.fillText(v.text,v.x,v.y);t.globalAlpha=1}drawDriftObject(t,e){t.save(),t.translate(e.x,e.y),t.rotate(e.rot);const s=e.kind==="ice"?"rgba(169, 200, 255, 0.45)":e.kind==="ore"?"rgba(196, 170, 212, 0.4)":"rgba(215, 114, 255, 0.55)";t.strokeStyle=s,t.lineWidth=1.2,t.beginPath(),t.arc(0,0,e.r+5+Math.sin(this.elapsed*4+e.id)*2,0,Math.PI*2),t.stroke(),e.kind==="ice"?(t.fillStyle="#9dd2ff",t.strokeStyle="#ffffff",t.lineWidth=1.4,t.beginPath(),t.moveTo(-10,-6),t.lineTo(3,-12),t.lineTo(12,-2),t.lineTo(7,10),t.lineTo(-9,8),t.closePath(),t.fill(),t.stroke()):e.kind==="ore"?(t.fillStyle="#6f5c78",t.strokeStyle="#b99fc4",t.lineWidth=1.4,t.beginPath(),t.moveTo(-11,-3),t.lineTo(-4,-11),t.lineTo(10,-8),t.lineTo(11,6),t.lineTo(-2,11),t.closePath(),t.fill(),t.stroke()):(t.fillStyle="#5a6c82",t.strokeStyle="#d772ff",t.lineWidth=1.6,t.beginPath(),t.rect(-11,-7,22,14),t.fill(),t.stroke(),t.fillStyle="#d772ff",t.beginPath(),t.arc(0,0,3.2,0,Math.PI*2),t.fill()),t.restore()}}const O="void_leviathan_nurture_v2";function F(){const r=new Date,t=String(r.getHours()).padStart(2,"0"),e=String(r.getMinutes()).padStart(2,"0");return`${t}:${e}`}function f(r,t,e="info"){r.logs.unshift({time:F(),text:t,tone:e}),r.logs.length>24&&(r.logs.length=24)}function C(){return{version:2,lastSavedAt:Date.now(),soundEnabled:!0,biomass:140,genes:2,iceStock:3,oreStock:3,growthExp:25,stage:1,totalDistanceKm:1240,tempK:410,armorPct:92,stomachPct:76,dormant:!1,organs:{ice_rock_armor:1,cruciform_radiators:1,dorsal_ventral_bays:1,ventral_drop_bay:1,sphincter_thrusters:1},mutations:[],broods:{torp_explosive:2,pod_drone:1},totalHatched:{torp_explosive:2,pod_drone:1},hatchQueue:[],activeExpedition:null,completedExpeditions:0,logs:[{time:F(),text:"深空幼鯨已進入近地軌道巡航，點擊母艦不同器官可進行生態觀測與照護。",tone:"info"}]}}function tt(){try{const r=localStorage.getItem(O);if(!r)return{save:C(),offlineReport:null};const t=JSON.parse(r),e=C(),s={...e,...t,organs:{...e.organs,...t.organs??{}},mutations:Array.isArray(t.mutations)?t.mutations:[],broods:{...t.broods??{}},totalHatched:{...t.totalHatched??{}},hatchQueue:Array.isArray(t.hatchQueue)?t.hatchQueue:[],logs:Array.isArray(t.logs)&&t.logs.length>0?t.logs:e.logs},a=Date.now(),n=Math.max(0,Math.floor((a-(s.lastSavedAt||a))/1e3));if(s.lastSavedAt=a,n<45)return{save:s,offlineReport:null};const l=b(s),c=l.hasMut("void_metabolism")?24*3600:8*3600,o=Math.min(n,c),i=Math.round(l.biomassPerSec*o*.7),h=Math.round(l.growthPerSec*o*.55),d=Math.round(o*(18+s.organs.sphincter_thrusters*9));s.biomass+=i,s.growthExp+=h,s.totalDistanceKm+=d;const m=s.tempK;s.tempK=Math.max(300,s.tempK-l.passiveCoolingPerSec*o*.15);const y=Math.max(0,Math.round(m-s.tempK));(s.dormant||l.hasMut("resin_regen"))&&(s.armorPct=Math.min(100,s.armorPct+o/60*(s.dormant?5:2.5)));let u=o*l.hatchSpeedMult,$=0;for(;s.hatchQueue.length>0&&u>0;){const g=s.hatchQueue[0];if(u>=g.remainingSec){u-=g.remainingSec,s.hatchQueue.shift();const v=l.hasMut("twin_brood")&&Math.random()<.35?2:1;s.broods[g.broodId]=(s.broods[g.broodId]??0)+v,s.totalHatched[g.broodId]=(s.totalHatched[g.broodId]??0)+v,$+=v}else g.remainingSec-=u,u=0}s.activeExpedition&&(s.activeExpedition.remainingSec=Math.max(0,s.activeExpedition.remainingSec-o));const M=Math.min(6,Math.floor(o/300));return M>0&&(s.iceStock=Math.min(12,s.iceStock+M),s.oreStock=Math.min(12,s.oreStock+M)),f(s,`離線深空巡航 ${Math.round(o/60)} 分鐘：滑行 ${d.toLocaleString()} km，自動回收 +${i} 生質。`,"info"),S(s),{save:s,offlineReport:{elapsedSec:o,distanceKm:d,biomassGained:i,growthGained:h,hatchedCount:$,cooledKelvin:y}}}catch{return{save:C(),offlineReport:null}}}function S(r){try{r.lastSavedAt=Date.now(),localStorage.setItem(O,JSON.stringify(r))}catch{}}function et(){const r=C();return S(r),r}function st(r){return Object.values(r.broods).reduce((t,e)=>t+e,0)}function at(r,t){let e=0;for(const[s,a]of Object.entries(r))a<=0||(e+=w(s).power*a);return Math.round(e*t)}class it{root;frame;assets;save;habitat=null;activeTab="care";selectedZoneId=q[0].id;draftSquad={};lastTickAt=performance.now();lastSaveAt=performance.now();uiRefreshAccum=0;modalHtml=null;elStageTitle;elStageKicker;elBiomass;elGenes;elStatusPill;elRateTag;elScaleTag;elLiveChips;elTempVal;elTempFill;elArmorVal;elArmorFill;elStomachVal;elStomachFill;elGrowthLabel;elGrowthFill;elEvolveMiniWrap;elLogText;elPanel;elNav;elModalRoot;constructor(t){this.root=t;const e=tt();this.save=e.save,p.enabled=this.save.soundEnabled,this.root.innerHTML='<div class="mobile-frame" id="mobile-frame"><div style="margin:auto;color:#b0a3bd;font-size:13px">深空生態觀測連線中...</div></div>',this.frame=this.root.querySelector("#mobile-frame"),this.boot(e.offlineReport)}async boot(t){this.assets=await X(),this.mountShell(),this.renderPanel(),this.renderNav(),this.updateLiveTelemetry(),t&&this.showOfflineModal(t),this.lastTickAt=performance.now(),window.setInterval(()=>this.simTick(),250),window.addEventListener("beforeunload",()=>S(this.save)),document.addEventListener("visibilitychange",()=>{document.visibilityState==="hidden"&&S(this.save)})}mountShell(){this.frame.innerHTML=`
      <header class="top-header">
        <div class="stage-title-wrap">
          <span class="stage-kicker" id="ui-stage-kicker">STAGE 1 · BIO-CARRIER</span>
          <span class="stage-name" id="ui-stage-name">深空幼鯨</span>
        </div>
        <div class="currency-row">
          <span class="res-pill" title="生質">🧬 <b id="ui-biomass">0</b></span>
          <span class="res-pill gene" title="稀有基因樣本">🧫 <b id="ui-genes">0</b></span>
          <button class="icon-mini-btn" id="btn-sound-toggle" title="音效">${this.save.soundEnabled?"🔊":"🔇"}</button>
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
          <div class="tap-hint-mini">點擊母艦部位／漂流資源互動</div>
        </div>
      </section>

      <section class="telemetry-strip">
        <div class="vitals-grid">
          <div class="vital-item">
            <div class="vital-head"><span>🌡️ 核心體溫</span><b id="ui-temp-val">410K</b></div>
            <div class="meter-track"><div class="meter-fill temp" id="ui-temp-fill" style="width:45%"></div></div>
          </div>
          <div class="vital-item">
            <div class="vital-head"><span>🛡️ 冰岩裝甲</span><b id="ui-armor-val">92%</b></div>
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
              <span>📏 體長演化進度</span>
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
    `,this.elStageTitle=this.frame.querySelector("#ui-stage-name"),this.elStageKicker=this.frame.querySelector("#ui-stage-kicker"),this.elBiomass=this.frame.querySelector("#ui-biomass"),this.elGenes=this.frame.querySelector("#ui-genes"),this.elStatusPill=this.frame.querySelector("#ui-status-pill"),this.elRateTag=this.frame.querySelector("#ui-rate-tag"),this.elScaleTag=this.frame.querySelector("#ui-scale-tag"),this.elLiveChips=this.frame.querySelector("#ui-live-chips"),this.elTempVal=this.frame.querySelector("#ui-temp-val"),this.elTempFill=this.frame.querySelector("#ui-temp-fill"),this.elArmorVal=this.frame.querySelector("#ui-armor-val"),this.elArmorFill=this.frame.querySelector("#ui-armor-fill"),this.elStomachVal=this.frame.querySelector("#ui-stomach-val"),this.elStomachFill=this.frame.querySelector("#ui-stomach-fill"),this.elGrowthLabel=this.frame.querySelector("#ui-growth-label"),this.elGrowthFill=this.frame.querySelector("#ui-growth-fill"),this.elEvolveMiniWrap=this.frame.querySelector("#ui-evolve-mini-wrap"),this.elLogText=this.frame.querySelector("#ui-log-text"),this.elPanel=this.frame.querySelector("#ui-panel"),this.elNav=this.frame.querySelector("#ui-nav"),this.elModalRoot=this.frame.querySelector("#ui-modal-root"),this.frame.querySelector("#btn-sound-toggle")?.addEventListener("click",()=>{this.save.soundEnabled=!this.save.soundEnabled,p.enabled=this.save.soundEnabled;const e=this.frame.querySelector("#btn-sound-toggle");e.textContent=this.save.soundEnabled?"🔊":"🔇",this.save.soundEnabled&&p.playClick(),S(this.save)}),this.frame.querySelector("#btn-open-logs")?.addEventListener("click",()=>{p.playClick(),this.showLogsModal()});const t=this.frame.querySelector("#habitat-canvas");this.habitat=new J(t,this.assets,()=>this.save,{onZoneTap:e=>this.handleZoneTap(e),onDriftHarvested:e=>this.handleDriftHarvest(e)}),this.habitat.start()}simTick(){const t=performance.now(),e=Math.min(2,Math.max(.05,(t-this.lastTickAt)/1e3));this.lastTickAt=t;const s=b(this.save);this.save.biomass+=s.biomassPerSec*e,this.save.growthExp+=s.growthPerSec*e,this.save.totalDistanceKm+=e*(this.save.dormant?4:18+this.save.organs.sphincter_thrusters*9);const n=((this.save.dormant?.8:4.2+(this.save.hatchQueue.length>0?3.5:0))-s.passiveCoolingPerSec*.45)*e;if(this.save.tempK=Math.max(260,Math.min(s.maxTempK,this.save.tempK+n)),this.save.dormant)this.save.armorPct=Math.min(100,this.save.armorPct+.65*e);else{this.save.stomachPct=Math.max(0,this.save.stomachPct-.14*e);const o=.045*(1-s.armorWearResist)*e;this.save.armorPct=Math.max(15,this.save.armorPct-o)}s.hasMut("resin_regen")&&(this.save.armorPct=Math.min(100,this.save.armorPct+(this.save.dormant?.15:.06)*e));let l=!1;if(this.save.hatchQueue.length>0){const o=this.save.hatchQueue[0];if(o.remainingSec-=e*s.hatchSpeedMult,o.remainingSec<=0){this.save.hatchQueue.shift();const i=w(o.broodId),h=s.hasMut("twin_brood")&&Math.random()<.35?2:1;this.save.broods[o.broodId]=(this.save.broods[o.broodId]??0)+h,this.save.totalHatched[o.broodId]=(this.save.totalHatched[o.broodId]??0)+h,p.playUpgrade(),f(this.save,`前腹蜂巢孵化完成：${i.name} ×${h}${h>1?"（雙胎分裂！）":""}`,"gene"),this.habitat?.emitZoneEffect("drop_bay",`🥚 ${i.name} +${h}`,i.color),l=!0}}let c=!1;if(this.save.activeExpedition&&this.save.activeExpedition.remainingSec>0&&(this.save.activeExpedition.remainingSec=Math.max(0,this.save.activeExpedition.remainingSec-e),this.save.activeExpedition.remainingSec===0)){c=!0,p.playVictory();const o=T(this.save.activeExpedition.targetId);f(this.save,`軌道遠征「${o.name}」蟲群返航！請前往遠征分頁回收戰利品。`,"gene")}this.updateLiveTelemetry(),this.uiRefreshAccum+=e,(l||c||this.uiRefreshAccum>=1&&(this.activeTab==="hatchery"||this.activeTab==="expedition"))&&(this.uiRefreshAccum=0,this.renderPanel(),this.renderNav()),t-this.lastSaveAt>6e3&&(this.lastSaveAt=t,S(this.save))}handleZoneTap(t){const e=b(this.save);if(t==="head")p.playClick(),this.habitat?.spawnDrift(),this.save.biomass+=6*this.save.stage,this.habitat?.emitZoneEffect("head","👁️ 複眼深空掃描 · 鎖定漂流目標","#d772ff"),f(this.save,"鯨首感測複眼發出神經掃描波，鎖定附近深空漂流物軌跡。","info");else if(t==="radiators"){p.playIceCool();const s=e.manualCoolAmount;this.save.tempK=Math.max(265,this.save.tempK-s),this.save.growthExp+=2,this.habitat?.emitZoneEffect("radiators",`🔥 十字散熱翼排熱 -${s} K`,"#ff5e3a"),f(this.save,`手動展開十字四翼紅外毛細血管網，輻射排熱 ${s} K。`,"warm")}else if(t==="drop_bay")if(p.playInfect(),this.save.hatchQueue.length>0){const s=this.save.hatchQueue[0],a=Math.max(2,s.totalSec*.14);s.remainingSec=Math.max(.2,s.remainingSec-a),this.save.tempK=Math.min(e.maxTempK,this.save.tempK+12),this.habitat?.emitZoneEffect("drop_bay",`🥚 蜂巢脈動 · 孵化加速 -${a.toFixed(0)}s`,"#ff9642")}else this.save.biomass+=8*this.save.stage,this.habitat?.emitZoneEffect("drop_bay",`🥚 蜂巢待命中 +${8*this.save.stage}🧬`,"#ff9642");else if(t==="thrusters"){p.playDash();const s=Math.round(14*(1+(this.save.organs.sphincter_thrusters-1)*.35)*this.save.stage);this.save.biomass+=s,this.save.growthExp+=4,this.save.tempK=Math.min(e.maxTempK,this.save.tempK+22),this.save.dormant=!1,this.habitat?.emitZoneEffect("thrusters",`⚡ 電漿推進 +${s}🧬 (+22K)`,"#a9c8ff"),f(this.save,`尾端四聯括約肌噴口短促點火，加速深空航程並捕獲 +${s} 生質。`,"info")}else{p.playTorpedo(!0);const s=Math.round(10*this.save.stage);this.save.biomass+=s,this.save.tempK=Math.min(e.maxTempK,this.save.tempK+10),this.habitat?.emitZoneEffect("torpedo_bay",`🚀 背腹魚雷槽巡檢 +${s}🧬`,"#d772ff")}this.updateLiveTelemetry(),(this.activeTab==="care"||this.activeTab==="hatchery")&&this.renderPanel()}handleDriftHarvest(t){const e=b(this.save);if(t==="ice"){p.playIceCool(),this.save.iceStock=Math.min(15,this.save.iceStock+1),this.save.tempK=Math.max(265,this.save.tempK-32);const s=Math.round((12+(e.hasMut("cryo_digestion")?28:0))*e.driftHarvestMult);this.save.biomass+=s,e.hasMut("cryo_digestion")&&(this.save.growthExp+=18),f(this.save,`攔截彗星水冰塊：庫存 +1、即時降溫 32 K，回收 +${s} 生質。`,"info")}else if(t==="ore"){p.playExplosion(!1),this.save.oreStock=Math.min(15,this.save.oreStock+1),this.save.armorPct=Math.min(100,this.save.armorPct+6);const s=Math.round(18*this.save.stage*e.driftHarvestMult);this.save.biomass+=s,f(this.save,`粉碎富礦小行星碎石：甲殼修補 +6%、碎石庫存 +1、+${s} 生質。`,"info")}else{p.playInfect();const s=Math.round(36*this.save.stage*e.driftHarvestMult);this.save.biomass+=s,this.save.stomachPct=Math.min(100,this.save.stomachPct+10),this.save.growthExp+=10*this.save.stage;let a=!1;Math.random()<.32&&(this.save.genes+=1,a=!0),f(this.save,`寄生魚雷拆解人類漂流殘骸：掠奪 +${s} 生質${a?"，並擷取 1 份稀有基因樣本！":"。"}`,a?"gene":"warm")}this.updateLiveTelemetry(),this.activeTab==="care"&&this.renderPanel()}canEvolveStage(){const t=k(this.save.stage);return t?this.save.growthExp>=t.requiredGrowth&&this.save.biomass>=t.evolveBiomassCost&&this.save.genes>=t.evolveGeneCost:!1}performEvolveStage(){const t=k(this.save.stage);!t||!this.canEvolveStage()||(this.save.biomass-=t.evolveBiomassCost,this.save.genes-=t.evolveGeneCost,this.save.stage=t.stage,this.save.armorPct=100,this.save.stomachPct=100,this.save.tempK=460,p.playVictory(),this.habitat?.triggerEvolveEffect(t.name),f(this.save,`【重大蛻變】母艦演化為「${t.name}」！體長擴張至 ${t.lengthMeters>=1e3?`${(t.lengthMeters/1e3).toFixed(1)} km`:`${t.lengthMeters} m`}，質量達 ${t.massText}！`,"gene"),S(this.save),this.updateLiveTelemetry(),this.renderPanel(),this.renderNav())}updateLiveTelemetry(){const t=A(this.save.stage),e=k(this.save.stage),s=b(this.save),a=t.lengthMeters>=1e3?`${(t.lengthMeters/1e3).toFixed(1)} km`:`${t.lengthMeters} m`;this.elStageKicker.textContent=`STAGE ${t.stage} · ${t.en}`,this.elStageTitle.textContent=`${t.name} (${a})`,this.elBiomass.textContent=Math.floor(this.save.biomass).toLocaleString(),this.elGenes.textContent=String(this.save.genes),this.elScaleTag.textContent=`LEN ${a} · ${t.massText}`,this.elRateTag.textContent=`+${s.biomassPerSec.toFixed(1)} 🧬/s · ${Math.round(this.save.totalDistanceKm).toLocaleString()} km`,this.elStatusPill.className="status-pill",this.save.dormant?(this.elStatusPill.classList.add("dormant"),this.elStatusPill.textContent="🧊 玻璃化休眠偽裝（雙倍降溫/修甲）"):s.isOverheated?(this.elStatusPill.classList.add("hot"),this.elStatusPill.textContent="🔥 散熱翼過熱！請點四翼或餵水冰"):s.inOptimalTemp?(this.elStatusPill.classList.add("optimal"),this.elStatusPill.textContent="● 最佳代謝體溫（效率 +35%）"):this.elStatusPill.textContent="● 深空低溫巡航中";const n=[];if(this.save.hatchQueue.length>0){const o=this.save.hatchQueue[0],i=w(o.broodId);n.push(`<span class="live-chip" data-jump="hatchery">🥚 ${i.name.slice(0,5)} ${Math.ceil(o.remainingSec)}s</span>`)}if(this.save.activeExpedition){const o=Math.ceil(this.save.activeExpedition.remainingSec),i=T(this.save.activeExpedition.targetId);n.push(o<=0?`<span class="live-chip ready" data-jump="expedition">☄️ ${i.name.slice(0,5)} 已返航！點收</span>`:`<span class="live-chip" data-jump="expedition">🪐 遠征中 ${o}s</span>`)}this.elLiveChips.innerHTML=n.join(""),this.elLiveChips.querySelectorAll("[data-jump]").forEach(o=>{o.addEventListener("click",i=>{i.stopPropagation(),p.playClick(),this.activeTab=o.dataset.jump,this.renderPanel(),this.renderNav()})});const l=Math.max(0,Math.min(100,(this.save.tempK-240)/(s.maxTempK-240)*100));if(this.elTempVal.textContent=`${Math.round(this.save.tempK)}K`,this.elTempFill.style.width=`${l}%`,this.elArmorVal.textContent=`${Math.round(this.save.armorPct)}%`,this.elArmorFill.style.width=`${this.save.armorPct}%`,this.elStomachVal.textContent=`${Math.round(this.save.stomachPct)}%`,this.elStomachFill.style.width=`${this.save.stomachPct}%`,e){const o=Math.min(100,this.save.growthExp/e.requiredGrowth*100);this.elGrowthLabel.textContent=`${Math.floor(this.save.growthExp)} / ${e.requiredGrowth} → ${e.name}`,this.elGrowthFill.style.width=`${o}%`,this.canEvolveStage()?this.elEvolveMiniWrap.querySelector("button")||(this.elEvolveMiniWrap.innerHTML='<button class="evolve-mini-btn" id="btn-mini-evolve">✨ 蛻變</button>',this.elEvolveMiniWrap.querySelector("#btn-mini-evolve")?.addEventListener("click",()=>this.performEvolveStage())):this.elEvolveMiniWrap.innerHTML=""}else this.elGrowthLabel.textContent="已達最終星域古神型態",this.elGrowthFill.style.width="100%",this.elEvolveMiniWrap.innerHTML="";const c=this.save.logs[0];c&&(this.elLogText.className=`bio-log-text ${c.tone}`,this.elLogText.textContent=`[${c.time}] ${c.text}`)}renderNav(){const t=D.some(a=>{const n=this.save.organs[a.id]??1;return n<a.maxLevel&&this.save.biomass>=a.upgradeCost(n)}),e=!!(this.save.activeExpedition&&this.save.activeExpedition.remainingSec<=0),s=[{id:"care",icon:"🐋",label:"照護",dot:this.canEvolveStage()},{id:"organs",icon:"🧬",label:"器官",dot:t},{id:"hatchery",icon:"🥚",label:"孵化",dot:this.save.hatchQueue.length===0&&this.save.biomass>=36},{id:"expedition",icon:"🪐",label:"遠征",dot:e}];this.elNav.innerHTML=s.map(a=>`
      <button class="nav-btn ${this.activeTab===a.id?"active":""}" data-tab="${a.id}">
        <span class="nav-ico">${a.icon}</span>
        <span>${a.label}</span>
        ${a.dot?'<span class="nav-dot"></span>':""}
      </button>
    `).join(""),this.elNav.querySelectorAll(".nav-btn").forEach(a=>{a.addEventListener("click",()=>{p.unlock(),p.playClick(),this.activeTab=a.dataset.tab,this.renderPanel(),this.renderNav()})})}renderPanel(){this.activeTab==="care"?this.renderCareTab():this.activeTab==="organs"?this.renderOrgansTab():this.activeTab==="hatchery"?this.renderHatcheryTab():this.renderExpeditionTab()}renderCareTab(){const t=A(this.save.stage),e=k(this.save.stage),s=b(this.save),a=Math.round(35*this.save.stage);this.elPanel.innerHTML=`
      <div class="section-head">
        <span>母艦生態照護指令</span>
        <span>庫存：❄️ ${this.save.iceStock} · 🪨 ${this.save.oreStock}</span>
      </div>

      <div class="care-grid">
        <button class="care-btn" id="act-feed-ice">
          <div class="care-btn-top">
            <span>❄️ 投餵彗星水冰</span>
            <span class="care-cost">${this.save.iceStock>0?`庫存 ${this.save.iceStock}`:"18🧬"}</span>
          </div>
          <div class="care-desc">降溫 -95 K、補充推進反應質量${s.hasMut("cryo_digestion")?"並轉化成長":""}</div>
        </button>

        <button class="care-btn" id="act-feed-ore">
          <div class="care-btn-top">
            <span>🪨 黏合小行星碎石</span>
            <span class="care-cost">${this.save.oreStock>0?`庫存 ${this.save.oreStock}`:"22🧬"}</span>
          </div>
          <div class="care-desc">修復冰岩複合裝甲 +26%、消化胃 +15%</div>
        </button>

        <button class="care-btn" id="act-feed-bio">
          <div class="care-btn-top">
            <span>🍖 濃縮生質灌注</span>
            <span class="care-cost">${a}🧬</span>
          </div>
          <div class="care-desc">消化胃 +45%、直接推進體長成長 +${28*this.save.stage}</div>
        </button>

        <button class="care-btn ${this.save.dormant?"active-dormant":""}" id="act-dormant">
          <div class="care-btn-top">
            <span>🧊 休眠暗礁偽裝</span>
            <span class="care-cost">${this.save.dormant?"開啟中":"切換"}</span>
          </div>
          <div class="care-desc">玻璃化低溫偽裝小行星：雙倍降溫並自動回修甲殼</div>
        </button>
      </div>

      <div class="card-box evolve-card">
        <div class="item-top">
          <div class="item-title">🐋 演化階段：${t.name}</div>
          <span class="stock-pill">翼展 ${t.wingspanMeters>=1e3?`${(t.wingspanMeters/1e3).toFixed(1)}km`:`${t.wingspanMeters}m`}</span>
        </div>
        <div class="item-sub">${t.description}</div>
        ${e?`
          <div class="item-sub" style="color:#ffe299">
            下一階段【${e.name} (${e.lengthMeters>=1e3?`${(e.lengthMeters/1e3).toFixed(1)} km`:`${e.lengthMeters} m`})】需求：
            成長 ${Math.floor(this.save.growthExp)}/${e.requiredGrowth} · 生質 ${e.evolveBiomassCost}🧬 · 基因 ${e.evolveGeneCost}🧫
          </div>
          <button class="evolve-btn" id="btn-stage-evolve" ${this.canEvolveStage()?"":"disabled"}>
            ${this.canEvolveStage()?`✨ 啟動體型蛻變 → ${e.name}`:"持續餵養與遠征以達蛻變條件"}
          </button>`:'<div class="owned-tag" style="width:fit-content">👑 已達成最終深空星域古神型態</div>'}
      </div>

      <div class="card-box">
        <div class="item-title" style="font-size:12px">🖐️ 觀測艙觸摸互動部位指南</div>
        <div class="zone-guide">
          · 點擊<b>鯨首複眼（左下）</b>：神經掃描吸引彗星與殘骸<br/>
          · 點擊<b>十字四翼（上下翼）</b>：手動紅外輻射散熱降溫<br/>
          · 點擊<b>前腹蜂巢（腹下）</b>：胎動刺激加速當前孵化<br/>
          · 點擊<b>尾端噴口（右上）</b>：電漿短促推進收割生質（升溫）
        </div>
      </div>
    `,this.elPanel.querySelector("#act-feed-ice")?.addEventListener("click",()=>{if(p.unlock(),this.save.iceStock>0)this.save.iceStock-=1;else if(this.save.biomass>=18)this.save.biomass-=18;else return;p.playIceCool(),this.save.tempK=Math.max(265,this.save.tempK-95),s.hasMut("cryo_digestion")&&(this.save.biomass+=28,this.save.growthExp+=18),this.habitat?.triggerFeedEffect("ice"),f(this.save,"投餵彗星水冰塊，十字散熱翼核心溫度驟降 95 K。","info"),this.afterUserAction()}),this.elPanel.querySelector("#act-feed-ore")?.addEventListener("click",()=>{if(p.unlock(),this.save.oreStock>0)this.save.oreStock-=1;else if(this.save.biomass>=22)this.save.biomass-=22;else return;p.playUpgrade(),this.save.armorPct=Math.min(100,this.save.armorPct+26),this.save.stomachPct=Math.min(100,this.save.stomachPct+15),this.save.growthExp+=12,this.habitat?.triggerFeedEffect("ore"),f(this.save,"母艦分泌生物樹脂黏合小行星碎石，冰岩複合裝甲修復 +26%。","info"),this.afterUserAction()}),this.elPanel.querySelector("#act-feed-bio")?.addEventListener("click",()=>{p.unlock(),!(this.save.biomass<a)&&(this.save.biomass-=a,p.playInfect(),this.save.stomachPct=Math.min(100,this.save.stomachPct+45),this.save.growthExp+=28*this.save.stage,this.save.tempK=Math.min(s.maxTempK,this.save.tempK+28),this.habitat?.triggerFeedEffect("biomass"),f(this.save,`零重力消化胃吸收濃縮生質，體長成長 +${28*this.save.stage}。`,"warm"),this.afterUserAction())}),this.elPanel.querySelector("#act-dormant")?.addEventListener("click",()=>{p.unlock(),p.playClick(),this.save.dormant=!this.save.dormant,f(this.save,this.save.dormant?"已收縮四翼進入玻璃化休眠，偽裝成暗礁小行星進行深度散熱與修甲。":"母艦解除玻璃化休眠，四聯電漿噴口重新點火巡航！","info"),this.afterUserAction()}),this.elPanel.querySelector("#btn-stage-evolve")?.addEventListener("click",()=>{p.unlock(),this.performEvolveStage()})}renderOrgansTab(){this.elPanel.innerHTML=`
      <div class="section-head">
        <span>五大活體器官進化</span>
        <span>生質 ${Math.floor(this.save.biomass).toLocaleString()}🧬</span>
      </div>

      ${D.map(t=>{const e=this.save.organs[t.id]??1,s=e>=t.maxLevel,a=t.upgradeCost(e),n=!s&&this.save.biomass>=a;return`
          <div class="item-card" style="--c:${t.color}">
            <div class="item-top">
              <div>
                <div class="item-title">${t.icon} ${t.name} <span style="font-size:11px;color:#a699b5">Lv.${e}/${t.maxLevel}</span></div>
                <div class="pips-row">
                  ${Array.from({length:t.maxLevel},(l,c)=>`<span class="pip ${c<e?"on":""}"></span>`).join("")}
                </div>
              </div>
              <button class="act-btn" data-organ="${t.id}" ${n?"":"disabled"}>
                ${s?"已滿級":`進化 ${a}🧬`}
              </button>
            </div>
            <div class="item-sub" style="color:#d6e5ff">${t.effectText(e)}</div>
            <div class="item-sub">${t.lore}</div>
          </div>
        `}).join("")}

      <div class="section-head" style="margin-top:6px">
        <span>深空基因突變庫</span>
        <span>可用樣本 ${this.save.genes}🧫</span>
      </div>

      ${B.map(t=>{const e=this.save.mutations.includes(t.id),s=this.save.stage>=t.reqStage,a=!e&&s&&this.save.genes>=t.geneCost;return`
          <div class="item-card">
            <div class="item-top">
              <div class="item-title">${t.icon} ${t.name}</div>
              ${e?'<span class="owned-tag">已突變</span>':`<button class="act-btn purple" data-mut="${t.id}" ${a?"":"disabled"}>
                      ${s?`解析 ${t.geneCost}🧫`:`需 Stage ${t.reqStage}`}
                    </button>`}
            </div>
            <div class="item-sub">${t.desc}</div>
          </div>
        `}).join("")}
    `,this.elPanel.querySelectorAll("[data-organ]").forEach(t=>{t.addEventListener("click",()=>{p.unlock();const e=t.dataset.organ,s=D.find(l=>l.id===e);if(!s)return;const a=this.save.organs[e]??1,n=s.upgradeCost(a);a>=s.maxLevel||this.save.biomass<n||(this.save.biomass-=n,this.save.organs[e]=a+1,this.save.growthExp+=16*a,p.playUpgrade(),this.habitat?.emitZoneEffect("radiators",`🧬 ${s.name} Lv.${a+1}`,s.color),f(this.save,`活體器官進化：${s.name} 提升至 Lv.${a+1}！`,"gene"),this.afterUserAction())})}),this.elPanel.querySelectorAll("[data-mut]").forEach(t=>{t.addEventListener("click",()=>{p.unlock();const e=t.dataset.mut,s=B.find(a=>a.id===e);!s||this.save.mutations.includes(e)||this.save.stage<s.reqStage||this.save.genes<s.geneCost||(this.save.genes-=s.geneCost,this.save.mutations.push(e),this.save.growthExp+=35,p.playVictory(),this.habitat?.emitZoneEffect("head",`🧬 基因突變：${s.name}`,"#d772ff"),f(this.save,`基因庫成功表達永久突變特質【${s.name}】！`,"gene"),this.afterUserAction())})})}renderHatcheryTab(){const t=this.save.organs.ventral_drop_bay??1,e=b(this.save),s=st(this.save);this.elPanel.innerHTML=`
      <div class="section-head">
        <span>前腹蜂巢孵化佇列 (${this.save.hatchQueue.length}/5)</span>
        <span>孵化速率 ×${e.hatchSpeedMult.toFixed(2)}</span>
      </div>

      <div class="queue-box">
        ${this.save.hatchQueue.length===0?'<div class="item-card"><div class="item-sub">蜂巢孵化腔目前閒置，請從下方排入魚雷或軌道空投孢子囊。（點擊上方母艦腹下可加速孵化！）</div></div>':this.save.hatchQueue.map((a,n)=>{const l=w(a.broodId),c=Math.max(0,Math.min(100,(a.totalSec-a.remainingSec)/a.totalSec*100));return`
                  <div class="queue-job">
                    <div class="vital-head">
                      <span>${n===0?"🥚 孵化中":`排隊 #${n}`}：${l.icon} ${l.name}</span>
                      <b>${Math.ceil(a.remainingSec)}s</b>
                    </div>
                    <div class="meter-track"><div class="growth-fill" style="width:${c}%"></div></div>
                  </div>`}).join("")}
      </div>

      <div class="section-head" style="margin-top:4px">
        <span>母艦活體武裝與蟲群培育</span>
        <span>總庫存 ${s} 單位</span>
      </div>

      <div class="brood-grid">
        ${L.map(a=>{const n=t>=a.reqDropBayLv,l=this.save.broods[a.id]??0,c=n&&this.save.hatchQueue.length<5&&this.save.biomass>=a.biomassCost;return`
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
                <button class="act-btn ${a.category==="torpedo"?"purple":""}" data-hatch="${a.id}" ${c?"":"disabled"}>
                  ${n?`孵化 ${a.biomassCost}🧬`:`空投艙 Lv.${a.reqDropBayLv}`}
                </button>
              </div>
              <div class="item-sub">${a.desc}</div>
            </div>
          `}).join("")}
      </div>
    `,this.elPanel.querySelectorAll("[data-hatch]").forEach(a=>{a.addEventListener("click",()=>{p.unlock();const n=a.dataset.hatch,l=w(n);this.save.hatchQueue.length>=5||this.save.biomass<l.biomassCost||(this.save.biomass-=l.biomassCost,this.save.hatchQueue.push({id:`${Date.now()}-${Math.random()}`,broodId:n,totalSec:l.hatchSec,remainingSec:l.hatchSec}),p.playClick(),this.afterUserAction())})})}renderExpeditionTab(){const t=b(this.save),e=this.save.activeExpedition;if(e){const i=T(e.targetId),h=Math.min(100,(e.durationSec-e.remainingSec)/e.durationSec*100),d=e.remainingSec<=0,m=Object.entries(e.sentBroods).filter(([,y])=>y>0).map(([y,u])=>`${w(y).icon}${w(y).name} ×${u}`).join("、");this.elPanel.innerHTML=`
        <div class="section-head">
          <span>軌道掠食遠征進行中</span>
          <span>已完成 ${this.save.completedExpeditions} 次</span>
        </div>

        <div class="card-box evolve-card">
          <div class="item-top">
            <div class="item-title">🪐 ${i.name} (${i.code})</div>
            <span class="stock-pill">預估勝率 ${e.successRate}%</span>
          </div>
          <div class="item-sub">派遣蟲群：${m}</div>
          <div class="vital-head" style="margin-top:4px">
            <span>${d?"☄️ 滿載生質已返抵近地軌道！":"軌道空投與掠食作業進行中..."}</span>
            <b>${d?"100%":`${Math.ceil(e.remainingSec)}s`}</b>
          </div>
          <div class="meter-track"><div class="growth-fill" style="width:${h}%"></div></div>
          <button class="evolve-btn" id="btn-claim-expedition" ${d?"":"disabled"}>
            ${d?"☄️ 回收戰利品並檢視掠食戰報":`距離蟲群返航剩餘 ${Math.ceil(e.remainingSec)} 秒`}
          </button>
        </div>
      `,this.elPanel.querySelector("#btn-claim-expedition")?.addEventListener("click",()=>{p.unlock(),this.claimExpedition()});return}const s=T(this.selectedZoneId),a=Math.round(s.durationSec*t.expeditionTimeMult);let n=0;for(const i of Object.keys(this.draftSquad)){const h=this.save.broods[i]??0;this.draftSquad[i]=Math.min(h,Math.max(0,this.draftSquad[i]??0)),n+=this.draftSquad[i]}const l=at(this.draftSquad,t.organPowerMult),c=n===0?0:Math.min(99,Math.max(20,Math.round(l/s.recommendedPower*82))),o=L.filter(i=>(this.save.broods[i.id]??0)>0);this.elPanel.innerHTML=`
      <div class="section-head">
        <span>選擇軌道掠食星域</span>
        <span>載運上限 ${n}/${t.maxExpeditionSlots}</span>
      </div>

      <div class="zone-tabs">
        ${q.map(i=>{const h=this.save.stage>=i.reqStage;return`<button class="zone-pill ${i.id===s.id?"active":""} ${h?"":"locked"}" data-zone="${i.id}">
            ${h?i.name:`🔒 Stage ${i.reqStage}`}
          </button>`}).join("")}
      </div>

      <div class="card-box">
        <div class="item-top">
          <div class="item-title">🪐 ${s.name}</div>
          <span class="stock-pill">⏱️ ${a}s</span>
        </div>
        <div class="item-sub">${s.desc}</div>
        <div class="brood-meta-pills">
          <span>推薦戰力 ${s.recommendedPower}</span>
          <span>🧬 ${s.biomassMin}~${s.biomassMax}</span>
          <span>📏 +${s.growthReward}</span>
          <span>🧫 機率 ${Math.round(s.geneChance*100)}%</span>
        </div>
      </div>

      <div class="section-head">
        <span>編組出擊魚雷與空投囊</span>
        <button class="act-btn purple" id="btn-auto-squad" ${o.length===0?"disabled":""}>⚡ 自動最強編組</button>
      </div>

      <div class="squad-picker">
        ${o.length===0?'<div class="item-card"><div class="item-sub">目前尚無已孵化的魚雷或空投囊，請先前往「🥚 孵化」培育蟲群！</div></div>':o.map(i=>{const h=this.save.broods[i.id]??0,d=this.draftSquad[i.id]??0;return`
                  <div class="squad-row">
                    <span>${i.icon} <b>${i.name}</b> <small style="color:#a699b5">(庫存 ${h} · 戰力 ${i.power})</small></span>
                    <div class="stepper">
                      <button class="step-btn" data-dec="${i.id}" ${d<=0?"disabled":""}>−</button>
                      <b style="min-width:16px;text-align:center">${d}</b>
                      <button class="step-btn" data-inc="${i.id}" ${d>=h||n>=t.maxExpeditionSlots?"disabled":""}>+</button>
                    </div>
                  </div>`}).join("")}
      </div>

      <div class="exp-summary-bar">
        <span>編隊總戰力：<b style="color:#a9c8ff">${l}</b> / 推薦 ${s.recommendedPower}</span>
        <span>預估掠食成功率：<b>${c}%</b></span>
      </div>

      <button class="evolve-btn" id="btn-launch-expedition" ${n===0?"disabled":""}>
        ☄️ 啟動軌道掠食遠征（消耗熱量 +${s.heatGain}K）
      </button>
    `,this.elPanel.querySelectorAll("[data-zone]").forEach(i=>{i.addEventListener("click",()=>{const h=T(i.dataset.zone);this.save.stage<h.reqStage||(p.playClick(),this.selectedZoneId=h.id,this.renderPanel())})}),this.elPanel.querySelector("#btn-auto-squad")?.addEventListener("click",()=>{p.playClick(),this.draftSquad={};let i=t.maxExpeditionSlots;const h=[...o].sort((d,m)=>m.power-d.power);for(const d of h){if(i<=0)break;const m=Math.min(i,this.save.broods[d.id]??0);m>0&&(this.draftSquad[d.id]=m,i-=m)}this.renderPanel()}),this.elPanel.querySelectorAll("[data-inc]").forEach(i=>{i.addEventListener("click",()=>{const h=i.dataset.inc;this.draftSquad[h]=(this.draftSquad[h]??0)+1,p.playClick(),this.renderPanel()})}),this.elPanel.querySelectorAll("[data-dec]").forEach(i=>{i.addEventListener("click",()=>{const h=i.dataset.dec;this.draftSquad[h]=Math.max(0,(this.draftSquad[h]??0)-1),p.playClick(),this.renderPanel()})}),this.elPanel.querySelector("#btn-launch-expedition")?.addEventListener("click",()=>{if(p.unlock(),n===0)return;const i={};for(const[h,d]of Object.entries(this.draftSquad))d<=0||(this.save.broods[h]=Math.max(0,(this.save.broods[h]??0)-d),i[h]=d);this.draftSquad={},this.save.dormant=!1,this.save.tempK=Math.min(t.maxTempK,this.save.tempK+s.heatGain),this.save.activeExpedition={targetId:s.id,startedAt:Date.now(),durationSec:a,remainingSec:a,sentBroods:i,fleetPower:l,successRate:c},p.playPodImpact(),this.habitat?.triggerExpeditionLaunch(n),f(this.save,`已向「${s.name}」派出 ${n} 單位蟲群執行軌道掠食！`,"warm"),this.afterUserAction()})}claimExpedition(){const t=this.save.activeExpedition;if(!t||t.remainingSec>0)return;const e=T(t.targetId),s=b(this.save),a=Math.random()*100<=t.successRate,n=(a?1:.45)*(s.hasMut("parasite_beacon")?1.3:1),l=e.biomassMin+Math.random()*(e.biomassMax-e.biomassMin),c=Math.round(l*n),o=Math.round(e.growthReward*(a?1:.4)),i=Math.min(1,e.geneChance+(s.hasMut("parasite_beacon")?.25:0));let h=0;a&&Math.random()<i&&(h=1+Math.floor(Math.random()*e.geneMax));const d=Math.round(e.armorWear*(1-s.armorWearResist)*(a?.7:1.2));this.save.biomass+=c,this.save.growthExp+=o,this.save.genes+=h,this.save.armorPct=Math.max(15,this.save.armorPct-d),this.save.stomachPct=Math.min(100,this.save.stomachPct+(a?28:10)),this.save.completedExpeditions+=1,this.save.activeExpedition=null,a?p.playVictory():p.playDefeat();const m=e.logSnippets[Math.floor(Math.random()*e.logSnippets.length)];f(this.save,`遠征「${e.name}」${a?"大捷":"受阻撤回"}：+${c}🧬、+${o}成長${h>0?`、+${h}🧫基因`:""}。`,a?"gene":"alert"),S(this.save),this.showModal(`
      <h3>${a?"☄️ 軌道掠食大捷":"⚠️ 遠征遭遇強襲撤回"}</h3>
      <div class="item-sub" style="color:#d6e5ff">${m}</div>
      <div class="modal-row"><span>目標星域</span><b>${e.name}</b></div>
      <div class="modal-row"><span>掠奪生質</span><b style="color:#e4b5ff">+${c.toLocaleString()} 🧬</b></div>
      <div class="modal-row"><span>體長成長經驗</span><b style="color:#f5c25b">+${o}</b></div>
      <div class="modal-row"><span>稀有基因樣本</span><b style="color:#a9c8ff">+${h} 🧫</b></div>
      <div class="modal-row"><span>冰岩裝甲磨損</span><b style="color:#ff8a70">-${d}%</b></div>
      <button class="evolve-btn" id="btn-close-modal">收下戰利品</button>
    `),this.afterUserAction()}showOfflineModal(t){const e=Math.max(1,Math.round(t.elapsedSec/60));this.showModal(`
      <h3>🌌 深空離線巡航報告</h3>
      <div class="item-sub">在你離開觀測艙的 ${e} 分鐘內，巨鯨母艦自主維持軌道滑行並持續吞噬星際微粒：</div>
      <div class="modal-row"><span>深空航行距離</span><b>${t.distanceKm.toLocaleString()} km</b></div>
      <div class="modal-row"><span>自動回收生質</span><b style="color:#e4b5ff">+${t.biomassGained.toLocaleString()} 🧬</b></div>
      <div class="modal-row"><span>體長自然成長</span><b style="color:#f5c25b">+${t.growthGained}</b></div>
      <div class="modal-row"><span>離線完成孵化</span><b>${t.hatchedCount} 單位</b></div>
      <div class="modal-row"><span>紅外輻射自然降溫</span><b style="color:#a9c8ff">-${t.cooledKelvin} K</b></div>
      <button class="evolve-btn" id="btn-close-modal">確認並繼續觀測</button>
    `)}showLogsModal(){this.showModal(`
      <h3>📡 深空生物觀測日誌</h3>
      <div class="log-list">
        ${this.save.logs.map(t=>`<div class="log-item"><b>[${t.time}]</b>${t.text}</div>`).join("")}
      </div>
      <div style="display:flex;gap:8px;margin-top:4px">
        <button class="act-btn" id="btn-reset-save" style="background:rgba(160,40,40,0.65)">重置存檔</button>
        <button class="evolve-btn" id="btn-close-modal" style="flex:1">關閉</button>
      </div>
    `),this.elModalRoot.querySelector("#btn-reset-save")?.addEventListener("click",()=>{window.confirm("確定要重新培育一隻全新的深空幼鯨嗎？目前養成進度將清空。")&&(this.save=et(),this.draftSquad={},this.closeModal(),this.afterUserAction())})}showModal(t){this.modalHtml=t,this.elModalRoot.innerHTML=`<div class="modal-backdrop"><div class="modal-card">${this.modalHtml}</div></div>`,this.elModalRoot.querySelector("#btn-close-modal")?.addEventListener("click",()=>{p.playClick(),this.closeModal()})}closeModal(){this.modalHtml=null,this.elModalRoot.innerHTML=""}afterUserAction(){S(this.save),this.updateLiveTelemetry(),this.renderPanel(),this.renderNav()}}const G=document.getElementById("app");G&&new it(G);"serviceWorker"in navigator&&window.addEventListener("load",()=>{navigator.serviceWorker.register("./sw.js",{scope:"./"}).catch(()=>{})});
