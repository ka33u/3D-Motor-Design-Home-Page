"""Rebuild the editable workshop and web assets with Blender 4.3+.
Coordinates: Blender Z up; glTF exports X, Z, -Y. All assets are original geometry.
"""
import bpy, math, random, os, json
from mathutils import Vector
from collections import defaultdict
random.seed(24)
ROOT=os.path.dirname(os.path.abspath(__file__))
WEB=os.path.join(os.path.dirname(ROOT),'public','models')
os.makedirs(WEB,exist_ok=True)
bpy.ops.object.select_all(action='SELECT'); bpy.ops.object.delete(use_global=False)
for c in list(bpy.data.collections):
    if c.name!='Collection' and c.users==0:bpy.data.collections.remove(c)

def material(name,color,metal=0,rough=.5,emission=0):
    m=bpy.data.materials.new(name);m.diffuse_color=(*color,1);m.use_nodes=True
    p=next(n for n in m.node_tree.nodes if n.type=='BSDF_PRINCIPLED');p.inputs['Base Color'].default_value=(*color,1)
    p.inputs['Metallic'].default_value=metal;p.inputs['Roughness'].default_value=rough
    if emission:p.inputs['Emission Color'].default_value=(*color,1);p.inputs['Emission Strength'].default_value=emission
    return m
M={
'floor':material('Porcelain concrete',(.59,.64,.66),0,.82),
'tile':material('Floor panels',(.72,.75,.75),0,.8),
'white':material('Ivory machine enamel',(.84,.87,.86),.08,.37),
'wall':material('Wall ceramic',(.72,.78,.79),0,.72),
'mint':material('Jade pedestrian lane',(.10,.43,.29),0,.68),
'yellow':material('Safety amber',(.98,.45,.008),.17,.34),
'line':material('Lane marking', (1,.79,.17),0,.6),
'steel':material('Brushed aluminum',(.45,.53,.60),.65,.34),
'dark':material('Graphite steel',(.055,.085,.11),.35,.4),
'blue':material('Petrol blue enamel',(.025,.22,.36),.25,.33),
'copper':material('Copper winding',(.8,.31,.065),.7,.3),
'glass':material('Window blue',(.42,.72,.82),.1,.25,.18),
'screen':material('Display glass',(.025,.12,.16),.18,.27),
'cyan':material('Display signal',(.12,.85,.88),0,.4,1),
'green':material('Toolbox green',(.12,.30,.21),.13,.5),
'leaf':material('Leaves',(.19,.39,.09),0,.8),
'leaf2':material('Fresh leaves',(.33,.51,.12),0,.8),
'wood':material('Pallet birch',(.61,.40,.19),0,.8),
'skin':material('Warm skin',(.72,.41,.22),0,.6),
'shirt':material('Engineer blue',(.018,.30,.69),0,.5),
'pants':material('Work trousers',(.026,.09,.18),0,.75),
'light':material('Pendant light', (1,.9,.65),0,.3,2),
'red':material('Emergency stop',(.8,.025,.03),.1,.4),
'canvas':material('Opaque workshop canvas',(.13,.21,.19),0,.94),
'panel':material('Safety partition enamel',(.38,.44,.40),.08,.72),
'paper':material('Drawing paper',(.87,.82,.66),0,.86),
'ink':material('Technical blueprint',(.026,.15,.22),0,.76),
'book':material('Archive ochre',(.54,.26,.055),0,.8),
'fabric':material('Woven teal cloth',(.055,.31,.37),0,.96),
'yarn':material('Ivory cotton yarn',(.90,.87,.74),0,.98),
'yarn_blue':material('Indigo cotton yarn',(.035,.13,.22),0,.98)
}
CJK=bpy.data.fonts.load('/System/Library/Fonts/STHeiti Medium.ttc')
CURRENT='architecture'
def finish(o,name,mat):
    o.name=name;o.data.materials.append(M[mat]);o['module']=CURRENT
    return o
def box(name,p,s,mat,bevel=.025):
    bpy.ops.mesh.primitive_cube_add(size=1,location=p);o=bpy.context.object;o.scale=s
    bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    finish(o,name,mat)
    if bevel:
        m=o.modifiers.new('Soft manufactured edges','BEVEL');m.width=bevel;m.segments=2
        bpy.ops.object.modifier_apply(modifier=m.name)
        m=o.modifiers.new('Weighted normals','WEIGHTED_NORMAL');m.keep_sharp=True
        bpy.ops.object.modifier_apply(modifier=m.name)
    return o
def cyl(name,p,r,d,mat,axis='z',verts=32):
    bpy.ops.mesh.primitive_cylinder_add(vertices=verts,radius=r,depth=d,location=p)
    o=bpy.context.object
    if axis=='x':o.rotation_euler[1]=math.pi/2
    if axis=='y':o.rotation_euler[0]=math.pi/2
    finish(o,name,mat)
    for f in o.data.polygons:f.use_smooth=len(f.vertices)==4
    return o
def torus(name,p,r,t,mat,axis='z'):
    bpy.ops.mesh.primitive_torus_add(major_segments=48,minor_segments=8,location=p,major_radius=r,minor_radius=t)
    o=bpy.context.object
    if axis=='y':o.rotation_euler[0]=math.pi/2
    if axis=='x':o.rotation_euler[1]=math.pi/2
    finish(o,name,mat)
    for f in o.data.polygons:f.use_smooth=True
    return o
def ball(name,p,s,mat):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=16,ring_count=8,radius=1,location=p);o=bpy.context.object;o.scale=s
    finish(o,name,mat)
    for f in o.data.polygons:f.use_smooth=True
    return o
def pipe(name,pts,r,mat):
    c=bpy.data.curves.new(name,'CURVE');c.dimensions='3D';c.resolution_u=1;c.bevel_depth=r;c.bevel_resolution=2
    poly=c.splines.new('POLY');poly.points.add(len(pts)-1)
    for p,v in zip(poly.points,pts):p.co=(*v,1)
    o=bpy.data.objects.new(name,c);bpy.context.collection.objects.link(o);o.data.materials.append(M[mat]);o['module']=CURRENT
    bpy.context.view_layer.objects.active=o;o.select_set(True);bpy.ops.object.convert(target='MESH');o.select_set(False)
    return o
def textmesh(text,p,size,mat,rot=(0,0,0),name=None):
    c=bpy.data.curves.new('Engraving','FONT');c.body=text;c.size=size;c.extrude=.002;c.align_x='CENTER'
    if any(ord(ch)>0x3000 for ch in text):c.font=CJK
    o=bpy.data.objects.new(name or text,c);bpy.context.collection.objects.link(o);o.location=p;o.rotation_euler=rot
    o.data.materials.append(M[mat]);o['module']=CURRENT
    bpy.ops.object.select_all(action='DESELECT');o.select_set(True);bpy.context.view_layer.objects.active=o;bpy.ops.object.convert(target='MESH');o.select_set(False)
    return o
def pad(x,y,w,d,num):
    box('Workcell perimeter',(x,y,.025),(w,d,.035),'line',.015)
    box('Workcell concrete',(x,y,.05),(w-.16,d-.16,.025),'tile',.01)
    textmesh(num,(x-w/2+.4,y-d/2+.3,.072),.36,'dark')
def screen(x,y,z,w=.7,h=.55):
    box('Screen bezel',(x,y,z),(w,.09,h),'dark',.035)
    box('Cyan instrument screen',(x,y-.052,z),(w-.10,.01,h-.10),'screen',.006)
    for i in range(3):box('Display telemetry',(x-w*.13,y-.061,z+h*.2-i*h*.17),(w*.46,.012,.013),'cyan',0)
    for i in range(3):box('Display indicator',(x+w*.31,y-.064,z+h*.2-i*h*.17),(.025,.014,.025),'line',0)
def cabinet(x,y,z=0,w=.65,d=.6,h=1.1,mat='green'):
    box('Tool chest',(x,y,z+h/2),(w,d,h),mat,.04)
    for i in range(4):
        box('Drawer front',(x,y-d/2-.012,z+.15+i*h*.22),(w-.06,.025,h*.19),mat,.005)
        box('Drawer handle',(x,y-d/2-.04,z+.21+i*h*.22),(w*.5,.05,.025),'steel',.007)
    for xx in [-1,1]:
        for yy in [-1,1]:cyl('Casters',(x+xx*w*.36,y+yy*d*.35,z+.025),.065,.08,'dark','x',16)
def plant(x,y):
    box('Planter',(x,y,.29),(.5,.5,.57),'white',.025)
    box('Soil',(x,y,.58),(.43,.43,.02),'dark',0)
    for i in range(7):
        a=i*2.4;z=.85+(i%3)*.24;xx=x+math.sin(a)*.3;yy=y+math.cos(a)*.3
        pipe('Stem',[(x,y,.56),(xx,yy,z)],.018,'wood')
        o=ball('Leaf',(xx,yy,z),(.23,.10,.18),'leaf' if i%2 else 'leaf2');o.rotation_euler=(.2,a,a)
def pallet(x,y,z=0,w=1.6,d=1.2):
    for xx in [-.38,.38]:box('Pallet skids',(x+xx*w,y,z+.08),(.14,d,.16),'wood',.008)
    for i in range(5):box('Pallet boards',(x,y-d/2+(i+.5)*d/5,z+.2),(w,d/5-.025,.1),'wood',.006)
def small_motor(x,y,z=0,s=1):
    for xx in [-.35,.35]:box('Motor foot',(x+xx*s,y,z+.12*s),(.2*s,.72*s,.16*s),'steel',.01)
    cyl('Motor casing',(x,y,z+.47*s),.36*s,.78*s,'steel','x')
    for i in range(12):
        a=i*math.tau/12
        b=box('Cooling rib',(x,y+math.sin(a)*.36*s,z+.47*s+math.cos(a)*.36*s),(.7*s,.065*s,.055*s),'steel',.004);b.rotation_euler[0]=-a
    cyl('Motor face',(x-.43*s,y,z+.47*s),.38*s,.08*s,'steel','x')
    cyl('Output shaft',(x-.64*s,y,z+.47*s),.085*s,.35*s,'dark','x')
    box('Terminal enclosure',(x,y,z+.87*s),(.3*s,.28*s,.22*s),'steel',.015)

