// Old West town, round 1. Tee-relative metres: ball at (0,0,0), x right, y up, d = metres downrange. Camera back 4.5, up 1.6.
// Each target is placed by where it sits in the view (u, v = tan of the angle from the camera) and how far away it is.
const T = [ // n, name, size, u, v, d, where, gag, surprise
 // A: the water tower (near left)
 [1,'Horse trough','M',-.370,-.070,52,'Water tower: the foot','A horse lifts its head out of it and snorts',''],
 [2,'Whiskey barrel','M',-.500,-.066,56,'Water tower: the foot','Springs a leak; a hound laps at it',''],
 [3,'Wanted poster','S',-.525,.020,58,'Water tower: a leg','Rolls up with a snap',''],
 [4,'Bucket on a rope','M',-.425,.030,60,'Water tower: under the tank','Drops, splashes, winds back up',''],
 [5,'Water tank','L',-.462,.135,60,'Water tower: the tank','Groans','Bursts: a flood runs down the street and sets off every street target'],
 [6,'Tank spout','S',-.378,.112,60,'Water tower: the tank','Swings round and gushes',''],
 [7,'Vulture','S',-.462,.236,60,'Water tower: the roof','Flaps up, circles once, lands again',''],
 [8,'Town flag','S',-.530,.300,62,'Water tower: the pole','Runs up the pole and snaps in the wind',''],
 // B: foreground left, below the saloon, and the saloon on its rock bench (mid left)
 [9,'Cactus','S',-.200,-.130,33,'Foreground left','Sprouts a flower; a wren pops out',''],
 [10,'Spittoon','S',-.245,-.040,92,'Below the saloon','Rings and spins',''],
 [11,'Horse at the rail','L',-.135,-.035,96,'Below the saloon','Rears, whinnies, settles',''],
 [12,'Piano','M',-.268,.040,112,'Saloon: the porch','Plays a rag by itself',''],
 [13,'Swinging doors','L',-.180,.046,115,'Saloon: the porch','Flap open and shut; a hat sails out',''],
 [14,'Bottle crate','S',-.100,.036,118,'Saloon: the porch','Corks pop one after another',''],
 [15,'Left balcony window','M',-.262,.107,113,'Saloon: the balcony','Shutters fly open; a cat leaps out',''],
 [16,'Saloon sign','S',-.185,.116,116,'Saloon: the balcony','Swings on one chain and lights up',''],
 [17,'Right balcony window','M',-.110,.107,119,'Saloon: the balcony','Curtains part; a coyote looks out',''],
 [18,'Longhorn skull','S',-.237,.168,120,'Saloon: the false front','Eyes glow; the jaw drops',''],
 [19,'Stovepipe','S',-.130,.168,123,'Saloon: the roof','Puffs smoke rings',''],
 // C: the street up the middle, climbing in steps and bending, with the ore train on the trestle over it
 [20,'Rattlesnake','S',-.105,-.105,44,'The corral','Coils up and rattles',''],
 [21,'Tumbleweed','S',-.030,-.100,46,'The corral','Bounces across the street and back',''],
 [22,'Stagecoach','L',.075,-.100,50,'The corral','Rocks on its springs','The team bolts: the coach rattles up the street past every step'],
 [23,'Town well','L',-.020,-.035,82,'Lower street','The windlass spins; a frog rides up in the bucket',''],
 [24,'Hay wagon','L',.080,-.035,72,'Lower street','Tips; a rooster bursts out of the hay',''],
 [25,'Anvil','S',.156,-.040,76,'Lower street','Rings and throws sparks',''],
 [26,'Bathhouse tub','M',-.022,.030,100,'Upper street','Overflows with suds',''],
 [27,'Blacksmith’s bellows','L',.066,.033,106,'Upper street','Pumps; the forge flares',''],
 [28,'Dress dummy','M',.152,.030,98,'Upper street','Spins round in its bonnet',''],
 [29,'Ore cart 1','M',-.120,.250,80,'The trestle (moving)','Tips its load; nuggets rain down',''],
 [30,'Ore cart 2','M',.020,.250,80,'The trestle (moving)','Tips its load; nuggets rain down',''],
 [31,'Ore cart 3','M',.160,.250,80,'The trestle (moving)','Tips its load; nuggets rain down',''],
 [32,'Skull arch','M',-.028,.092,150,'Far bench: the ranch gate','The gate swings; a longhorn ambles through',''],
 [33,'Covered wagon','L',.062,.097,166,'Far bench','The canvas flaps up; pots and pans clatter',''],
 [34,'Church bell','S',.150,.100,190,'The hill: the church','Rings out','Jackpot: every lamp in town lights and the piano, the bell and the band all play'],
 // D: foreground right, and the jail and bank on the mesa (mid right)
 [35,'Dynamite plunger','L',.300,-.125,38,'Foreground right','Clicks down','Blows the mine: three gold targets show in the mine for 30 seconds'],
 [36,'Bank safe','L',.247,-.025,104,'Mesa: the foot','The door swings; coins pour out',''],
 [37,'Strongbox','S',.335,-.030,106,'Mesa: the foot','The lid flips; a jackrabbit hops out',''],
 [38,'The shy one','S',.400,-.030,110,'Mesa: a cave at the foot','No dot: two eyes in the dark. Steps out, tips a hat, walks off','Hidden target'],
 [39,'Jail door','M',.252,.046,110,'Mesa: first ledge','Clangs open; a raccoon in stripes scampers out',''],
 [40,'Sheriff’s star','M',.348,.046,113,'Mesa: first ledge','Spins and flashes',''],
 [41,'Bank clock','L',.262,.118,116.5,'Mesa: second ledge','The hands whirl; a cuckoo pops out',''],
 [42,'Telegraph pole','M',.372,.114,118,'Mesa: second ledge','Sparks run down the wire',''],
 [43,'Rooster','S',.300,.178,121.5,'Mesa: the top','Crows',''],
 [44,'Coyote','S',.385,.178,123,'Mesa: the top','Throws its head back and howls',''],
 // E: the mine headframe (near right)
 [45,'Ore bucket','M',.490,-.070,54,'Mine: the foot','Tips over; a marmot looks out',''],
 [46,'Mine entrance','M',.575,-.066,61,'Mine: the foot','A lamp swings in the dark; bats pour out',''],
 [47,'Pickaxe','M',.500,.035,58,'Mine: lower deck','Swings and strikes a spark',''],
 [48,'Miner’s lamp','M',.578,.045,61,'Mine: the boom','Lights and swings',''],
 [49,'Hoist bucket','M',.525,.127,58,'Mine: upper deck','Runs up the cable and down again',''],
 [50,'Signal bell','S',.590,.128,60,'Mine: upper deck','Clangs three times',''],
 [51,'Canary cage','S',.545,.212,58,'Mine: the crossbar','The canary sings',''],
 [52,'Headframe wheel','L',.520,.345,58,'Mine: the top','Spins up; the cable runs',''],
];
const SZ={S:0.72,M:1,L:1.3}, PM={S:1.5,M:1,L:0.8}, CAM={back:4.5,up:1.6};
const targets=T.map(([n,name,sz,u,v,d,where,gag,sur])=>{const Z=d+CAM.back,x=u*Z,y=CAM.up+v*Z;const D=Math.hypot(x,d,y);const w=Math.min(13.5,Math.max(3.4,0.072*D*SZ[sz]));const h=w*0.78;
  const pts=Math.round((60+2.1*D)*PM[sz]/25)*25;return{n,name,sz,u,v,x:+x.toFixed(1),y:+y.toFixed(1),d,D:+D.toFixed(1),w:+w.toFixed(1),h:+h.toFixed(1),pts,where,gag,sur,moving:/moving/.test(where)};});
