# the game's eyes, and what differs from one lane to another. pack.py, stage.py and EYES in
# src/minigames/scenes/bowling-place.js hold the same numbers: change them together, and with the stance in golf-bowling.js.
import math
YD=.9144;T18=math.tan(math.radians(18));PT=math.atan2(.1360040847893218,.990708276396548);PC=math.atan2(6.5,43.)
def eye(e,L): # where it stands (x, d, up), its pitch down, (right, bottom, top) as tangents from its axis, the picture's size
    return dict(wide=((0,-6,2.65135),PT,(2.5*T18,-T18,T18),(2700,1080)),screen=((0,0,2.65135),0,(1.,-.70,.47),(2560,1498)),close=((0,L-36,9.5),PC,(1.,-.70,.47),(2400,1404)))[e]
# round the deck, the marks and the bumpers: all that differs from one lane to another (left, right, down, up as tangents from level)
PATCH=dict(room=(-.44,.44,-.090,.215),neon=(-.44,.44,-.34,.34))
def rect(e,name): # that, as shares of a tee eye's picture: left, right, bottom, top
    _,pt,(x,y0,y1),_=eye(e,0);a,b,c,d=PATCH[name];f=lambda v:math.tan(math.atan(v)+pt);return (a+x)/2/x,(b+x)/2/x,max(0,(f(c)-y0)/(y1-y0)),min(1,(f(d)-y0)/(y1-y0))
