# the broken moon alone (lossless of the rest of the scene) and the sky behind it
src=open('still.py').read().split('\n')
import re
i0=next(i for i,l in enumerate(src) if l.startswith('# main land')); i1=next(i for i,l in enumerate(src) if l.startswith('# ---- moon, stars, sky'))
code='\n'.join(src[:i0]+["from scipy.spatial import ConvexHull as CH","g=np.random.default_rng(4)","RS=lambda n:print(n,flush=True)"]+src[i1:])
code=re.sub(r"W_=pickle.*","",code)      # it needs none of the land
exec(code)
import sys,os
sc.render.film_transparent=True; sc.view_settings.view_transform='Raw'; sc.view_settings.look='None'; sc.view_settings.exposure=0; sc.view_settings.gamma=1; sc.display_settings.display_device='sRGB'
sc.render.image_settings.file_format='OPEN_EXR'; sc.render.image_settings.color_mode='RGBA'; cy.samples=48; cy.max_bounces=0; cy.use_denoising=False
cam.angle=math.radians(62); cam.sensor_fit='HORIZONTAL'; sc.render.resolution_x=sc.render.resolution_y=2048
# camera looks at the moon, up as the land's
from mathutils import Matrix
fw=unit(MOON); rtc=unit(np.cross(fw,UP)); upc=np.cross(rtc,fw); M=np.eye(4); M[:3,0]=rtc; M[:3,1]=upc; M[:3,2]=-fw; co.rotation_mode='XYZ'; co.matrix_world=Matrix(M.tolist())
sc.render.filepath=os.path.abspath('data/moon.exr'); bpy.ops.render.render(write_still=True)
print('BELT',BELT.tolist(),BN.tolist())
im=D.images.load(os.path.abspath('data/moon.exr')); im.colorspace_settings.name='Non-Color'; a=np.empty(2048*2048*4,'f4'); im.pixels.foreach_get(a); np.save('data/moon.npy',a.reshape(2048,2048,4)[::-1].astype('f2'))
