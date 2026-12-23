# targets (name, spot, True on the bold one; the green is added to every hole), GO: the green is the bold target; TXT: how it plays, the sand's idea, the sand, the words
from spec import a3,a9
TG={1:[('The bend',(12,300)),('Through the gap',(-20,330)),('Past the gap',(-72,374))],
2:[('First flat',(-186,808)),('Second flat',(-190,862)),('The long flat',(-196,945)),('Far end of the flat',(-200,975)),('Fourth flat',(-190,1070)),('Last flat',(-184,1136))],
3:[('Beside the first ship',a3(150,10)),('First deck',a3(166,-32)),('Second deck',a3(270,27),True),('Between the ships',a3(290,-26))],4:[],
5:[('The floor',(168,1560)),('Up the chute',(178,1500)),('High in the chute',(192,1440)),('Below the crown',(204,1395))],6:[],
7:[('The corner',(206,960)),('Among the pots',(130,900)),('The narrow side',(196,916),True),('Down the straight',(150,790)),('Short of the green',(176,730))],
8:[('The safe side',(94,482)),('Along the shore',(40,478)),('Over the ship',(2,540),True)],
9:[('Outside the wall',a9(165,0)),('Through the gate',a9(232,20)),('Left of the pit',a9(268,-36)),('Deep in the harbour',a9(330,10))]}
GO=set()
TXT={1:('Through a breach in the dune','The inside of the bend','A blowout where the wind has torn the left dune, and pots tight on the green.','One storm broke the great dune here and left a gap. Drive to the bend for a look through it, or further for a shorter shot. The green is shared with the 8th.'),
2:('Over the ledges of the reef','None','Six ledges of rock do the job.','Low tide. The reef is tilted, so every ledge is a small cliff facing you with a ramp behind. Carry them, or go through the gaps the sea has worn.'),
3:('Across the decks of buried ships','The low side','A blowout beside each ship, a pot on the low road, and an open hatch at the green.','Three ships went into this beach and the sand filled them to the rail. Play deck to deck, or take the low road between the hulls. The green fills the bow of the third.'),
4:('Over the dune to a hidden bowl','None','The bowl does the job.','A ship lies under this dune with her masts out of the top. Hit over the middle one. The green is in a bowl behind it, and the banks bring the ball in.'),
5:('Up the slip face','The way up','Three blowouts down the walls, and one biting into the left of the green.','A chute of turf climbs 25 metres between two dunes. The walls send a stray drive back. The green sits on the skyline with nothing behind it.'),
6:('Down the slide','The low side','A big blowout right, and three pots along the low left edge.','From the top of the dune to the shore of the lagoon, 35 metres down. Fly it, or land it on the slope and let it run. Half a wreck lies round the back of the green: go long and you finish inside her.'),
7:('Through a field of pots','Everywhere','Twenty-five pots, each dug by the wind beside something from a wreck.','Everything the sea took ended up here, and the wind dug a pot behind each piece. Pick your way through, or carry the lagoon side for a shorter line.'),
8:('Across the cut, past the ship that stopped it','Where the safe shot ends','Two pots at the end of the safe side, and two on the green.','The sea cut the spit in two until a ship jammed in the gap. Carry her to the far side, or play along the near shore. The green is shared with the 1st.'),
9:('In through the harbour gate','The middle of the harbour','Straight-sided pits lined with ship timber, set flush, so a ball rolls straight in.','The old harbour silted up and grassed over. Drive over the wall, or play short and go in through the gate. The inn is behind the green.')}