module.exports={targets,CAM};
if(require.main===module){require('fs').writeFileSync('west.json',JSON.stringify({targets}));require('fs').writeFileSync('west-data.js','window.CAMP='+JSON.stringify({targets})+';');
 const sc=t=>{const Z=t.d+4.5;return[t.x/Z,(t.y-1.6)/Z,t.w/Z,t.h/Z];};let bad=0;
 for(let i=0;i<targets.length;i++)for(let j=i+1;j<targets.length;j++){const a=sc(targets[i]),b=sc(targets[j]);const mv=targets[i].moving||targets[j].moving;const ox=(a[2]+b[2])/2-Math.abs(a[0]-b[0])+(mv&&!(targets[i].moving&&targets[j].moving)?1:0),oy=(a[3]+b[3])/2-Math.abs(a[1]-b[1]);if(ox>0.004&&oy>0.004){bad++;console.log('overlap',targets[i].n,targets[i].name,'/',targets[j].n,targets[j].name,oy.toFixed(3));}}
 for(const t of targets){ if(t.y-t.h/2<-6) console.log('below ground',t.n,t.name,(t.y-t.h/2).toFixed(1)); if(t.y+t.h/2>27.4) console.log('high',t.n,t.name,(t.y+t.h/2).toFixed(1),'at',t.d); }
 console.log('targets',targets.length,'overlaps',bad);
 for(const n of [5,7,8,29,34,52]){const t=targets.find(q=>q.n===n);console.log(n,t.name,'x',t.x,'y',t.y,'d',t.d,'w',t.w,'h',t.h,'bottom',(t.y-t.h/2).toFixed(1));}}
