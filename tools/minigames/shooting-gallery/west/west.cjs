// Old West town, round 2: a mining town under a cliff. The left side is high and close (the mine up the cliff face), the right
// side opens out to the desert (the water tower far back), and a trestle runs from the mine tunnel diagonally away to the bank's mesa.
// Tee-relative metres: ball at (0,0,0), x right, y up, d = metres downrange. Camera back 4.5, up 1.6.
// A target is placed by where it sits in the view (u, v = tan of the angle from the camera) and how far away it is.
const CAM={back:4.5,up:1.6};
const TRESTLE={a:[-16.4,19.3,70],b:[44.1,17.2,118]};          // deck line [x, y, d]
const cart=t=>{const [x0,y0,d0]=TRESTLE.a,[x1,y1,d1]=TRESTLE.b,x=x0+(x1-x0)*t,y=y0+(y1-y0)*t+3.1,d=d0+(d1-d0)*t,Z=d+CAM.back;return[+(x/Z).toFixed(4),+((y-CAM.up)/Z).toFixed(4),+d.toFixed(1)];};
const T = [ // n, name, size, u, v, d, where, gag, surprise
 // the mine up the cliff, high and close on the left: five ledges
 [1,'Ore bin','L',-.520,-.070,50,'Cliff: the foot','The chute door drops; ore pours out',''],
 [2,'Ore bucket','M',-.370,-.070,50,'Cliff: the foot','Tips over; a marmot looks out',''],
 [3,'Pack mule','M',-.275,-.070,50,'Cliff: the foot','Kicks, brays, settles',''],
 [4,'Pickaxe','M',-.570,.020,56,'Cliff: first ledge','Swings and strikes a spark',''],
 [5,'Dynamite crate','S',-.470,.020,56,'Cliff: first ledge','The lid lifts; a fuse fizzes and goes out',''],
 [6,'Miner’s lamp','M',-.370,.020,56,'Cliff: first ledge','Lights and swings',''],
 [7,'Lower adit','M',-.275,.020,56,'Cliff: first ledge','A lamp swings in the dark; bats pour out',''],
 [8,'Assay shack door','M',-.570,.110,62,'Cliff: second ledge','Bangs open; a prospector’s hat sails out',''],
 [9,'Shack window','M',-.470,.110,62,'Cliff: second ledge','The shutter drops; a packrat peeks out',''],
 [10,'Ore chute','L',-.340,.110,62,'Cliff: second ledge','Rattles; nuggets tumble down to the bin',''],
 [11,'Wanted poster','S',-.248,.110,62,'Cliff: second ledge','Rolls up with a snap',''],
 [12,'Hoist bucket','M',-.570,.200,68,'Cliff: third ledge','Runs up the cable and down again',''],
 [13,'Signal bell','S',-.470,.200,68,'Cliff: third ledge','Clangs three times',''],
 [14,'Canary cage','S',-.385,.200,68,'Cliff: third ledge','The canary sings',''],
 [15,'Tunnel lantern','S',-.300,.200,68,'Cliff: the tunnel mouth','Flares; the next cart rolls out',''],
 [16,'Town flag','S',-.605,.290,74,'Cliff: the top','Runs up the pole and snaps in the wind',''],
 [17,'Headframe wheel','L',-.500,.289,74,'Cliff: the top','Spins up; the cable runs',''],
 [18,'Vulture','S',-.390,.290,74,'Cliff: the top','Flaps up, circles once, lands again',''],
 [19,'Stovepipe','S',-.310,.285,74,'Cliff: the top','Puffs smoke rings',''],
 // the ore train on the trestle, from the tunnel away to the right
 [20,'Ore cart 1','M',...cart(0.14),'The trestle (moving)','Tips its load; nuggets rain down',''],
 [21,'Ore cart 2','M',...cart(0.36),'The trestle (moving)','Tips its load; nuggets rain down',''],
 [22,'Ore cart 3','M',...cart(0.57),'The trestle (moving)','Tips its load; nuggets rain down',''],
 [23,'Ore cart 4','M',...cart(0.77),'The trestle (moving)','Tips its load; nuggets rain down',''],
 // foreground: the corral and the open range to the right
 [24,'Cactus','S',-.185,-.130,33,'Foreground','Sprouts a flower; a wren pops out',''],
 [25,'Rattlesnake','S',-.090,-.105,44,'The corral','Coils up and rattles',''],
 [26,'Stagecoach','L',.030,-.100,50,'The corral','Rocks on its springs','The team bolts: the coach rattles up the street'],
 [27,'Dynamite plunger','L',.200,-.125,38,'Foreground','Clicks down','Blows the mine: three gold targets show in the cliff for 30 seconds'],
 [28,'Tumbleweed','S',.330,-.100,46,'The open range','Bounces away and back',''],
 [29,'Longhorn steer','M',.460,-.090,55,'The open range','Tosses its horns and bellows',''],
 // the street and the saloon, under the trestle
 [30,'Town well','L',-.080,-.035,82,'The street','The windlass spins; a frog rides up in the bucket',''],
 [31,'Hay wagon','L',.030,-.035,72,'The street','Tips; a rooster bursts out of the hay',''],
 [32,'Anvil','S',.115,-.040,76,'The street','Rings and throws sparks',''],
 [33,'Piano','M',-.105,.040,112,'Saloon: the porch','Plays a rag by itself',''],
 [34,'Swinging doors','L',-.020,.046,115,'Saloon: the porch','Flap open and shut; a hat sails out',''],
 [35,'Bottle crate','S',.065,.036,118,'Saloon: the porch','Corks pop one after another',''],
 [36,'Left balcony window','M',-.100,.107,113,'Saloon: the balcony','Shutters fly open; a cat leaps out',''],
 [37,'Saloon sign','S',-.020,.116,116,'Saloon: the balcony','Swings on one chain and lights up',''],
 [38,'Right balcony window','M',.068,.107,119,'Saloon: the balcony','Curtains part; a coyote looks out',''],
 [39,'Longhorn skull','S',-.075,.166,120,'Saloon: the false front','Eyes glow; the jaw drops',''],
 [40,'Rooster','S',.022,.166,123,'Saloon: the roof','Crows',''],
 // the jail and bank on the mesa the trestle lands on
 [41,'Bank safe','L',.255,-.025,104,'Mesa: the foot','The door swings; coins pour out',''],
 [42,'Strongbox','S',.350,-.030,106,'Mesa: the foot','The lid flips; a jackrabbit hops out',''],
 [43,'The shy one','S',.410,-.032,110,'Mesa: a cave at the foot','No dot: two eyes in the dark. Steps out, tips a hat, walks off','Hidden target'],
 [44,'Jail door','M',.252,.046,110,'Mesa: the ledge','Clangs open; a raccoon in stripes scampers out',''],
 [45,'Sheriff’s star','M',.348,.046,113,'Mesa: the ledge','Spins and flashes',''],
 // the right side opens out: the far bench, the water tower way back, the church on its hill
 [46,'Ranch gate','M',.492,.012,140,'Far right: the bench','The gate swings; a longhorn ambles through',''],
 [47,'Covered wagon','L',.600,.012,150,'Far right: the bench','The canvas flaps up; pots and pans clatter',''],
 [48,'Perched hawk','S',.445,.085,160,'Far right: a rock spire','Lifts off, circles, lands again',''],
 [49,'Water tank','L',.530,.088,170,'Far right: the water tower','Groans','Bursts: a flood runs in from the right and sets off every street target'],
 [50,'Church bell','S',.625,.100,195,'Far right: the church','Rings out','Jackpot: every lamp in town lights and the piano, the bell and the band all play'],
];
const SZ={S:0.72,M:1,L:1.3}, PM={S:1.5,M:1,L:0.8};
const targets=T.map(([n,name,sz,u,v,d,where,gag,sur])=>{const Z=d+CAM.back,x=u*Z,y=CAM.up+v*Z;const D=Math.hypot(x,d,y);const w=Math.min(13.5,Math.max(3.4,0.072*D*SZ[sz]));const h=w*0.78;
  const pts=Math.round((60+2.1*D)*PM[sz]/25)*25;return{n,name,sz,u,v,x:+x.toFixed(1),y:+y.toFixed(1),d,D:+D.toFixed(1),w:+w.toFixed(1),h:+h.toFixed(1),pts,where,gag,sur,moving:/moving/.test(where)};});