# Architectural shell: open dollhouse, two walls, glazed bays, bridge crane.
box('Foundation',(0,-3.5,-.32),(22,24,.6),'floor',.09)
for x in range(-10,11,2):
    for y in range(-14,9,2):box('Floor tile',(x,y-.5,-.004),(1.987,1.987,.024),'tile',0)
for x,w in [(-4.5,1.55),(3.0,1.6)]:
    box('Lane border',(x,-3.5,.012),(w+.15,23,.025),'line',0)
    box('Pedestrian lane',(x,-3.5,.028),(w,23,.023),'mint',0)
for y in [-13.6,-6.1,2.35]:
    box('Lane border',(0,y,.014),(20.8,1.4,.025),'line',0)
    box('Pedestrian lane',(0,y,.031),(20.8,1.23,.025),'mint',0)
for x,y in [(-4.5,-2.2),(-4.5,5.4),(3,-2.3),(3,5.3),(0,-6.1),(8,-6.1),(-4.5,-10.1),(3,-10.1),(0,-13.6),(8,-13.6)]:
    textmesh('→',(x,y,.05),.6,'white')
box('Rear wall',(0,8.3,2.6),(22,.25,5.2),'wall',.015)
box('West wall',(-10.85,-3.5,2.6),(.25,24,5.2),'wall',.015)
for z in [1.1,2.2,3.3,4.4]:
    box('Wall panel joint',(0,8.156,z),(21.6,.009,.016),'floor',0)
    box('Wall panel joint',(-10.71,-3.5,z),(.009,23.5,.016),'floor',0)
for x in [-10.5,-6.4,-2.2,2.2,6.4,10.5]:
    box('Steel column',(x,8.07,2.8),(.23,.3,5.7),'steel',.012)
    box('Column foot',(x,7.98,.15),(.52,.58,.3),'dark',.018)
    box('Roof connection',(x,8.02,5.35),(.55,.6,.47),'steel',.015)
for y in [-15,-11,-7,-3,1,5]:
    box('Steel column',(-10.59,y,2.8),(.3,.25,5.7),'steel',.015)
    box('Column foot',(-10.52,y,.15),(.55,.55,.3),'dark',.015)
box('Rear roof beam',(0,8.06,5.47),(22,.35,.35),'steel',.018)
box('West roof beam',(-10.55,-3.5,5.47),(.35,23.5,.35),'steel',.018)
for x in [-8.35,-4.25,.0]:
    box('Window frame',(x,8.08,3.55),(2.7,.15,1.55),'white',.02)
    box('Window glass',(x,7.99,3.55),(2.49,.035,1.34),'glass',.005)
    box('Window mullion',(x,7.955,3.55),(.07,.04,1.39),'white',0)
    box('Window mullion',(x,7.95,3.55),(2.5,.04,.06),'white',0)
for y in [-13,-9,-5, -1,3,6.1]:
    box('Side window frame',(-10.67,y,3.42),(.14,2.5,1.45),'white',.01)
    box('Side window glass',(-10.58,y,3.42),(.03,2.3,1.25),'glass',.005)
    box('Side window mullion',(-10.56,y,3.42),(.04,.06,1.3),'white',0)
box('Roller shutter frame',(4.4,8.04,1.95),(2.6,.3,3.8),'steel',.02)
box('Shutter slats',(4.4,7.86,1.95),(2.28,.07,3.5),'floor',.008)
for z in range(15):box('Shutter seam',(4.4,7.809,.25+z*.22),(2.27,.015,.025),'steel',0)
textmesh('MOTOR LAB  /  01',(1.3,7.82,4.7),.31,'dark',(math.pi/2,0,0))
for x in [-8,-4,0,4,8]:
    pipe('Pendant wire',[(x,6.9,5.5),(x,6.9,4.52)],.015,'dark')
    bpy.ops.mesh.primitive_cone_add(vertices=24,radius1=.22,radius2=.095,depth=.18,location=(x,6.9,4.42));finish(bpy.context.object,'Pendant shade','dark')
    cyl('Lamp diffuser',(x,6.9,4.325),.18,.02,'light')
def ibeam(name,p,length,axis='x'):
    x,y,z=p
    for dz in [-.28,.28]:box(name+' flange',(x,y,z+dz),(length,.4,.12) if axis=='x' else (.4,length,.12),'yellow',.015)
    box(name+' web',p,(length,.12,.48) if axis=='x' else (.12,length,.48),'yellow',.008)
ibeam('Bridge crane', (0,5.9,5.53),20.8)
ibeam('Crane runway',(-10,-3.5,5.53),22.8,'y')
for x in [-10,10]:
    box('Crane end carriage',(x,5.9,5.54),(.46,.75,.92),'yellow',.035)
    for z in [5.25,5.8]:
        for y in [5.66,6.14]:cyl('Crane bolt',(x+.24,y,z),.045,.035,'dark','x',12)
box('Hoist trolley',(-2.6,5.9,5.2),(.78,.74,.3),'dark',.03)
box('Hoist block',(-2.6,5.9,4.66),(.57,.44,.62),'yellow',.07)
for x in [-2.73,-2.47]:pipe('Wire rope',[(x,5.9,4.3),(x,5.9,3.8)],.023,'dark')
torus('Hook eye',(-2.6,5.9,3.75),.105,.04,'steel','y')
pipe('Crane hook',[(-2.6,5.9,3.7),(-2.72,5.9,3.52),(-2.65,5.9,3.36),(-2.49,5.9,3.38),(-2.43,5.9,3.49)],.06,'dark')

# 01 / New products: cutaway prototype with exposed rotor and exploded bearing shield.
CURRENT='products';pad(-1.2,-.25,4.8,3.7,'01')
# A layered exhibition skid makes the prototype read as a product under development.
box('Prototype lower skid',(-1.2,-.20,.19),(4.10,3.05,.26),'dark',.085)
box('Prototype enamel plinth',(-1.2,-.20,.38),(4.02,2.97,.24),'blue',.065)
box('Machined mounting deck',(-1.2,-.20,.535),(3.91,2.85,.09),'steel',.028)
for xx in [-3.01,.61]:
    for yy in [-1.43,1.03]:
        box('Amber plinth corner',(xx,yy,.59),(.28,.20,.024),'yellow',.008)
        cyl('Skid leveling foot',(xx,yy,.085),.13,.14,'dark')
for yy in [-1.7,1.3]:box('Inset plinth trim',(-1.2,yy,.38),(3.51,.016,.032),'cyan',.003)
cx,cy,cz=-1.65,.10,1.69
for xx in [cx-.63,cx+.63]:
    for yy in [-.36,.69]:
        box('Prototype mounting saddle',(xx,yy,.75),(.38,.42,.34),'blue',.025)
        box('Saddle machined face',(xx,yy,.588),(.50,.53,.055),'steel',.012)
        cyl('Saddle anchor washer',(xx,yy-.15,.94),.077,.025,'steel')
        cyl('Saddle anchor bolt',(xx,yy-.15,.967),.050,.052,'dark','z',6)
# The upper-right quadrant is physically removed from the shell and laminations.
# This reveals real copper conductors and the rotor rather than an empty housing.
def prototype_tube(name,outer,inner,y0,y1,mat):
    count=64;angles=[math.radians(110)+i*math.radians(275)/count for i in range(count+1)]
    points=[];quads=[];n=count+1
    for r,y in [(outer,y0),(outer,y1),(inner,y0),(inner,y1)]:
        for a in angles:points.append((cx+math.sin(a)*r,y,cz+math.cos(a)*r))
    for i in range(count):
        for aa,bb in [(0,n),(2*n,3*n),(0,2*n),(n,3*n)]:quads.append((aa+i,aa+i+1,bb+i+1,bb+i))
    quads.extend([(0,n,3*n,2*n),(n-1,2*n-1,4*n-1,3*n-1)])
    me=bpy.data.meshes.new(name);me.from_pydata(points,[],quads);me.update()
    o=bpy.data.objects.new(name,me);bpy.context.collection.objects.link(o);finish(o,name,mat)
    import bmesh
    bm=bmesh.new();bm.from_mesh(me);bmesh.ops.recalc_face_normals(bm,faces=bm.faces);bm.to_mesh(me);bm.free()
    for f in me.polygons:f.use_smooth=f.index<4*count and f.index%4<2
    return o
prototype_tube('Cutaway cast housing',.91,.80,-.61,.93,'blue')
for yy in [-.59+i*.093 for i in range(17)]:prototype_tube('Stator lamination stack',.80,.635,yy,yy+.063,'steel')
for i in range(32):
    a=i*math.tau/32
    if math.radians(25)<a<math.radians(110):continue
    fin=box('Cast cooling fin',(cx+math.sin(a)*.95,cy+.06,cz+math.cos(a)*.95),(.055,1.56,.14),'blue',.008);fin.rotation_euler[1]=a
# Deliberate amber cut edges highlight the section boundary.
for a in [math.radians(25),math.radians(110)]:
    pipe('Cutaway edge accent',[(cx+math.sin(a)*.905,-.61,cz+math.cos(a)*.905),(cx+math.sin(a)*.905,.93,cz+math.cos(a)*.905)],.018,'yellow')
for i in range(24):
    a=i*math.tau/24
    # Slot conductors and folded end windings stay exposed in the cutaway.
    r=.68;x=cx+math.sin(a)*r;z=cz+math.cos(a)*r
    pipe('Copper slot conductor',[(x,-.63,z),(x,.87,z)],.036,'copper')
    for yy in [-.68,.92]:
        hairpin=box('Insulated copper end winding',(x,yy,z),(.083,.20,.17),'copper',.023);hairpin.rotation_euler[1]=a
        pipe('Winding insulation band',[(cx+math.sin(a)*.74,yy-.025,cz+math.cos(a)*.74),(cx+math.sin(a)*.62,yy-.025,cz+math.cos(a)*.62)],.012,'paper')
