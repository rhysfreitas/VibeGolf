// Backwoods Camp, round 2. Tee-relative metres: ball at (0,0,0), x right, y up, d = metres downrange. Camera back 4.5, up 1.6.
// Each target is placed by where it sits in the view (u, v = tan of the angle from the camera) and how far away it is.
const T = [ // n, name, size, u, v, d, where, gag, surprise
 // A: the bluff (near left), stacked ledges from the pool to the top
 [1,'Bullfrog','M',-.36,-.070,53,'Bluff: the pool','Croaks and leaps into the pool',''],
 [2,'Tackle box','M',-.505,.015,57,'Bluff: first ledge','Lid flips; lures spring up on wires',''],
 [3,'Turtle on a log','M',-.405,.015,60,'Bluff: first ledge','Ducks into its shell; the log rolls',''],
 [4,'Lantern','S',-.53,.095,62,'Bluff: second ledge','Lights up; moths circle it',''],
 [5,'Hound dog','M',-.43,.095,66,'Bluff: second ledge','Lifts its head, howls, flops back asleep',''],
 [6,'Barn owl','S',-.50,.175,67,'Bluff: third ledge','Head turns all the way round; hoots',''],
 [7,'Woodpecker','S',-.40,.175,70,'Bluff: third ledge','Drums; pinecones rain down',''],
 [8,'Raccoon','M',-.47,.236,75.5,'Bluff: fourth ledge','Pops out of a hollow log with a fish',''],
 [9,'Eagle’s nest','S',-.432,.283,79.5,'Bluff: the top','The eagle spreads its wings and screeches',''],
 // B: foreground left, the yard corner and the cabin on its rock shelf (mid left)
 [10,'Mailbox','S',-.20,-.130,33,'Foreground left','Flag flips up; letters fly out',''],
 [11,'Chopping block','S',-.245,-.040,92,'Below the cabin','The axe drops and splits the log',''],
 [12,'Woodpile','L',-.135,-.035,96,'Below the cabin','A log rolls off; a chipmunk races along the top',''],
 [13,'Rocking chair','M',-.268,.040,112,'Cabin: the porch','Rocks wildly on its own',''],
 [14,'Screen door','L',-.180,.046,115,'Cabin: the porch','Swings open and slaps shut',''],
 [15,'Cider jug','S',-.100,.036,118,'Cabin: the porch','The cork pops',''],
 [16,'Left window','M',-.262,.107,113,'Cabin: the wall','Shutters fly open; a cat leaps out',''],
 [17,'Dinner triangle','S',-.185,.116,116,'Cabin: the wall','Rings','Every critter in camp pops up at once'],
 [18,'Right window','M',-.110,.107,119,'Cabin: the wall','Curtains part; a bear looks out',''],
 [19,'Chimney','S',-.237,.168,120,'Cabin: the roof','Puffs smoke rings; a sooty raccoon pops up',''],
 [20,'Weathervane','S',-.130,.168,123,'Cabin: the roof','Spins; the rooster crows',''],
 // C: the valley down the middle, climbing in steps: creek, camp, yard, far pond, ridge
 [21,'Fishing bobber','S',-.030,-.100,46,'The creek','Dips under; a trout jumps',''],
 [22,'Canoe','L',.075,-.100,50,'The creek','Rocks; the paddle slaps the water',''],
 [23,'Tent','L',-.020,-.035,82,'The camp','A torch flicks on inside; shadow puppets',''],
 [24,'Campfire','L',.080,-.035,72,'The camp','Flares up in a shower of sparks',''],
 [25,'Coffee pot','S',.156,-.040,76,'The camp','Whistles; the lid rattles in a jet of steam',''],
 [26,'Washtub','M',-.022,.030,100,'The yard','Overflows with suds; bubbles drift up',''],
 [27,'Long johns','L',.066,.033,106,'The yard: the clothesline','Spin right round the line',''],
 [28,'Scarecrow','M',.152,.030,98,'The yard','Hat pops off; arms windmill',''],
 [29,'Beaver dam','M',-.028,.092,150,'The far pond','Cracks','Bursts: a wave runs down every step of the creek and sets off the creek and pool targets'],
 [30,'Moose','L',.062,.097,166,'The far pond','Lifts its head from the water and shakes its antlers',''],
 [31,'Lookout bell','S',.150,.100,190,'The ridge: lookout tower','Rings out','Jackpot: every lamp and window lights up and a fiddle tune plays'],
 // D: foreground right, and the mesa (mid right)
 [32,'Old pickup','L',.300,-.125,38,'Foreground right','Backfires; the hood pops','Crows burst out of every tree'],
 [33,'Smokehouse','L',.247,-.025,104,'Mesa: the foot','Door opens; the hams swing',''],
 [34,'Beehive','S',.335,-.030,106,'Mesa: the foot','Buzzes','A swarm pours out and chases the bear round the mesa'],
 [35,'The shy one','S',.400,-.030,110,'Mesa: a cave at the foot','No dot: two eyes in the dark. Steps out, waves, walks off','Hidden target'],
 [36,'Outhouse','M',.252,.046,110,'Mesa: first ledge','Door swings open; a skunk ambles out',''],
 [37,'Mountain goat','M',.348,.046,113,'Mesa: first ledge','Leaps to the next ledge and back',''],
 [38,'Black bear','L',.262,.118,116.5,'Mesa: second ledge','Stands up, roars, scratches its back',''],
 [39,'Treehouse','M',.372,.114,118,'Mesa: second ledge','Trapdoor drops; an avalanche of acorns',''],
 [40,'Bighorn ram','S',.300,.178,121.5,'Mesa: the top','Rears and butts the air',''],
 [41,'Buck','S',.385,.178,123,'Mesa: the top','Rears and bugles',''],
 // E: the windmill tower (near right)
 [42,'Rain barrel','M',.490,-.070,54,'Windmill: the foot','Springs three leaks',''],
 [43,'Well bucket','M',.575,-.066,61,'Windmill: the foot','Drops, splashes, winds back up full',''],
 [44,'Cooler','M',.500,.035,58,'Windmill: lower deck','Lid pops; a raccoon peeks out with a sandwich',''],
 [45,'Tire swing','M',.578,.045,61,'Windmill: the boom','Swings a full loop',''],
 [46,'Frying pan','M',.525,.127,58,'Windmill: upper deck','Flips a flapjack that lands back in the pan',''],
 [47,'Crow','S',.545,.212,58,'Windmill: the crossbar','Caws and flaps to the next post',''],
 [48,'Windmill wheel','L',.520,.345,58,'Windmill: the top','Spins up; water gushes from the pump',''],
];
const SZ={S:0.72,M:1,L:1.3}, PM={S:1.5,M:1,L:0.8}, CAM={back:4.5,up:1.6};
const targets=T.map(([n,name,sz,u,v,d,where,gag,sur])=>{const Z=d+CAM.back,x=u*Z,y=CAM.up+v*Z;const D=Math.hypot(x,d,y);const w=Math.min(13.5,Math.max(3.4,0.072*D*SZ[sz]));const h=w*0.78;
  const pts=Math.round((60+2.1*D)*PM[sz]/25)*25;return{n,name,sz,u,v,x:+x.toFixed(1),y:+y.toFixed(1),d,D:+D.toFixed(1),w:+w.toFixed(1),h:+h.toFixed(1),pts,where,gag,sur};});