module.exports={targets,CAM,TRESTLE};
if(require.main===module){require('fs').writeFileSync('west.json',JSON.stringify({targets}));require('fs').writeFileSync('west-data.js','window.CAMP='+JSON.stringify({targets,TRESTLE})+';');
 const sc=t=>{const Z=t.d+4.5;return[t.x/Z,(t.y-1.6)/Z,t.w/Z,t.h/Z];};let bad=0;
 for(let i=0;i<targets.length;i++)for(let j=i+1;j<targets.length;j++){const a=sc(targets[i]),b=sc(targets[j]);const ox=(a[2]+b[2])/2-Math.abs(a[0]-b[0]),oy=(a[3]+b[3])/2-Math.abs(a[1]-b[1]);if(ox>0.004&&oy>0.004){bad++;console.log('overlap',targets[i].n,targets[i].name,'/',targets[j].n,targets[j].name,ox.toFixed(3),oy.toFixed(3));}}
 // nothing fixed may sit in the band the carts sweep along the trestle
 const A=cart(0),B=cart(1);for(const t of targets){if(t.moving)continue;const s=sc(t);if(s[0]<A[0]-0.04||s[0]>B[0]+0.04)continue;const vc=A[1]+(B[1]-A[1])*(s[0]-A[0])/(B[0]-A[0]);if(s[1]+s[3]/2>vc-0.036&&s[1]-s[3]/2<vc+0.036){bad++;console.log('in the carts’ way',t.n,t.name);}}
 for(const t of targets){ if(t.y-t.h/2<-6) console.log('below ground',t.n,t.name,(t.y-t.h/2).toFixed(1)); if(t.y+t.h/2>27.9) console.log('high',t.n,t.name,(t.y+t.h/2).toFixed(1),'at',t.d); }
 console.log('targets',targets.length,'problems',bad);
 for(const n of [1,7,10,15,17,20,23,33,46,47,48,49,50]){const t=targets.find(q=>q.n===n);console.log(n,t.name,'u',t.u,'x',t.x,'y',t.y,'d',t.d,'w',t.w,'h',t.h,'bottom',(t.y-t.h/2).toFixed(1));}}