# A complete central rotor, visible from the cutaway and the open front shield.
cyl('Prototype rotor core',(cx,.05,cz),.435,1.61,'dark','y',48)
for i in range(28):
    a=i*math.tau/28
    pipe('Skewed rotor conductor',[(cx+math.sin(a)*.438,-.74,cz+math.cos(a)*.438),(cx+math.sin(a+.12)*.438,.84,cz+math.cos(a+.12)*.438)],.022,'steel')
for yy in [-.78,.89]:
    cyl('Rotor end ring',(cx,yy,cz),.452,.095,'copper','y',48)
    cyl('Rotor end disk',(cx,yy-.056,cz),.388,.037,'steel','y',48)
    for i in range(8):
        a=i*math.tau/8
        cyl('Rotor balancing hole',(cx+math.sin(a)*.30,yy-.08,cz+math.cos(a)*.30),.032,.018,'dark','y',12)
# Rear cover, cooling fan grille, and a keyed shaft through the exploded front bearing.
cyl('Rear bearing cover',(cx,1.015,cz),.88,.12,'blue','y',48)
for radius in [.28,.44,.60,.74]:torus('Rear fan grille',(cx,1.085,cz),radius,.018,'dark','y')
for i in range(8):
    a=i*math.tau/8
    pipe('Fan grille radial bar',[(cx+math.sin(a)*.21,1.095,cz+math.cos(a)*.21),(cx+math.sin(a)*.79,1.095,cz+math.cos(a)*.79)],.016,'steel')
# The detached end shield floats on guide studs, a readable exploded-assembly cue.
for yy in [-.69,-1.28]:
    torus('Machined shield rim',(cx,yy,cz),.88,.064,'steel','y')
    for i in range(8):
        a=i*math.tau/8
        cyl('Shield flange fastener',(cx+math.sin(a)*.875,yy-.075,cz+math.cos(a)*.875),.038,.048,'dark','y',6)
for a in [math.radians(140),math.radians(220)]:
    xx=cx+math.sin(a)*.875;zz=cz+math.cos(a)*.875
    cyl('Exploded assembly guide stud',(xx,-.975,zz),.025,.63,'steel','y',16)
for i in range(3):
    a=math.radians(60)+i*math.tau/3
    pipe('Bearing shield spoke',[(cx+math.sin(a)*.25,-1.28,cz+math.cos(a)*.25),(cx+math.sin(a)*.80,-1.28,cz+math.cos(a)*.80)],.046,'blue')
cyl('Bearing outer race',(cx,-1.28,cz),.26,.18,'steel','y',48)
cyl('Bearing dark seal',(cx,-1.378,cz),.202,.021,'dark','y',48)
torus('Bearing polished inner race',(cx,-1.394,cz),.137,.027,'steel','y')
cyl('Machined output shaft',(cx,-1.26,cz),.116,1.26,'steel','y',48)
cyl('Shaft end face',(cx,-1.898,cz),.10,.012,'dark','y',32)
box('Shaft key',(cx,-1.65,cz+.111),(.052,.31,.038),'dark',.006)
# Terminal box, lid screws, lifting eye, and a routed sensor lead.
box('Terminal enclosure',(cx,.42,2.70),(.63,.59,.35),'blue',.038)
box('Machined terminal lid',(cx,.42,2.891),(.69,.64,.055),'steel',.018)
for xx in [cx-.25,cx+.25]:
    for yy in [.18,.66]:cyl('Terminal lid screw',(xx,yy,2.929),.025,.022,'dark','z',6)
cyl('Sensor connector',(cx+.363,.42,2.72),.064,.15,'dark','x',16)
pipe('Prototype sensor lead',[(cx+.44,.42,2.72),(cx+.61,.43,2.69),(cx+.82,.57,2.24),(cx+.88,.78,.75),(.29,.84,.61)],.024,'dark')
torus('Prototype lifting eye',(cx-.46,.24,2.57),.105,.028,'steel','y')
box('Motor revision plate',(cx,-.62,2.39),(.43,.025,.16),'paper',.009)
textmesh('REV.02',(cx,-.64,2.36),.073,'dark',(math.pi/2,0,0))
# Identity panel and sample components are part of the same selectable station.
box('Prototype identity panel',(-1.54,-1.709,.385),(2.67,.039,.25),'white',.016)
textmesh('NP-01  /  ENGINEERING SAMPLE',(-1.54,-1.734,.355),.107,'blue',(math.pi/2,0,0))
box('Prototype ID chip',(.30,-1.73,.385),(.52,.036,.25),'yellow',.015)
textmesh('01',(.30,-1.754,.334),.145,'dark',(math.pi/2,0,0))
cabinet(.25,-.79,z=.58,w=.90,d=.67,h=.47,mat='white')
box('Sample parts tray',(.25,-.79,1.08),(.95,.72,.047),'dark',.018)
cyl('Companion rotor sample',(.24,-.88,1.27),.14,.48,'copper','x')
cyl('Companion rotor spindle',(.24,-.88,1.27),.039,.67,'steel','x',16)
for xx in [.02,.46]:box('Sample V block',(xx,-.88,1.15),(.11,.29,.13),'blue',.008)
torus('Bearing sample',(.22,-.57,1.29),.123,.035,'steel','y')
# A larger, legible development board stands to the right of the prototype.
box('Development board foot',(.52,.78,.62),(.64,.52,.10),'dark',.023)
box('Development board post',(.52,.78,1.31),(.10,.10,1.36),'steel',.012)
box('Development board frame',(.52,.78,2.12),(.98,.11,1.18),'dark',.035)
box('Development board face',(.52,.713,2.12),(.88,.02,1.07),'screen',.019)
textmesh('新品研发',(.52,.693,2.45),.155,'white',(math.pi/2,0,0))
textmesh('NP-01 / REV.02',(.52,.691,2.27),.084,'cyan',(math.pi/2,0,0))
for i,txt in enumerate(['立项','样机','验证']):
    zz=2.08-i*.19
    box('Milestone row',(.52,.69,zz),(.74,.012,.16),'blue' if i==1 else 'screen',.005)
    cyl('Milestone state',(.24,.672,zz),.031,.014,'yellow' if i==1 else 'steel','y',12)
    textmesh(txt,(.52,.667,zz-.04),.103,'white',(math.pi/2,0,0))

# 02 / Design knowledge: engineering reference library and blueprint desk.
CURRENT='knowledge';pad(-7.15,5.15,5.05,3.25,'02')
x,y=-7.25,6.05
box('Reference bookshelf back',(x,y+.27,1.57),(3.8,.11,2.92),'green',.025)
for xx in [-1.85,0,1.85]:box('Bookcase uprights',(x+xx,y,1.57),(.10,.66,2.92),'wood',.012)
for zz in [.18,.98,1.78,2.58,3.01]:box('Reference shelf',(x,y,zz),(3.8,.7,.10),'wood',.012)
for row,z in enumerate([.24,1.04,1.84]):
    for i in range(17):
        bx=x-1.68+i*.20;h=.52+random.random()*.16;mat=['blue','white','book','green'][i%4]
        box('Bound engineering handbook',(bx,y-.03,z+h/2),(.155,.46,h),mat,.008)
        box('Handbook spine label',(bx,y-.269,z+h*.64),(.115,.018,.12),'paper',.002)
        for zz in [z+.06,z+h-.065]:box('Book spine band',(bx,y-.274,zz),(.12,.013,.015),'yellow',0)
textmesh('设计知识库',(x,y-.36,2.77),.24,'paper',(math.pi/2,0,0))
box('Blueprint reading desk',(-7.15,4.55,1.14),(3.8,1.28,.15),'wood',.025)
for xx in [-8.78,-5.52]:
    for yy in [4.06,5.02]:box('Reading desk leg',(xx,yy,.57),(.11,.11,1.1),'dark',.014)
box('Drawing mat',(-6.6,4.50,1.224),(1.69,.91,.015),'ink',.01)
for i in range(8):box('Blueprint grid',(-7.36+i*.22,4.5,1.237),(.008,.85,.003),'glass',0)
for i in range(5):box('Blueprint grid',(-6.6,4.10+i*.2,1.237),(1.57,.008,.003),'glass',0)
for radius in [.22,.32]:torus('Printed motor section',(-6.62,4.52,1.244),radius,.009,'white')
pipe('Blueprint axes',[(-7.15,4.52,1.25),(-6.1,4.52,1.25)],.006,'white')
box('Open handbook spine',(-8.3,4.45,1.24),(.06,.6,.055),'book',.005)
for dx in [-.23,.23]:
    o=box('Open reference pages',(-8.3+dx,4.45,1.28),(.43,.57,.06),'paper',.014);o.rotation_euler[1]=-.10 if dx<0 else .10
    for i in range(6):box('Printed handbook lines',(-8.3+dx,4.23+i*.073,1.318),(.31,.012,.004),'green',0)
pipe('Reading lamp arm',[(-5.7,4.9,1.22),(-5.7,4.9,1.94),(-6.12,4.9,2.13)],.035,'dark')
box('Reading lamp',(-6.17,4.85,2.13),(.41,.30,.095),'green',.04)
box('Lamp diffuser',(-6.17,4.85,2.073),(.33,.22,.013),'light',.015)
box('Reference stool',(-7.2,3.92,.64),(.52,.48,.11),'green',.06)
for xx in [-7.38,-7.02]:box('Stool leg',(xx,3.92,.32),(.06,.32,.6),'dark',.01)
cabinet(-9.36,4.75,w=.55,d=.67,h=1.05,mat='white')
for i in range(3):cyl('Rolled blueprints',(-9.36+i*.09-.09,4.75,1.36),.038,.5,'paper')