module.exports={targets,CAM};
if(require.main===module){require('fs').writeFileSync('camp.json',JSON.stringify({targets}));
 const sc=t=>{const Z=t.d+4.5;return[t.x/Z,(t.y-1.6)/Z,t.w/Z,t.h/Z];};let bad=0;
 for(let i=0;i<targets.length;i++)for(let j=i+1;j<targets.length;j++){const a=sc(targets[i]),b=sc(targets[j]);const ox=(a[2]+b[2])/2-Math.abs(a[0]-b[0]),oy=(a[3]+b[3])/2-Math.abs(a[1]-b[1]);if(ox>0.004&&oy>0.004){bad++;console.log('overlap',targets[i].n,targets[i].name,'/',targets[j].n,targets[j].name,ox.toFixed(3),oy.toFixed(3));}}
 for(const t of targets){ if(t.y-t.h/2<-6) console.log('below ground',t.n,t.name,(t.y-t.h/2).toFixed(1)); if(t.y+t.h/2>27) console.log('high',t.n,t.name,(t.y+t.h/2).toFixed(1),'at',t.d); }
 console.log('targets',targets.length,'overlaps',bad);
 for(const n of [1,2,5,7,8,9,13,16,19,24,26,29,31,33,36,38,40,44,46,47,48]){const t=targets.find(q=>q.n===n);console.log(n,t.name,'x',t.x,'y',t.y,'d',t.d,'w',t.w,'h',t.h,'bottom',(t.y-t.h/2).toFixed(1));}}
