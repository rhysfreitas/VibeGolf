# Backwoods Camp: target data (Amateur sizes, metres; y is height above the tee deck's floor)
YD = 0.9144
CAM = dict(back=4.5, up=1.6)
TIERS = {  # id: name, yards, base points, base w, base h, lateral sd, height sd (game's simulated amateur)
 1: ('The creek', 75, 100, 7.5, 6.25, 4.0, 2.6),
 2: ('The campfire', 95, 150, 8.75, 6.9, 5.6, 3.7),
 3: ('The yard', 115, 200, 10.0, 7.5, 7.3, 4.6),
 4: ('The porch', 135, 250, 10.0, 8.1, 8.7, 4.9),
 5: ('Roof and sheds', 155, 300, 11.25, 8.75, 9.7, 5.0),
 6: ('The tree line', 180, 400, 12.5, 10.0, 11.6, 5.8),
 7: ('The ridge', 210, 500, 13.75, 10.6, 13.0, 6.9),
}
SZ = {'S': 0.72, 'M': 1.0, 'L': 1.3}
PM = {'S': 1.5, 'M': 1.0, 'L': 0.8}
# n, tier, name, size, u (screen x, tan of bearing from camera), y centre, icon, gag, surprise
T = [
 (1, 1, 'Bullfrog', 'M', -0.317, -0.315, 'critter', 'Croaks and leaps into the creek with a splash', ''),
 (2, 1, 'Fishing bobber', 'S', -0.216, -0.321, 'round', 'Dips under; a trout jumps and flops back', ''),
 (3, 1, 'Canoe', 'L', -0.1, -0.315, 'wide', 'Rocks; the paddle slaps the water', ''),
 (4, 1, 'Tackle box', 'M', 0.031, -0.315, 'box', 'Lid flips; lures spring up on wires', ''),
 (5, 1, 'Turtle on a log', 'M', 0.146, -0.315, 'critter', 'Ducks into its shell; the log rolls over', ''),
 (6, 1, 'Rubber boot', 'S', 0.246, -0.321, 'tall', 'Tips over; a fish flops out', ''),
 (7, 1, 'Tin cup on a stump', 'S', 0.332, -0.321, 'round', 'Spins and clatters round the stump', ''),
 (8, 2, 'Coffee pot', 'S', -0.3445, -0.213, 'round', 'Whistles; the lid rattles in a jet of steam', ''),
 (9, 2, 'Frying pan', 'M', -0.248, -0.21, 'round', 'Flips a flapjack that lands back in the pan', ''),
 (10, 2, 'Tent', 'L', -0.124, -0.21, 'tent', 'A torch flicks on inside; shadow puppets on the wall', ''),
 (11, 2, 'Campfire', 'L', 0.014, -0.21, 'fire', 'Flares up in a shower of sparks', ''),
 (12, 2, 'Banjo on a camp chair', 'M', 0.138, -0.21, 'tall', 'Plays a lick by itself', ''),
 (13, 2, 'Cooler', 'M', 0.248, -0.21, 'box', 'Lid pops; a raccoon peeks out with a sandwich', ''),
 (14, 2, 'Lantern', 'S', 0.3445, -0.213, 'tall', 'Lights up; moths circle it', ''),
 (15, 3, 'Mailbox', 'S', -0.3955, -0.118, 'box', 'Flag flips up; letters fly out', ''),
 (16, 3, 'Old pickup', 'L', -0.2895, -0.115, 'wide', 'Backfires; the hood pops', 'Crows burst out of every tree'),
 (17, 3, 'Woodpile', 'L', -0.1575, -0.115, 'wide', 'A log rolls off; a chipmunk races along the top', ''),
 (18, 3, 'Chopping block', 'S', -0.0515, -0.118, 'tall', 'The axe drops and splits the log', ''),
 (19, 3, 'Washtub', 'M', 0.041, -0.115, 'round', 'Overflows with suds; bubbles drift up', ''),
 (20, 3, 'Long johns on the line', 'L', 0.1595, -0.115, 'wide', 'Spin right round the clothesline', ''),
 (21, 3, 'Rain barrel', 'M', 0.278, -0.115, 'barrel', 'Springs three leaks', ''),
 (22, 3, 'Scarecrow', 'M', 0.383, -0.115, 'tall', 'Hat pops off; arms windmill', ''),
 (23, 4, 'Rocking chair', 'M', -0.176, -0.03, 'tall', 'Rocks wildly on its own', ''),
 (24, 4, 'Hound dog', 'M', -0.088, -0.03, 'critter', 'Lifts its head, howls, flops back asleep', ''),
 (25, 4, 'Screen door', 'L', 0.011, -0.022, 'door', 'Swings open and slaps shut', ''),
 (26, 4, 'Cider jug', 'S', 0.099, -0.035, 'round', 'The cork pops', ''),
 (27, 4, 'Porch swing', 'M', 0.176, -0.03, 'wide', 'Swings a full loop', ''),
 (28, 4, 'Left window', 'M', -0.115, 0.057, 'window', 'Shutters fly open; a cat leaps out', ''),
 (29, 4, 'Right window', 'M', 0.125, 0.057, 'window', 'Curtains part; a bear looks out from inside', ''),
 (30, 4, 'Dinner triangle', 'S', 0.011, 0.052, 'tri', 'Rings', 'Every critter in camp pops up at once'),
 (31, 5, 'Chimney', 'M', -0.1, 0.12, 'tall', 'Puffs smoke rings; a sooty raccoon pops up', ''),
 (32, 5, 'Weathervane', 'S', 0.0, 0.118, 'bird', 'Spins; the rooster crows', ''),
 (33, 5, 'Barn owl', 'S', 0.09, 0.118, 'bird', 'Head turns all the way round; hoots', ''),
 (34, 5, 'Outhouse', 'M', -0.365, -0.03, 'door', 'Door swings open; a skunk ambles out', ''),
 (35, 5, 'Well bucket', 'M', -0.275, -0.03, 'tall', 'Drops, splashes, winds back up full', ''),
 (36, 5, 'Smokehouse', 'L', 0.29, -0.025, 'door', 'Door opens; the hams swing', ''),
 (37, 5, 'Beehive', 'S', 0.385, -0.034, 'barrel', 'Buzzes', 'A swarm pours out and chases the bear along the tree line'),
 (38, 6, 'Black bear', 'L', -0.458, 0.045, 'critter', 'Stands up, roars, scratches its back on a pine', ''),
 (39, 6, 'Tire swing', 'S', -0.345, 0.04, 'round', 'Swings a full loop', ''),
 (40, 6, 'Beaver dam', 'M', 0.345, 0.045, 'wide', 'Cracks', 'Bursts: a wave runs down the creek and sets off every creek target'),
 (41, 6, 'Moose', 'L', 0.45, 0.045, 'critter', 'Lifts its head from the brush and shakes its antlers', ''),
 (42, 6, 'Woodpecker', 'S', -0.318, 0.107, 'bird', 'Drums; pinecones rain down', ''),
 (43, 6, 'Treehouse', 'S', -0.49, 0.105, 'box', 'Trapdoor drops; an avalanche of acorns', ''),
 (44, 6, 'Eagle’s nest', 'S', 0.33, 0.105, 'bird', 'The eagle spreads its wings and screeches', ''),
 (45, 7, 'Windmill', 'M', -0.25, 0.089, 'tall', 'Spins up; water gushes from the pump', ''),
 (46, 7, 'Buck on the ridge', 'S', -0.375, 0.092, 'critter', 'Rears and bugles', ''),
 (47, 7, 'Lookout bell', 'S', 0.265, 0.092, 'tri', 'Rings out', 'Jackpot: every lamp and window lights up and a fiddle tune plays'),
 (48, 7, 'The shy one', 'S', 0.4, 0.092, 'critter', 'No dot: just two eyes in the trees. Steps out, waves, walks off', 'Hidden target'),
]
def targets():
    out = []
    for n, tier, name, sz, u, v, icon, gag, sur in T:
        tn, yd, pts, bw, bh, ls, hs = TIERS[tier]
        d = yd * YD
        w, h = bw * SZ[sz], bh * SZ[sz]
        x = u * (d + CAM['back']); y = CAM['up'] + v * (d + CAM['back'])
        p = int(round(pts * PM[sz] / 25.0) * 25)
        out.append(dict(n=n, tier=tier, name=name, sz=sz, u=u, x=x, y=y, d=d, yd=yd, w=w, h=h, pts=p, icon=icon, gag=gag, sur=sur, ls=ls, hs=hs))
    return out
def screen(t):
    D = t['d'] + CAM['back']
    return t['x'] / D, (t['y'] - CAM['up']) / D, t['w'] / D, t['h'] / D