# 03 / Design toolbox: CAD, calculation and engineering tools.
CURRENT='toolbox';pad(7,5,5.25,3.65,'03')
box('Design console desktop',(6.7,4.85,1.17),(3.75,1.37,.16),'white',.025)
for xx in [5.21,8.18]:cabinet(xx,4.85,w=.63,d=1.0,h=1.07,mat='blue')
for xx in [5.95,7.41]:
    box('Monitor foot',(xx,5.12,1.28),(.46,.35,.045),'dark',.012)
    box('Monitor arm',(xx,5.17,1.66),(.085,.07,.7),'steel',.012)
    screen(xx,5.16,2.02,1.3,.91)
# Replace telemetry on these displays with a motor cross-section and a graph.
for radius in [.21,.31]:torus('CAD section diagram',(5.95,5.097,2.02),radius,.012,'cyan','y')
for i in range(12):
    a=i*math.tau/12
    pipe('CAD stator slot',[(5.95+math.sin(a)*.23,5.08,2.02+math.cos(a)*.23),(5.95+math.sin(a)*.29,5.08,2.02+math.cos(a)*.29)],.007,'yellow')
pipe('Performance calculation plot',[(6.9+i*.038,5.088,1.88+.24*math.sin(i*.14)) for i in range(27)],.014,'cyan')
box('Design keyboard',(6.62,4.5,1.283),(.92,.29,.035),'dark',.015)
for r in range(3):
    for c in range(10):box('Keyboard key',(6.23+c*.085,4.41+r*.075,1.304),(.061,.048,.011),'steel',.003)
box('Drawing tablet',(7.68,4.51,1.28),(.72,.48,.035),'blue',.02)
pipe('Tablet stylus',[(7.61,4.43,1.31),(7.85,4.62,1.31)],.014,'yellow')
box('Tools pegboard',(9.1,5.05,1.61),(.12,2.15,2.9),'blue',.02)
for yy in range(8):
    for zz in range(10):cyl('Tool wall mounting holes',(9.17,4.2+yy*.24,.49+zz*.24),.017,.015,'dark','x',8)
for yy in [4.38,4.91,5.44]:
    pipe('Precision spanner',[(9.20,yy,1.5),(9.20,yy,2.2)],.035,'yellow')
    torus('Precision spanner head',(9.20,yy,2.25),.085,.028,'yellow','x')
pipe('Hanging caliper',[(9.20,5.95,1.16),(9.20,5.95,2.2)],.034,'steel')
for z in [1.77,2.11]:box('Caliper jaw',(9.21,5.84,z),(.08,.29,.045),'steel',.005)
box('Desktop calculator',(5.45,4.38,1.3),(.42,.54,.1),'green',.025)
screen(5.45,4.10,1.36,.28,.18)
box('Calculation reference board',(6.75,6.41,1.96),(3.55,.12,1.85),'green',.025)
textmesh('设计工具箱',(6.75,6.338,2.59),.27,'paper',(math.pi/2,0,0))
textmesh('DESIGN  /  CALCULATE  /  VERIFY',(6.75,6.336,2.3),.12,'white',(math.pi/2,0,0))
for i,txt in enumerate(['INPUT','MODEL','CHECK']):
    box('Workflow tile',(5.74+i*1.01,6.326,1.73),(.81,.035,.47),'blue',.025)
    textmesh(txt,(5.74+i*1.01,6.299,1.70),.11,'white',(math.pi/2,0,0))

# Reserved cells: opaque safety enclosures and curtains.
def closed_area(x,y,w,d,h,kind):
    pad(x,y,w+.38,d+.38,'')
    for xx in [x-w/2,x+w/2]:
        for yy in [y-d/2,y+d/2]:
            box('Enclosure frame post',(xx,yy,h/2),(.09,.09,h+.13),'steel',.008)
            box('Frame stabilizer',(xx,yy,.10),(.33,.32,.15),'dark',.015)
    if kind=='curtain':
        # Folded solid surfaces on all four sides; no alpha transparency.
        for edge in range(4):
            length=w if edge<2 else d;segments=100;vs=[];fs=[]
            for i in range(segments+1):
                t=i/segments;fold=math.sin(t*math.pi*32)*.046
                if edge<2:xx=x-w/2+t*w;yy=y+(-1 if edge==0 else 1)*(d/2+fold)
                else:xx=x+(-1 if edge==2 else 1)*(w/2+fold);yy=y-d/2+t*d
                vs.extend([(xx,yy,.11),(xx,yy,h-.05)])
            for i in range(segments):fs.append((2*i,2*i+2,2*i+3,2*i+1))
            me=bpy.data.meshes.new('Curtain pleats');me.from_pydata(vs,[],fs);me.update()
            o=bpy.data.objects.new('Opaque curtain',me);bpy.context.collection.objects.link(o);finish(o,'Opaque curtain','canvas')
            bpy.ops.object.select_all(action='DESELECT');o.select_set(True);bpy.context.view_layer.objects.active=o
            mod=o.modifiers.new('Double sided fabric thickness','SOLIDIFY');mod.thickness=.02;bpy.ops.object.modifier_apply(modifier=mod.name)
        roof=box('Opaque curtain canopy',(x,y,h-.01),(w+.10,d+.10,.075),'canvas',.025)
        for i in range(12):torus('Curtain hanger',(x-w/2+.14+i*(w-.28)/11,y-d/2,h-.08),.053,.012,'steel','y')
    else:
        for yy in [y-d/2,y+d/2]:
            box('Opaque safety partition',(x,yy,h/2),(w,.09,h-.12),'panel',.025)
            for i in range(17):box('Partition vertical rib',(x-w/2+.13+i*(w-.26)/16,yy-.055,h/2),(.04,.05,h-.17),'steel',.006)
        for xx in [x-w/2,x+w/2]:box('Opaque side partition',(xx,y,h/2),(.09,d,h-.12),'panel',.025)
        roof=box('Opaque safety enclosure roof',(x,y,h-.005),(w+.08,d+.08,.08),'panel',.025)
        box('Sealed access door',(x+.71,y-d/2-.075,h*.46),(.78,.065,h*.83),'panel',.018)
        box('Locked door handle',(x+.99,y-d/2-.13,1.06),(.06,.065,.25),'dark',.009)
    roof['sealed_roof']=True
    for yy in [y-d/2,y+d/2]:box('Top perimeter rail',(x,yy,h+.06),(w+.16,.11,.11),'steel',.012)
    for xx in [x-w/2,x+w/2]:box('Top perimeter rail',(xx,y,h+.06),(.11,d+.16,.11),'steel',.012)
    # Front sign is physically attached, readable even if web labels are hidden.
    box('Coming soon plaque',(x,y-d/2-.13,h*.65),(2.07,.07,.77),'paper',.04)
    textmesh('敬请期待',(x,y-d/2-.172,h*.65+.055),.32,'dark',(math.pi/2,0,0))
    textmesh('COMING SOON',(x,y-d/2-.174,h*.65-.18),.135,'green',(math.pi/2,0,0))
    # An actual rail and striped barrier signal there is no entrance yet.
    for xx in [x-w*.38,x+w*.38]:
        box('Barrier foot',(xx,y-d/2-.42,.095),(.35,.35,.14),'dark',.03)
        cyl('Barrier post',(xx,y-d/2-.42,.56),.04,.92,'yellow')
    box('Barrier rail',(x,y-d/2-.42,.9),(w*.81,.095,.18),'yellow',.008)
    for i in range(12):
        o=box('Hazard stripe',(x-w*.37+i*w*.067,y-d/2-.474,.9),(.09,.008,.19),'dark',0);o.rotation_euler[1]=-.37
# 05 / Motor manufacturing data and decision platform: an open command center.
CURRENT='decision';pad(.3,5.25,3.78,3.08,'05')
# Dark display wall with a full Chinese identity and diagrammatic demo screens.
box('Decision center display wall',(-.12,6.35,1.68),(2.78,.18,2.97),'blue',.045)
for xx in [-1.33,1.09]:
    box('Display wall support',(xx,6.38,.19),(.30,.52,.28),'dark',.02)
box('Decision center fascia',(-.12,6.239,2.94),(2.62,.04,.34),'dark',.017)
textmesh('电机智造数据与决策平台',(-.12,6.21,2.897),.19,'white',(math.pi/2,0,0))
for xx,ww in [(-.78,1.19),(.54,1.18)]:
    box('Dashboard bezel',(xx,6.224,2.08),(ww,.075,1.22),'dark',.025)
    box('Dashboard glass',(xx,6.178,2.08),(ww-.09,.016,1.11),'screen',.008)
# Connected process nodes show production data moving from station to station.
textmesh('PRODUCTION',(-.78,6.16,2.47),.084,'cyan',(math.pi/2,0,0))
for r in range(2):
    for c in range(3):
        xx=-1.13+c*.35;zz=2.20-r*.35
        box('Manufacturing data node',(xx,6.146,zz),(.21,.02,.15),'blue',.015)
        box('Data node indicator',(xx,6.13,zz+.025),(.11,.014,.02),'cyan',.002)
        if c<2:pipe('Production data connection',[(xx+.12,6.148,zz),(xx+.22,6.148,zz)],.013,'cyan')
pipe('Production flow return',[(-.40,6.148,2.2),(-.26,6.148,2.2),(-.26,6.148,1.85),(-.39,6.148,1.85)],.013,'yellow')
# An illustrative trend and a comparison plot, without fabricated live KPI values.
textmesh('ANALYTICS',(.54,6.16,2.47),.084,'cyan',(math.pi/2,0,0))
for zz in [2.12,2.23,2.34]:box('Trend grid',(.55,6.155,zz),(.96,.01,.005),'steel',0)
pipe('Decision trend line',[(.09+i*.039,6.139,2.12+.045*math.sin(i*.7)+i*.006) for i in range(24)],.012,'cyan')
for i,h in enumerate([.16,.24,.20,.31,.27,.36]):
    box('Comparative chart bar',(.15+i*.155,6.14,1.71+h/2),(.084,.025,h),'yellow' if i==3 else 'cyan',.004)
