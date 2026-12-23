# what every scene does the same: arguments, the build, the camera, the picture
from kit import *
A=[a for a in sys.argv[1:]];VIEW=A[0];W,H,SPP=int(A[1]),int(A[2]),int(A[3]);LO='lo' in A;t0=time.time();random.seed(5)
def clock(s):print(s,round(time.time()-t0,1),flush=True)
def portrait(J): # the game's own creature portrait: 9 m in front of the first one standing on the build
    for p,q in zip(J['S']['pieces'],J['stand']):
        if p['m']=='goblin' and p['pos'][1]>6:break
    P=J['pad'];x,y,z=P['x']+q['p'][0],P['y']+q['p'][1],P['d']+q['p'][2];o=viewcam((x-2.6,z-8.2,y+1.5),(x+.15,z,y+.25),30);o.data.sensor_fit='VERTICAL';o.data.angle=math.radians(25);return o
def rgs(K,rg):return K.rg.bit_generator.state,rg.bit_generator.state,random.getstate() # what stands on an idle pad must not shift anything drawn after it
def rgb(K,rg,s):K.rg.bit_generator.state,rg.bit_generator.state=s[0],s[1];random.setstate(s[2])

IDLE=set() if VIEW in('bakeA',) else {0,1,2,3} if VIEW=='bakeB' else {0,1,2,3}-{int(VIEW[5])} if VIEW[:5]=='bakeC' else {0,2,3}
CLOSE=dict(D=62,up=21,look=9,x=1.15,y0=-.66,y1=.84,W=2300,H=1500) # the fall's eye, one a pad: see the README
def eyecam(at,pitch,x,y0,y1):
    c=bpy.data.cameras.new('c');c.sensor_fit='VERTICAL';c.clip_end=60000;c.clip_start=.05;c.angle=2*math.atan((y1-y0)/2);c.shift_y=(y1+y0)/2/(y1-y0);o=link(bpy.data.objects.new('c',c));o.location=at;o.rotation_euler=(math.pi/2-pitch[0],0,-pitch[1]);bpy.context.scene.camera=o
def closeeye(p):
    L=math.hypot(p['x'],p['d']);ux,ud=-p['x']/L,-p['d']/L;at=(p['x']+ux*CLOSE['D'],p['d']+ud*CLOSE['D'],p['y']+CLOSE['up']);return at,(math.atan2(CLOSE['up']-CLOSE['look'],CLOSE['D']),math.atan2(p['x'],p['d']))
def bake(J,name):
    sc=bpy.context.scene;sc.view_layers[0].use_pass_material_index=True
    for m in bpy.data.materials:m.pass_index=1 if m.name.startswith('white') else 6 if m.name.split('.')[0] in KINDS else 0
    T23=math.tan(math.radians(23));PT=math.atan2(1.6,5.2)-math.atan(.76*T23);S=20;r=sc.render
    if VIEW in('bakeA','bakeB'):
        for eye,at,pt,x,y0,y1,W_,H_ in(('wide',(0,-5.2,1.65),PT,2.5*T23,-T23,T23,2700,1080),('screen',(0,0,1.65),0,1,-.5,.8,2560,1664)):
            f=OUT+f'bake/{name}_{eye}'+('_p' if VIEW=='bakeB' else '')
            if os.path.exists(f+'.exr'):continue
            eyecam(at,(pt,0),x,y0,y1)
            if VIEW=='bakeB':
                b=[9,-9,9,-9]
                for p in J['pads']:
                    for dx in(-14,16):
                        for dd in(-6,9):
                            for h in(-.5,9):
                                X,D,Y=p['x']+dx,p['d']+dd-at[1],p['y']+h-at[2];f_=D*math.cos(pt)-Y*math.sin(pt);u=Y*math.cos(pt)+D*math.sin(pt);b=[min(b[0],X/f_),max(b[1],X/f_),min(b[2],u/f_),max(b[3],u/f_)]
                r.use_border=True;r.use_crop_to_border=False;r.border_min_x,r.border_max_x,r.border_min_y,r.border_max_y=(b[0]+x)/2/x,(b[1]+x)/2/x,(b[2]-y0)/(y1-y0),(b[3]-y0)/(y1-y0)
            exr(f,W_,H_,S);clock(eye)
        if VIEW=='bakeA' and not os.path.exists(OUT+f'bake/{name}_probe.exr'):
            p=J['pads'][1];c=bpy.data.cameras.new('p');c.type='PANO';o=link(bpy.data.objects.new('p',c));c.panorama_type='EQUIRECTANGULAR';o.location=(p['x'],p['d']-11,p['y']+7);o.rotation_euler=(math.pi/2,0,0);sc.camera=o;exr(OUT+f'bake/{name}_probe',256,128,96)
    else:
        k=int(VIEW[5]);f=OUT+f'bake/{name}_c{k}'
        if not os.path.exists(f+'.exr'):at,pt=closeeye(J['pads'][k]);eyecam(at,pt,CLOSE['x'],CLOSE['y0'],CLOSE['y1']);exr(f,CLOSE['W'],CLOSE['H'],S)
    clock('baked')
KINDS={'flame','coal','kglow','bomb'}
def shoot(J,name):
    if VIEW[:4]=='bake':return bake(J,name)
    if VIEW=='tee':build(J,'stand',name);jcam(J['tee'])
    elif VIEW=='fall':build(J,'fall',name);jcam(J['cam'])
    elif VIEW=='face':build(J,'stand',name);portrait(J)
    elif VIEW=='empty':jcam(J['tee'])
    elif VIEW=='air':viewcam((-95,-10,95),(5,130,0),52)
    clock('built');exr(OUT+f'{name}_{VIEW}'+('_lo' if LO else ''),W,H,SPP);clock('done')
