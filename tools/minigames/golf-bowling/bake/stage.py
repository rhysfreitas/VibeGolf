# what both scenes share: the lane's length (LANE=85|110|130|150, yards), the eyes, and the pictures to take.
#   LANE=110 python3 room.py look 12 tee close          quick looks (out/look_...)
#   LANE=110 python3 room.py bake 18                     the pictures the game shows, for that lane
#   LANE=110 python3 room.py live                        the pins and what else moves, as models (export.py)
# The eyes are the game's: eyes.py.
import os,math,sys,json
import bpy
from mathutils import Vector
from bl import link
from ts import exr
from paths import OUT
from eyes import *
LANE=int(os.environ.get('LANE',110));L=LANE*YD
def eyecam(e):
    at,pt,(x,y0,y1),wh=eye(e,L);c=bpy.data.cameras.new('c');c.sensor_fit='VERTICAL';c.clip_end=60000;c.clip_start=.05;c.angle=2*math.atan((y1-y0)/2);c.shift_y=(y1+y0)/2/(y1-y0);o=link(bpy.data.objects.new('c',c));o.location=at;o.rotation_euler=(math.pi/2-pt,0,0);bpy.context.scene.camera=o
    assert abs(wh[0]/wh[1]-2*x/(y1-y0))<.01,(e,wh[0]/wh[1],2*x/(y1-y0));return at,pt,(x,y0,y1),wh
def go(name,lights=()):
    A=sys.argv[1:];sc=bpy.context.scene;r=sc.render;os.makedirs(OUT+'bake',exist_ok=True);sc.view_layers[0].use_pass_material_index=True
    if A[0]=='look':
        for e in A[2:]:
            _,_,_,wh=eyecam(e);f=OUT+f'look_{name}_{LANE}_{e}';exr(f,wh[0]//3,wh[1]//3,int(A[1]));im=bpy.data.images['Render Result'];s=r.image_settings
            try:s.media_type='IMAGE'
            except Exception:pass
            s.file_format='PNG';s.color_depth='8';s.color_mode='RGB';im.save_render(f+'.png');print('LOOK',f,flush=True)
    if A[0]=='bake':
        for e in A[2:] or('probe','close','floor','wide','screen'):
            f=OUT+f'bake/{name}_{LANE}_{e}'
            if os.path.exists(f+'.exr'):continue
            if e=='probe': # the light all round, from among the pins; the lamps no camera sees are seen here
                c=bpy.data.cameras.new('p');c.type='PANO';o=link(bpy.data.objects.new('p',c));c.panorama_type='EQUIRECTANGULAR';o.location=(0,L+8,5.);o.rotation_euler=(math.pi/2,0,0);sc.camera=o;k=[q for q in bpy.data.objects if q.type=='LIGHT' and q.data.type=='AREA' and not q.visible_camera]
                for q in k:q.visible_camera=True
                exr(f,256,128,64)
                for q in k:q.visible_camera=False
            elif e=='floor': # the lane from straight above, for the way down it: 16 px a metre, d -8 to 112
                c=bpy.data.cameras.new('f');c.type='ORTHO';c.sensor_fit='VERTICAL';c.ortho_scale=120;c.clip_end=100;o=link(bpy.data.objects.new('f',c));o.location=(0,52,30);sc.camera=o;exr(f+'~',480,1920,int(A[1]));os.replace(f+'~.exr',f+'.exr')
            else:
                _,_,_,wh=eyecam(e);b=e!='close' and LANE!=110;r.use_border=b;r.use_crop_to_border=False
                if b:r.border_min_x,r.border_max_x,r.border_min_y,r.border_max_y=rect(e,name)
                exr(f+'~',*wh,int(A[1]));os.replace(f+'~.exr',f+'.exr');r.use_border=False
            print('BAKED',name,LANE,e,flush=True)