textmesh('DATA  /  INSIGHT  /  DECISION',(-.12,6.231,1.20),.106,'white',(math.pi/2,0,0))
# Server rack with vented drawers and connected status indicators.
box('Data server cabinet',(1.64,5.68,1.16),(.64,.91,2.15),'dark',.043)
box('Server front surround',(1.64,5.208,1.22),(.57,.04,1.87),'steel',.018)
for i in range(6):
    zz=.47+i*.264
    box('Server drawer',(1.64,5.178,zz),(.49,.045,.217),'blue',.008)
    for j in range(5):box('Server cooling vent',(1.55,5.149,zz-.068+j*.03),(.24,.012,.009),'dark',0)
    cyl('Server status indicator',(1.815,5.143,zz+.023),.017,.012,'cyan','y',12)
textmesh('DATA',(1.64,5.143,2.055),.12,'white',(math.pi/2,0,0))
pipe('Console data cable',[(1.6,5.63,.11),(1.4,4.62,.11),(.93,4.63,.11),(.93,4.63,.95)],.025,'dark')
# Decision desk, physical console keys, and small dashboard displays.
box('Decision console top',(-.12,4.62,1.16),(2.69,.96,.16),'white',.045)
for xx in [-1.19,.95]:
    box('Console pedestal',(xx,4.72,.61),(.35,.72,1.07),'blue',.028)
    box('Pedestal foot',(xx,4.69,.12),(.47,.83,.13),'dark',.012)
box('Decision console apron',(-.12,4.15,.92),(2.43,.065,.34),'blue',.023)
textmesh('数据与决策',(-.12,4.108,.874),.177,'white',(math.pi/2,0,0))
for xx in [-.67,.46]:
    box('Operator monitor foot',(xx,4.80,1.272),(.35,.29,.04),'dark',.01)
    box('Operator monitor stem',(xx,4.84,1.46),(.059,.06,.37),'steel',.006)
    screen(xx,4.85,1.65,.82,.55)
    box('Operator keyboard',(xx,4.37,1.266),(.59,.22,.035),'dark',.01)
    for row in range(2):
        for key in range(7):box('Console keyboard key',(xx-.24+key*.079,4.32+row*.083,1.289),(.052,.048,.009),'steel',.002)
box('Desk control pad',(.99,4.35,1.282),(.22,.28,.03),'screen',.009)
# Operator seat stays behind the visitor stop, inside the navigation obstacle.
cyl('Operator chair pedestal',(-.17,3.77,.30),.055,.53,'steel')
cyl('Operator chair base',(-.17,3.77,.13),.28,.065,'dark',verts=24)
box('Operator seat',(-.17,3.77,.59),(.53,.48,.13),'blue',.06)
box('Operator chair back',(-.17,3.55,.93),(.51,.09,.58),'blue',.06)
for xx in [-.51,.17]:box('Chair armrest',(xx,3.75,.84),(.058,.39,.05),'dark',.018)


# 04 / Winding workbench and copper coil fixture.
CURRENT='winding';pad(6.7,-3.75,5.4,3.6,'04')
box('Winding table',(6.3,-3.7,1.18),(3.8,1.5,.18),'white',.025)
for x in [4.68,7.92]:
    for y in [-4.26,-3.14]:box('Table leg',(x,y,.59),(.13,.13,1.15),'steel',.014)
box('Table shelf',(6.3,-3.7,.36),(3.55,1.34,.08),'steel',.01)
for x in [5.1,6.25,7.4]:pallet(x,-3.7,.42,.84,.7)
cyl('Stator support',(6.5,-3.62,1.44),.7,.3,'blue')
torus('Stator fixture',(6.5,-3.62,2.02),.56,.13,'steel','y')
for i in range(24):
    a=i*math.tau/24
    o=box('Winding copper loop',(6.5+math.cos(a)*.48,-3.67,2.02+math.sin(a)*.48),(.09,.42,.18),'copper',.03);o.rotation_euler[1]=math.pi/2-a
# Bench winding jig: spindle, copper bobbin and manual handwheel.
box('Winding jig base',(5.16,-3.75,1.34),(1.31,.91,.12),'blue',.025)
for xx in [4.68,5.66]:
    box('Winder bearing stand',(xx,-3.75,1.66),(.16,.58,.58),'white',.03)
cyl('Winder spindle',(5.17,-3.75,1.86),.066,1.65,'steel','x')
cyl('Copper bobbin winding',(5.17,-3.75,1.86),.30,.58,'copper','x')
for xx in [4.85,5.49]:cyl('Bobbin flange',(xx,-3.75,1.86),.36,.058,'dark','x')
for i in range(12):torus('Wound copper turns',(4.91+i*.046,-3.75,1.86),.302,.008,'yellow','x')
torus('Winding handwheel',(5.99,-3.75,1.86),.24,.035,'dark','x')
pipe('Wheel spoke',[(5.99,-3.97,1.86),(5.99,-3.53,1.86)],.018,'steel')
cyl('Wheel handle',(6.07,-3.54,1.86),.04,.17,'yellow','x')
pipe('Copper feed wire',[(7.52,-3.75,1.65),(7.19,-3.48,1.95),(6.91,-3.56,2.12)],.012,'copper')
for x in [7.5,7.85]:
    cyl('Wire spool',(x,-3.76,1.54),.16,.41,'copper')
    for z in [1.32,1.76]:cyl('Spool flange',(x,-3.76,z),.2,.06,'dark')
box('Pegboard',(8.96,-3.65,1.34),(.16,1.7,2.65),'green',.02)
for yy in range(7):
    for zz in range(9):cyl('Pegboard holes',(9.05,-4.34+yy*.23,.38+zz*.23),.018,.015,'dark','x',8)
for yy in [-4.08,-3.62,-3.16]:
    pipe('Hanging spanner',[(9.09,yy,1.12),(9.09,yy,1.85)],.035,'yellow')
    torus('Spanner head',(9.09,yy,1.89),.09,.033,'yellow','x')
cabinet(8.62,-2.63,w=.65,d=.58,h=.95)
box('Winding reference header',(6.58,-2.92,2.77),(2.96,.085,.47),'green',.025)
textmesh('绕组工作台',(6.58,-2.972,2.74),.25,'paper',(math.pi/2,0,0))
for xx in [5.2,7.96]:box('Winding header support',(xx,-2.91,2.01),(.065,.065,1.45),'steel',.012)



# 06 / Electromagnetic design: magnetic cross-section and simulation workstation.
CURRENT='electromagnetic';pad(-.8,-10.6,5.35,3.85,'06')
box('Electromagnetic bench deck',(-.8,-10.6,1.16),(4.85,2.68,.16),'white',.045)
for xx in [-2.91,1.31]:
    box('Electromagnetic bench pedestal',(xx,-10.6,.61),(.42,2.36,1.07),'blue',.03)
    box('Bench leveling plinth',(xx,-10.6,.12),(.55,2.48,.14),'dark',.02)
box('Electromagnetic front fascia',(-.8,-11.951,.94),(4.38,.07,.34),'blue',.024)
textmesh('电磁设计工作台',(-.8,-11.999,.89),.25,'white',(math.pi/2,0,0))
# Freestanding radial model: steel stator, copper slots and alternating N/S magnets.
mx,my,mz=-1.93,-10.7,2.17
box('Magnetic model base',(mx,my,1.33),(1.98,1.50,.18),'dark',.035)
for xx in [mx-.63,mx+.63]:box('Magnetic model saddle',(xx,my,1.53),(.24,.53,.36),'blue',.025)
for yy in [my-.16,my+.16]:torus('Laminated stator ring',(mx,yy,mz),.82,.075,'steel','y')
for i in range(16):
    a=i*math.tau/16
    xx=mx+math.sin(a)*.71;zz=mz+math.cos(a)*.71
    tooth=box('Radial stator tooth',(xx,my,zz),(.19,.40,.25),'steel',.01);tooth.rotation_euler[1]=a
    for yy in [my-.245,my+.245]:
        coil=box('Stator slot copper',(xx,yy,zz),(.12,.09,.20),'copper',.018);coil.rotation_euler[1]=a
cyl('Magnetic rotor core',(mx,my,mz),.40,.42,'dark','y',48)
for i in range(8):
    a=i*math.tau/8;mat='red' if i%2==0 else 'shirt'
    xx=mx+math.sin(a)*.42;zz=mz+math.cos(a)*.42
    pole=box('Rotor N pole' if i%2==0 else 'Rotor S pole',(xx,my-.045,zz),(.22,.42,.11),mat,.015);pole.rotation_euler[1]=a
cyl('Rotor demonstrator spindle',(mx,my-.18,mz),.081,.89,'steel','y')
# Diagrammatic flux loops float just ahead of the magnetic section.
for side in [-1,1]:
    for r in [.43,.57,.72]:
        pts=[]
        for i in range(65):
            a=i*math.tau/64
            pts.append((mx+side*(.08+r*.72*(1-math.cos(a))),my-.35,mz+math.sin(a)*r))
        pipe('Magnetic flux illustration',pts,.012,'cyan')
for xx,txt,mat in [(mx-.65,'N','red'),(mx+.65,'S','shirt')]:
    box('Pole legend badge',(xx,my-.47,1.41),(.26,.05,.19),mat,.012)
    textmesh(txt,(xx,my-.501,1.37),.12,'white',(math.pi/2,0,0))
# Tall simulation display on the right, with a motor mesh and a torque plot.
box('EM display foot',(.48,-9.86,1.28),(.67,.52,.08),'dark',.018)
box('EM monitor stand',(.48,-9.83,1.88),(.11,.10,1.19),'steel',.015)
box('EM simulation monitor',(.48,-9.84,2.35),(1.91,.13,1.32),'dark',.04)
box('EM simulation glass',(.48,-9.915,2.35),(1.78,.02,1.18),'screen',.012)
textmesh('FLUX / FEM',(.48,-9.935,2.79),.105,'cyan',(math.pi/2,0,0))
for r in [.21,.31,.40]:torus('Simulation field contour',(.08,-9.942,2.28),r,.012,'cyan','y')
for i in range(16):
    a=i*math.tau/16
    pipe('Finite element radial grid',[(.08+math.sin(a)*.18,-9.95,2.28+math.cos(a)*.18),(.08+math.sin(a)*.41,-9.95,2.28+math.cos(a)*.41)],.005,'steel')
