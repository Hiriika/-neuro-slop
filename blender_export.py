"""Rebuild editable Blender assets using the same mesh data as the game."""
import bpy, sys, json, base64, math
import numpy as np
from mathutils import Matrix, Vector
from pathlib import Path

src, out = [Path(p) for p in sys.argv[sys.argv.index('--')+1:]]
out.mkdir(exist_ok=True,parents=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.preferences.filepaths.save_version=0
scene=bpy.context.scene
scene.unit_settings.system='METRIC'
scene.world=bpy.data.worlds.new('Studio • midnight')
scene.world.color=(.095,.105,.139)
scene.render.resolution_x=1440
scene.render.resolution_y=900
scene.render.resolution_percentage=100
scene.render.engine='CYCLES'
scene.cycles.samples=6
scene.cycles.use_denoising=True
cv=Matrix.Rotation(math.pi/2,4,'X')

def decode(x,fmt='<f4'):
    return np.frombuffer(base64.b64decode(x),dtype=fmt)

def make_material(m,i,k):
    n=m['name']
    mat=bpy.data.materials.new(n)
    mat.use_nodes=True
    tree=mat.node_tree
    bs=tree.nodes.get('Principled BSDF')
    inputs=bs.inputs
    alpha=.5 if n=='Tinted windows' else 1
    rgb=(*m['rgb'],alpha)
    mat.diffuse_color=rgb
    inputs['Base Color'].default_value=rgb
    inputs['Alpha'].default_value=alpha
    inputs['Roughness'].default_value=.22 if n in ('Body paint','Tinted windows','Piano black') else .45
    if n=='Body paint':
        inputs['Coat Weight'].default_value=.68
        inputs['Coat Roughness'].default_value=.14
        inputs['Metallic'].default_value=.28
    if n in ('Polished metal','Steel','Brushed aluminium','Forged alloy','Mirror glass'):
        inputs['Metallic'].default_value=.87
        inputs['Roughness'].default_value=.19
    if m['flat'] and n!='Mirror glass':
        inputs['Emission Color'].default_value=rgb
        inputs['Emission Strength'].default_value=1.6 if 'LED' in n else .53
    if m.get('image'):
        file=src/('texture_%s_%s.png'%(i,k))
        file.write_bytes(base64.b64decode(m['image']))
        im=bpy.data.images.load(str(file))
        im.pack()
        im.name=n+' • packed'
        tex=tree.nodes.new('ShaderNodeTexImage')
        tex.image=im
        tex.location=(-490,120)
        link=tree.links.new
        link(tex.outputs['Color'],inputs['Base Color'])
        link(tex.outputs['Alpha'],inputs['Alpha'])
        if m['flat']:link(tex.outputs['Color'],inputs['Emission Color'])
    return mat

def import_model(i,interior_only=False):
    asset=json.loads((src/('vehicle%d.json'%i)).read_text(encoding='utf8'))
    label='APEX 67 • Cockpit' if interior_only else asset['nodes'][0]['name']
    coll=bpy.data.collections.new(label)
    scene.collection.children.link(coll)
    materials={}
    made={}
    for ix,d in enumerate(asset['nodes']):
        parent=made.get(d['parent'])
        if interior_only and not parent and not d['name'].startswith('Cockpit'):continue
        geo=None
        name=d['name']
        if 'mat' in d:
            k=d['mat']
            m=asset['mats'][k]
            if k not in materials:materials[k]=make_material(m,i,k)
            name=name or m['name']
            geo=bpy.data.meshes.new(name)
            points=decode(d['position']).reshape(-1,3)
            faces=decode(d['tris'],'<u4').reshape(-1,3)
            geo.from_pydata(points.tolist(),[],faces.tolist())
            geo.update()
            geo.transform(cv)
            geo.materials.append(materials[k])
            tex=decode(d['uv']).reshape(-1,2)
            coords=(tex[faces.ravel()]*np.array(m.get('repeat',[1,1]),dtype='f')).astype('f')
            geo.uv_layers.new(name='Surface').data.foreach_set('uv',coords.ravel())
            normal=decode(d['normal']).reshape(-1,3)[:,[0,2,1]].copy()
            normal[:,1]*=-1
            geo.polygons.foreach_set('use_smooth',np.ones(len(faces),dtype=bool))
            geo.normals_split_custom_set_from_vertices(normal.tolist())
        obj=bpy.data.objects.new(name,geo)
        coll.objects.link(obj)
        made[ix]=obj
        if geo is None:obj.empty_display_size=.06
        obj.parent=parent
        local=Matrix(np.asarray(d['matrix']).reshape((4,4)).T)
        obj.matrix_basis=cv@local@cv.inverted()
    bpy.ops.object.select_all(action='DESELECT')
    for obj in made.values():obj.select_set(True)
    bpy.context.view_layer.objects.active=next(iter(made.values()))
    bpy.context.view_layer.update()
    bpy.ops.export_scene.gltf(filepath=str(out/('Cockpit 67.glb' if interior_only else label+'.glb')),export_format='GLB',use_selection=True,export_yup=True,export_cameras=False,export_lights=False)
    return next(iter(made.values()))

def studio(cockpit):
    collection=bpy.data.collections.new('Studio • lights and camera')
    scene.collection.children.link(collection)
    focus=(0,0,.68) if cockpit else (0,0,.56)
    if not cockpit:
        geo=bpy.data.meshes.new('Graphite floor')
        geo.from_pydata([(-100,-100,-.001),(100,-100,-.001),(100,100,-.001),(-100,100,-.001)],[],[(0,1,2,3)])
        floor=bpy.data.objects.new('Reflection plane',geo)
        collection.objects.link(floor)
        mat=bpy.data.materials.new('Studio slate')
        mat.use_nodes=True
        mat.node_tree.nodes.get('Principled BSDF').inputs['Base Color'].default_value=(.014,.016,.027,1)
        mat.node_tree.nodes.get('Principled BSDF').inputs['Roughness'].default_value=.31
        geo.materials.append(mat)
    rig=[((-3,2,5),710,4),((1,-3,4),830,3),((4,2,2),370,2),((-.1,.1,1.12),1.25,.48)] if cockpit else [
        ((-6,5,7),1100,5),((6,6,6),1400,6),((0,-6,5),1800,5),((-3,-3,6),1250,4),((7,-2,4),950,4)]
    for pos,strength,size in rig:
        light=bpy.data.lights.new('Softbox','AREA')
        light.energy=strength
        light.shape='DISK'
        light.size=size
        ob=bpy.data.objects.new('Softbox',light)
        collection.objects.link(ob)
        ob.location=pos
        ob.rotation_euler=(Vector(focus)-Vector(pos)).to_track_quat('-Z','Y').to_euler()
    data=bpy.data.cameras.new('Driver' if cockpit else 'Vortex GT')
    cam=bpy.data.objects.new(data.name,data)
    collection.objects.link(cam)
    cam.location=(-.309,-.356,.987) if cockpit else (4.5,17,7.6)
    data.lens=15.8 if cockpit else 40
    data.clip_start=.01
    cam.rotation_euler=(Vector((-.211,.621,.819) if cockpit else focus)-cam.location).to_track_quat('-Z','Y').to_euler()
    scene.camera=cam
    bpy.ops.object.select_all(action='DESELECT')
    for screen in bpy.data.screens:
        for area in screen.areas:
            if area.type=='VIEW_3D':
                space=area.spaces.active
                space.overlay.show_overlays=False
                space.shading.color_type='MATERIAL'
                space.shading.show_cavity=True
                space.region_3d.view_distance=2.4 if cockpit else 15
                space.region_3d.view_location=focus
                space.region_3d.view_rotation=cam.rotation_euler.to_quaternion()
                if cockpit:space.region_3d.view_perspective='CAMERA'
    bpy.ops.file.pack_all()
    name='Cockpit 67' if cockpit else 'APEX 67'
    bpy.ops.wm.save_as_mainfile(filepath=str(out/(name+'.blend')),compress=True)
    print(name, len(bpy.data.objects), sum(len(m.polygons) for m in bpy.data.meshes))

import_model(0,True)
studio(True)
for obj in list(bpy.data.objects):bpy.data.objects.remove(obj,do_unlink=True)
for col in list(bpy.data.collections):bpy.data.collections.remove(col)
bpy.ops.outliner.orphans_purge(do_recursive=True)
for i in range(4):
    car=import_model(i)
    car.location.x=(i-1.5)*3.54
    car.rotation_euler.z=-.42
studio(False)
for path in out.glob('*.blend'):
    bpy.ops.wm.open_mainfile(filepath=str(path))
    assert len(bpy.data.meshes)>40 and all(img.packed_file for img in bpy.data.images if img.source=='FILE')
    print('Reopened',path.name,len(bpy.data.meshes),'meshes')
