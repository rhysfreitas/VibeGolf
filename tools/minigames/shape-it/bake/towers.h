
// left: the tall side, standing over the lane. three crowns, each further back
tower(-150,120,46,34,.1f);tower(-172,205,66,52,.1f);tower(-235,330,95,190,.1f);
// a saddle on the left where the sea spills over
tower(-150,400,46,-8,0);tower(-240,520,60,10,0);
// right: a low shelf close in (the blimp has sky behind it), a wall further on
tower(150,110,48,-14,0);tower(205,190,64,8,0);tower(190,330,60,46,.1f);tower(290,430,95,120,.1f);
tower(-190,720,105,200,.15f);tower(-360,820,150,380,.2f);tower(215,720,95,175,.1f);tower(390,820,150,330,.2f);
tower(-130,1080,85,130,.1f);tower(150,1180,90,120,.1f);tower(-430,1300,190,430,.2f);tower(470,1350,190,420,.2f);
tower(-800,1500,250,520,.2f);tower(850,1500,240,460,.2f);
// the great tower at the head and its anvil
tower(40,2500,300,520,.1f);tower(-190,2600,230,330,.1f);tower(300,2650,240,300,.1f);
for(int i=0;i<14;i++)ball(-420+i*80,560+14*R(),2520+90*R(),130+30*R(),.36f);
tower(-1100,2700,330,380,.1f);tower(1200,2800,330,420,.1f);
for(int i=0;i<90;i++){float f=70+1700*R(),x=(R()-.5f)*(260+f*.9f);if(fabsf(x)<44)continue;ball(x,floorY(x,f)+4*R(),f,12+24*R(),.7f);}