for i in range(8):
    a=i*math.tau/8
    o=box('Simulation pole map',(.08+math.sin(a)*.25,-9.962,2.28+math.cos(a)*.25),(.086,.012,.06),'red' if i%2==0 else 'shirt',.004);o.rotation_euler[1]=a
for z in [2.11,2.30,2.49]:box('Performance grid',(.98,-9.944,z),(.58,.012,.006),'steel',0)
pipe('Electromagnetic waveform',[(.70+i*.025,-9.96,2.30+.17*math.sin(i*.31)) for i in range(23)],.012,'yellow')
textmesh('B / T',(.98,-9.96,1.99),.09,'white',(math.pi/2,0,0))
box('EM control keyboard',(.46,-10.74,1.267),(1.22,.40,.04),'dark',.018)
for row in range(3):
    for i in range(11):box('EM keyboard key',(-.06+i*.102,-10.87+row*.119,1.295),(.075,.075,.013),'steel',.003)
box('EM trackpad',(1.30,-10.78,1.272),(.32,.42,.04),'blue',.017)
# Material coupons and a small parameter tablet distinguish this from the winding jig.
box('Magnetic material sample tray',(.54,-11.44,1.27),(1.62,.48,.045),'dark',.015)
for i,mat in enumerate(['steel','red','copper']):
    box('Magnetic material coupon',(.05+i*.49,-11.43,1.36),(.34,.29,.13),mat,.015)
box('EM station identity',(-.8,-9.08,3.18),(4.05,.10,.37),'blue',.025)
textmesh('电磁设计  /  ELECTROMAGNETICS',(-.8,-9.142,3.13),.19,'white',(math.pi/2,0,0))
for xx in [-2.7,1.1]:box('EM identity post',(xx,-9.10,2.15),(.065,.065,1.88),'steel',.01)

# 07 / Direct-drive selection: hollow torque motor, compact sample and selection terminal.
CURRENT='direct-drive';pad(6.7,-10.6,5.0,3.88,'07')
box('Direct drive display plinth',(6.7,-10.6,.21),(4.53,2.72,.29),'dark',.05)
box('Selection bench cabinet',(6.7,-10.6,.60),(4.44,2.62,.56),'green',.035)
box('Selection worktop',(6.7,-10.6,.94),(4.65,2.80,.14),'white',.035)
box('Direct drive identity fascia',(6.7,-11.932,.62),(4.16,.06,.36),'blue',.025)
textmesh('直驱电机选型工作台',(6.7,-11.973,.56),.25,'white',(math.pi/2,0,0))
for xx in [4.73,8.67]:
    for yy in [-11.66,-9.54]:
        cyl('Selection bench leveling foot',(xx,yy,.12),.12,.18,'steel')
# A true annulus keeps the central bore open through the complete assembly.
def annulus(name,p,outer,inner,depth,mat,axis='y'):
    count=64;verts=[];faces=[];x,y,z=p
    for r,t in [(outer,-depth/2),(outer,depth/2),(inner,-depth/2),(inner,depth/2)]:
        for i in range(count):
            a=i*math.tau/count
            verts.append((x+math.cos(a)*r,y+t,z+math.sin(a)*r) if axis=='y' else (x+math.cos(a)*r,y+math.sin(a)*r,z+t))
    for i in range(count):
        j=(i+1)%count
        for aa,bb in [(0,count),(2*count,3*count),(0,2*count),(count,3*count)]:faces.append((aa+i,aa+j,bb+j,bb+i))
    me=bpy.data.meshes.new(name);me.from_pydata(verts,[],faces);me.update()
    o=bpy.data.objects.new(name,me);bpy.context.collection.objects.link(o);finish(o,name,mat)
    import bmesh
    bm=bmesh.new();bm.from_mesh(me);bmesh.ops.recalc_face_normals(bm,faces=bm.faces);bm.to_mesh(me);bm.free()
    for face in me.polygons:face.use_smooth=face.index%4<2
    return o
dx,dy,dz=5.65,-10.55,2.08
box('Torque motor demonstration base',(dx,dy,1.10),(2.23,1.75,.17),'blue',.035)
for xx in [dx-.67,dx+.67]:
    box('Torque motor support saddle',(xx,dy,1.32),(.24,.95,.43),'steel',.025)
    for yy in [dy-.35,dy+.35]:cyl('Saddle fixing bolt',(xx,yy,1.551),.045,.04,'dark','z',6)
annulus('Hollow torque motor housing',(dx,dy,dz),1.02,.84,.64,'blue')
for yy in [dy-.35,dy+.35]:
    annulus('Machined outer mounting flange',(dx,yy,dz),1.055,.82,.065,'steel')
    for i in range(16):
        a=i*math.tau/16
        cyl('Flange socket bolt',(dx+math.cos(a)*.948,yy-.041,dz+math.sin(a)*.948),.034,.022,'dark','y',6)
for i in range(9):annulus('Torque motor lamination stack',(dx,dy-.27+i*.067,dz),.84,.75,.043,'steel')
for i in range(24):
    a=i*math.tau/24
    for yy in [dy-.37,dy+.37]:
        coil=box('Exposed torque motor winding',(dx+math.sin(a)*.755,yy,dz+math.cos(a)*.755),(.105,.17,.15),'copper',.022);coil.rotation_euler[1]=a
annulus('Hollow inner rotor',(dx,dy-.04,dz),.675,.455,.65,'dark')
annulus('Rotor mounting face',(dx,dy-.405,dz),.68,.445,.075,'steel')
torus('Through bore edge',(dx,dy-.451,dz),.45,.015,'blue','y')
for i in range(12):
    a=i*math.tau/12
    cyl('Rotor face fastener',(dx+math.cos(a)*.57,dy-.454,dz+math.sin(a)*.57),.025,.018,'dark','y',6)
box('Torque motor connector',(dx+1.005,dy,2.19),(.14,.24,.23),'dark',.018)
pipe('Torque motor signal cable',[(dx+1.08,dy,2.19),(dx+1.20,dy+.26,1.70),(dx+1.13,dy+.42,1.03),(7.20,-9.79,1.03),(7.70,-9.69,1.08)],.024,'dark')
box('Hollow motor sample plate',(dx,dy-.89,1.13),(1.42,.035,.17),'paper',.012)
textmesh('DD / HOLLOW SHAFT',(dx,dy-.915,1.10),.092,'blue',(math.pi/2,0,0))
# A lower, disk-shaped sample makes size and mounting comparisons tangible.
sx,sy=7.92,-11.10
box('Compact motor display mat',(sx,sy,1.035),(1.50,1.30,.055),'dark',.025)
annulus('Compact direct-drive housing',(sx,sy,1.23),.54,.17,.32,'blue','z')
annulus('Compact motor top flange',(sx,sy,1.425),.56,.17,.07,'steel','z')
annulus('Compact rotary mounting disk',(sx,sy,1.485),.42,.17,.05,'dark','z')
for i in range(12):
    a=i*math.tau/12
    cyl('Compact flange bolt',(sx+math.cos(a)*.48,sy+math.sin(a)*.48,1.473),.023,.025,'dark','z',6)
for i in range(8):
    a=i*math.tau/8
    cyl('Rotary face mounting socket',(sx+math.cos(a)*.32,sy+math.sin(a)*.32,1.519),.021,.012,'steel','z',16)
box('Compact sample plate',(sx,-11.77,1.08),(1.30,.035,.15),'paper',.009)
textmesh('DD / COMPACT',(sx,-11.795,1.05),.092,'blue',(math.pi/2,0,0))
# Selection screen shows illustrative model comparisons, not live catalog values.
box('Selection monitor foot',(7.97,-9.69,1.05),(.61,.47,.08),'dark',.018)
box('Selection monitor column',(7.97,-9.65,1.58),(.09,.09,1.05),'steel',.012)
box('Selection terminal bezel',(7.97,-9.66,2.24),(1.60,.12,1.26),'dark',.035)
box('Selection terminal display',(7.97,-9.733,2.24),(1.47,.02,1.12),'screen',.012)
textmesh('选型对比',(7.97,-9.751,2.61),.17,'white',(math.pi/2,0,0))
for i,(code,w) in enumerate([('A',.47),('B',.64),('C',.36)]):
    zz=2.39-i*.23
    box('Candidate model card',(7.97,-9.753,zz),(1.28,.014,.18),'blue' if i==1 else 'screen',.009)
    textmesh(code,(7.45,-9.767,zz-.04),.10,'yellow' if i==1 else 'white',(math.pi/2,0,0))
    box('Candidate comparison bar',(7.71+w/2,-9.772,zz),(w,.01,.055),'cyan' if i==1 else 'steel',.004)
textmesh('T / n / SIZE',(7.97,-9.763,1.79),.10,'cyan',(math.pi/2,0,0))
box('Selection keyboard',(7.95,-10.24,1.04),(1.17,.37,.04),'dark',.016)
for row in range(3):
    for i in range(10):box('Selection keyboard key',(7.46+i*.106,-10.36+row*.11,1.067),(.077,.069,.012),'steel',.002)
box('Selection parameter board',(6.70,-9.10,3.30),(4.35,.10,.37),'green',.025)
textmesh('直驱电机选型工作台',(6.70,-9.163,3.255),.26,'paper',(math.pi/2,0,0))
for xx in [4.64,8.76]:box('Selection header support',(xx,-9.12,2.18),(.06,.06,2.10),'steel',.01)
textmesh('LOAD  /  COMPARE  /  SELECT',(6.70,-9.168,3.155),.085,'white',(math.pi/2,0,0))

# 08 / Textile process studio: open loom, visible warp, cloth roll and process terminal.
CURRENT='textile';pad(-7.32,-10.6,4.55,3.72,'08')
box('Textile equipment plinth',(-7.32,-10.6,.17),(4.40,3.18,.22),'dark',.035)
box('Textile cell deck',(-7.32,-10.6,.30),(4.34,3.12,.09),'white',.025)
tx=-7.96
# Two side frames expose the textile path between them.
for xx in [tx-1.25,tx+1.25]:
    box('Loom leveling foot',(xx,-10.55,.42),(.42,2.62,.18),'dark',.022)
    box('Loom side housing',(xx,-10.55,.91),(.34,2.46,.87),'white',.045)
    box('Loom side service cover',(xx,-11.79,.92),(.28,.04,.57),'blue',.018)
    for yy in [-9.48,-11.40]:
        box('Loom upright',(xx,yy,1.66),(.13,.14,1.45),'steel',.012)
        cyl('Roller bearing cap',(xx,yy,1.40),.16,.11,'blue','x',24)
    box('Upper loom side rail',(xx,-10.43,2.37),(.16,2.15,.13),'blue',.018)
box('Loom upper bridge',(tx,-9.45,2.43),(2.65,.16,.18),'blue',.02)
box('Loom lower crossmember',(tx,-10.30,.68),(2.50,.18,.20),'steel',.015)
# Rear warp beam and front cloth take-up roller have exposed end flanges.
for yy,zz,rr,mat in [(-9.60,1.42,.33,'yarn'),(-11.54,1.13,.35,'fabric')]:
    cyl('Warp yarn beam' if mat=='yarn' else 'Fabric take-up roll',(tx,yy,zz),rr,2.18,mat,'x',48)
    cyl('Loom roller spindle',(tx,yy,zz),.065,2.91,'steel','x')
    for xx in [tx-1.12,tx+1.12]:
        cyl('Roller end flange',(xx,yy,zz),rr+.055,.065,'blue','x')
        torus('Roller concentric rim',(xx,yy,zz),rr-.055,.014,'steel','x')
# Two heddle frames, a fine reed, and alternating visible warp threads.
for yy,zz in [(-10.12,1.94),(-10.43,1.80)]:
    for z in [zz-.29,zz+.29]:box('Heddle frame bar',(tx,yy,z),(2.18,.055,.055),'steel',.008)
    for xx in [tx-1.07,tx+1.07]:box('Heddle frame side',(xx,yy,zz),(.045,.055,.60),'steel',.006)
for i in range(36):
    xx=tx-1.02+i*2.04/35
    mat='yarn_blue' if i%9 in [0,1] else 'yarn'
    pipe('Threaded warp yarn',[(xx,-9.60,1.76),(xx,-10.12,2.02 if i%2 else 1.83),(xx,-10.43,1.72 if i%2 else 1.91),(xx,-10.81,1.55)],.009,mat)
    box('Reed dent',(xx,-10.72,1.75),(.009,.025,.43),'steel',0)
box('Reed top beam',(tx,-10.72,1.98),(2.24,.08,.07),'blue',.009)
box('Reed lower beam',(tx,-10.72,1.51),(2.24,.08,.07),'steel',.008)
# The continuous cloth sheet bends over the take-up roll; stripes reveal its weave.
cloth_path=[(-10.81,1.55),(-11.15,1.53)]+[(-11.54-.37*math.sin(i*math.pi/16),1.13+.37*math.cos(i*math.pi/16)) for i in range(13)]
verts=[(xx,yy,zz) for yy,zz in cloth_path for xx in [tx-1.04,tx+1.04]]
faces=[(2*i+2,2*i+3,2*i+1,2*i) for i in range(len(cloth_path)-1)]
mesh=bpy.data.meshes.new('Woven fabric sheet');mesh.from_pydata(verts,[],faces);mesh.update()
cloth=bpy.data.objects.new('Woven fabric sheet',mesh);bpy.context.collection.objects.link(cloth);finish(cloth,'Woven fabric sheet','fabric')
solid=cloth.modifiers.new('Cloth thickness','SOLIDIFY');solid.thickness=.012
bpy.context.view_layer.objects.active=cloth;cloth.select_set(True);bpy.ops.object.modifier_apply(modifier=solid.name);cloth.select_set(False)
for i in range(15):
    xx=tx-.97+i*1.94/14
    pipe('Fabric warp stripe',[(xx,yy-.006,zz+.011) for yy,zz in cloth_path],.006,'yarn')
for i in range(9):
    t=i/8;yy=-10.84-.67*t;zz=1.559-.06*t
    pipe('Fabric weft stripe',[(tx-1.035,yy,zz),(tx+1.035,yy,zz)],.005,'yarn')
for yy,zz in cloth_path[3::2]:
    pipe('Woven weft around take-up roll',[(tx-1.035,yy-.009,zz+.008),(tx+1.035,yy-.009,zz+.008)],.005,'yarn')
# Side drive, visible handwheel and physical controls.
box('Loom drive cover',(-6.61,-10.54,1.13),(.22,.79,.63),'blue',.035)
torus('Loom handwheel',(-6.46,-10.54,1.14),.25,.033,'dark','x')
for a in [0,math.tau/3,math.tau*2/3]:
    pipe('Handwheel spoke',[(-6.46,-10.54,1.14),(-6.46,-10.54+math.cos(a)*.23,1.14+math.sin(a)*.23)],.018,'steel')
box('Loom front fascia',(tx,-11.86,.61),(2.56,.07,.24),'blue',.02)
textmesh('织造  /  WEAVING',(tx,-11.906,.566),.14,'white',(math.pi/2,0,0))
# Compact creel: two shelves of cotton cones with top guide eyelets.
cx=-5.82
box('Yarn creel base',(cx,-9.66,.42),(.86,.71,.16),'blue',.025)
for xx in [cx-.37,cx+.37]:box('Creel upright',(xx,-9.56,1.47),(.055,.055,2.14),'steel',.006)
for zz in [1.08,1.82]:
    box('Creel spool shelf',(cx,-9.65,zz),(.89,.49,.055),'white',.01)
    for j,xx in enumerate([cx-.22,cx+.22]):
        cyl('Yarn cone spindle',(xx,-9.67,zz+.29),.028,.58,'steel')
        cyl('Yarn cone foot',(xx,-9.67,zz+.06),.17,.05,'dark')
        bpy.ops.mesh.primitive_cone_add(vertices=32,radius1=.15,radius2=.075,depth=.43,location=(xx,-9.67,zz+.29))
        finish(bpy.context.object,'Cotton cone package','yarn' if j==0 else 'yarn_blue')
        for k in range(7):torus('Cone yarn turns',(xx,-9.67,zz+.10+k*.05),.144-k*.0087,.004,'yarn' if j==0 else 'yarn_blue')
box('Creel guide rail',(cx,-9.56,2.58),(.87,.065,.065),'steel',.006)
for xx in [cx-.22,cx+.22]:
    torus('Thread guide eye',(xx,-9.66,2.64),.046,.012,'steel','y')
    pipe('Creel yarn guide',[(xx,-9.67,2.33),(xx,-9.66,2.64),(xx-.15,-9.45,2.64)],.007,'yarn')
# A dedicated process terminal displays the three illustrative stages.
box('Textile console foot',(-5.81,-11.32,.43),(.84,.75,.16),'dark',.024)
box('Textile console pedestal',(-5.81,-11.25,.98),(.48,.48,1.02),'blue',.035)
box('Textile control desk',(-5.81,-11.36,1.49),(.99,.72,.12),'white',.027)
box('Textile display stem',(-5.81,-11.14,1.81),(.07,.07,.61),'steel',.009)
box('Process HMI bezel',(-5.81,-11.16,2.07),(1.00,.12,.88),'dark',.028)
box('Process HMI screen',(-5.81,-11.233,2.07),(.89,.02,.77),'screen',.01)
textmesh('工艺流程',(-5.81,-11.25,2.30),.125,'white',(math.pi/2,0,0))
for i,label in enumerate(['经纱','织造','卷取']):
    zz=2.13-i*.15
    cyl('Process stage indicator',(-6.13,-11.262,zz),.022,.012,'cyan' if i==1 else 'steel','y',12)
    textmesh(label,(-5.88,-11.264,zz-.036),.083,'cyan' if i==1 else 'white',(math.pi/2,0,0))
    box('Process recipe bar',(-5.55,-11.266,zz),(.19,.012,.033),'cyan' if i==1 else 'steel',.003)
box('HMI touch controls',(-5.89,-11.48,1.56),(.56,.24,.025),'screen',.008)
for i in range(3):box('Touch key',(-6.06+i*.16,-11.48,1.577),(.11,.14,.01),'cyan',.004)
cyl('Emergency stop collar',(-5.45,-11.48,1.565),.078,.04,'yellow')
cyl('Emergency stop button',(-5.45,-11.48,1.61),.052,.06,'red')
# Full name on a physical overhead sign, with clear front visitor space.
for xx in [-9.39,-5.25]:box('Textile identity post',(xx,-9.06,1.75),(.06,.06,2.84),'steel',.008)
box('Textile system header',(-7.32,-9.06,3.18),(4.28,.11,.40),'blue',.025)
textmesh('纺织装备工艺交互系统',(-7.32,-9.128,3.15),.24,'white',(math.pi/2,0,0))
textmesh('TEXTILE  /  PROCESS  /  INTERACTION',(-7.32,-9.13,3.04),.078,'yarn',(math.pi/2,0,0))

# Reserved cells remain sealed until future modules are commissioned.
CURRENT='future_west';closed_area(-7.32,-4.17,4.18,3.1,2.32,'partition')

CURRENT='architecture'
for x,y in [(-10,-7.3),(-10,7.5),(10.1,7.3),(10,-5.9),(1.2,-7.6),(-10,-14.3),(10,-14.3)]:plant(x,y)
textmesh('MOTOR  /  WORKSHOP',(0,-15.513,-.36),.29,'dark',(math.pi/2,0,0))

# Join static geometry per station/material. Keep semantic roots for raycasting.
groups=defaultdict(list)
for o in list(bpy.context.scene.objects):
    if o.type=='MESH':groups[(o.get('module','architecture'),o.data.materials[0].name)].append(o)
roots={}
for (module,mat),objects in groups.items():
    if module not in roots:
        root=bpy.data.objects.new('station_'+module,None);bpy.context.collection.objects.link(root);root['module']=module;roots[module]=root
        root['availability']='coming_soon' if module.startswith('future_') else 'open'
        root['purpose']={'products':'剖切电机样机、转子端盖与研发看板','knowledge':'资料书架与图纸阅读台','toolbox':'双屏设计终端与工具墙','winding':'绕线夹具与铜线卷盘','decision':'数据大屏、决策控制台与服务器机柜','electromagnetic':'磁极剖面、磁力线示意与电磁仿真终端','future_west':'封闭安全隔离墙与顶盖','direct-drive':'中空环形直驱电机、盘式样机与选型终端','textile':'织机与布卷、经纱及纱筒架、工艺触控台'}.get(module,'车间基础设施')
    bpy.ops.object.select_all(action='DESELECT')
    for o in objects:o.select_set(True)
    bpy.context.view_layer.objects.active=objects[0];bpy.ops.object.join();o=bpy.context.object;o.name=module+'__'+mat.replace(' ','_');o.parent=roots[module]
    o['module']=module

# Engineer with separate rigid limb pivots for light-weight web animation.
CURRENT='engineer'
engineer=bpy.data.objects.new('Engineer',None);bpy.context.collection.objects.link(engineer)
def pivot(name,p):
    o=bpy.data.objects.new(name,None);bpy.context.collection.objects.link(o);o.location=p;o.parent=engineer;return o
def child(o,parent):
    bpy.context.view_layer.update();world=o.matrix_world.copy();o.parent=parent;o.matrix_world=world;return o
body=pivot('Body',(0,0,0))
child(box('Jacket',(0,0,1.16),(.52,.34,.58),'shirt',.1),body)
child(box('Jacket zipper',(0,-.18,1.22),(.021,.015,.44),'yellow',.003),body)
child(box('Belt',(0,0,.92),(.48,.36,.08),'dark',.02),body)
child(cyl('Neck',(0,0,1.51),.105,.19,'skin'),body)
child(ball('Head',(0,0,1.69),(.205,.19,.245),'skin'),body)
child(ball('Safety helmet',(0,.005,1.855),(.244,.221,.14),'yellow'),body)
child(box('Helmet brim',(0,-.067,1.815),(.51,.49,.046),'yellow',.065),body)
for xx in [-.069,.069]:child(ball('Eyes',(xx,-.183,1.708),(.018,.009,.023),'dark'),body)
child(ball('Nose',(0,-.199,1.66),(.035,.04,.04),'skin'),body)
for sign,label in [(-1,'Left'),(1,'Right')]:
    p=pivot(label+'Leg',(sign*.14,0,.91))
    child(box(label+'Trouser',(sign*.14,0,.55),(.23,.28,.69),'pants',.065),p)
    child(box(label+'Boot',(sign*.14,-.062,.14),(.255,.39,.20),'dark',.06),p)
    a=pivot(label+'Arm',(sign*.32,0,1.43))
    child(box(label+'Sleeve',(sign*.34,0,1.27),(.20,.28,.36),'shirt',.07),a)
    child(box(label+'Forearm',(sign*.35,-.015,1.02),(.145,.17,.32),'skin',.05),a)
    child(ball(label+'Hand',(sign*.35,-.025,.86),(.095,.093,.11),'skin'),a)
    if sign==1:child(box('Engineer tablet',(.39,-.055,.73),(.1,.37,.43),'dark',.025),a)
# Export engineer at origin, workshop separately without rendering extras.
bpy.ops.object.select_all(action='DESELECT');engineer.select_set(True)
for o in engineer.children_recursive:o.select_set(True)
bpy.ops.export_scene.gltf(filepath=os.path.join(WEB,'engineer.glb'),export_format='GLB',use_selection=True,export_extras=True)
engineer.location=(3,-13.6,.065)
bpy.ops.object.select_all(action='DESELECT')
for root in roots.values():
    root.select_set(True)
    for o in root.children_recursive:o.select_set(True)
bpy.ops.export_scene.gltf(filepath=os.path.join(WEB,'workshop.glb'),export_format='GLB',use_selection=True,export_extras=True)

# Studio lighting / editable camera / final reference render.
def area(name,p,energy,size,color):
    d=bpy.data.lights.new(name,'AREA');d.energy=energy;d.shape='DISK';d.size=size;d.color=color
    o=bpy.data.objects.new(name,d);bpy.context.collection.objects.link(o);o.location=p;o.rotation_euler=(Vector((0,0,0))-o.location).to_track_quat('-Z','Y').to_euler()
area('Large softbox',(0,-13,18),2800,13,(1,.93,.83))
area('Skylight',(-7,-3.5,16),2400,12,(.78,.90,1))
area('Rim light',(8,9,14),2200,9,(1,1,1))
bpy.ops.object.camera_add(location=(25,-35.5,27));cam=bpy.context.object;cam.name='Isometric workshop';cam.rotation_euler=(Vector((0,-3.5,1.5))-cam.location).to_track_quat('-Z','Y').to_euler();cam.data.type='ORTHO';cam.data.ortho_scale=37
scene=bpy.context.scene;scene.camera=cam
scene.world.color=(.55,.65,.7);scene.world.use_nodes=True;next(n for n in scene.world.node_tree.nodes if n.type=='BACKGROUND').inputs[0].default_value=(.65,.78,.82,1);next(n for n in scene.world.node_tree.nodes if n.type=='BACKGROUND').inputs[1].default_value=.55
scene.render.engine='CYCLES';scene.cycles.samples=48;scene.cycles.use_denoising=True
scene.render.resolution_x=1600;scene.render.resolution_y=1200;scene.render.resolution_percentage=100
scene.view_settings.view_transform='AgX';scene.view_settings.look='AgX - Medium High Contrast';scene.view_settings.exposure=.35;scene.render.image_settings.file_format='PNG';scene.render.film_transparent=False
scene.render.filepath=os.path.join(ROOT,'workshop-preview.png')
scene['README']='Original interactive motor workshop. Static module roots match website modules.ts. Engineer limb pivots drive procedural walk cycle. Rebuild with build_workshop.py.'
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(ROOT,'Motor_Workshop.blend'))
print('WORKSHOP_EXPORTED',len(bpy.data.objects),'objects')
if '--render' in __import__('sys').argv:bpy.ops.render.render(write_still=True)
if '--detail' in __import__('sys').argv:
    # Render a product-only close-up without changing the saved overview camera.
    for module,root in roots.items():
        if module!='products':
            for o in root.children_recursive:o.hide_render=True
    for o in engineer.children_recursive:o.hide_render=True
    cam.location=(6,-10,6.5);cam.rotation_euler=(Vector((-1.2,-.1,1.4))-cam.location).to_track_quat('-Z','Y').to_euler();cam.data.ortho_scale=6.7
    scene.render.resolution_x=1400;scene.render.resolution_y=1100
    scene.render.filepath=os.path.join(ROOT,'new-products-detail.png');bpy.ops.render.render(write_still=True)

if '--decision-detail' in __import__('sys').argv:
    for module,root in roots.items():
        for o in root.children_recursive:o.hide_render=module!='decision'
    for o in engineer.children_recursive:o.hide_render=True
    cam.location=(6,-4,6.5);cam.rotation_euler=(Vector((.3,5.05,1.55))-cam.location).to_track_quat('-Z','Y').to_euler();cam.data.ortho_scale=6.7
    scene.render.resolution_x=1400;scene.render.resolution_y=1100
    scene.render.filepath=os.path.join(ROOT,'decision-platform-detail.png');bpy.ops.render.render(write_still=True)

if '--em-detail' in __import__('sys').argv:
    for module,root in roots.items():
        for o in root.children_recursive:o.hide_render=module!='electromagnetic'
    for o in engineer.children_recursive:o.hide_render=True
    cam.location=(5,-19,6.5);cam.rotation_euler=(Vector((-.8,-10.6,1.7))-cam.location).to_track_quat('-Z','Y').to_euler();cam.data.ortho_scale=6.8
    scene.render.resolution_x=1400;scene.render.resolution_y=1100
    scene.render.filepath=os.path.join(ROOT,'electromagnetic-detail.png');bpy.ops.render.render(write_still=True)

if '--direct-drive-detail' in __import__('sys').argv:
    for module,root in roots.items():
        for o in root.children_recursive:o.hide_render=module!='direct-drive'
    for o in engineer.children_recursive:o.hide_render=True
    cam.location=(12,-19,7);cam.rotation_euler=(Vector((6.7,-10.6,1.72))-cam.location).to_track_quat('-Z','Y').to_euler();cam.data.ortho_scale=6.8
    scene.render.resolution_x=1400;scene.render.resolution_y=1100
    scene.render.filepath=os.path.join(ROOT,'direct-drive-detail.png');bpy.ops.render.render(write_still=True)

if '--textile-detail' in __import__('sys').argv:
    for module,root in roots.items():
        for o in root.children_recursive:o.hide_render=module!='textile'
    for o in engineer.children_recursive:o.hide_render=True
    cam.location=(-1.4,-19.5,7.1);cam.rotation_euler=(Vector((-7.32,-10.6,1.72))-cam.location).to_track_quat('-Z','Y').to_euler();cam.data.ortho_scale=7.6
    scene.render.resolution_x=1400;scene.render.resolution_y=1100
    scene.render.filepath=os.path.join(ROOT,'textile-detail.png');bpy.ops.render.render(write_still=True)
