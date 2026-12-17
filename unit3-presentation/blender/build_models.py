"""
Builds the 3D models used by the Unit 3 presentation and exports them as GLB.

Run with Blender (or the `bpy` Python module):
    blender -b -P build_models.py -- <output_dir>
    python build_models.py <output_dir>        # with `pip install bpy`

Models:
    robot.glb   - friendly classroom robot (named pivots for animation)
    drone.glb   - delivery drone (octocopter style) with spinning rotors and a parcel
    phone.glb   - smartphone with a separate "Screen" plane for a live texture
    logo3d.glb  - 3D version of the school's three-diamond logo (I, B, S)
"""

import math
import os
import sys

import bpy
from mathutils import Matrix

ORANGE = (0.851, 0.325, 0.118)
NAVY = (0.16, 0.13, 0.24)
WHITE = (0.93, 0.94, 0.96)
TEAL = (0.10, 0.80, 0.90)
GREY = (0.35, 0.37, 0.42)
DARK = (0.06, 0.06, 0.09)


def out_dir():
	args = sys.argv
	if '--' in args:
		args = args[args.index('--') + 1:]
	else:
		args = args[1:]
	return os.path.abspath(args[0] if args else os.path.join(os.path.dirname(__file__), '..', 'assets', 'models'))


def reset():
	bpy.ops.wm.read_factory_settings(use_empty=True)


def mat(name, color, metallic=0.0, rough=0.45, emit=None, strength=2.0):
	m = bpy.data.materials.get(name)
	if m:
		return m
	m = bpy.data.materials.new(name)
	m.use_nodes = True
	b = m.node_tree.nodes.get('Principled BSDF')
	b.inputs['Base Color'].default_value = (*color, 1)
	b.inputs['Metallic'].default_value = metallic
	b.inputs['Roughness'].default_value = rough
	if emit:
		b.inputs['Emission Color'].default_value = (*emit, 1)
		b.inputs['Emission Strength'].default_value = strength
	return m


def finish(obj, name, material, bevel=0.0, segments=4, smooth=True):
	obj.name = name
	obj.data.materials.clear()
	obj.data.materials.append(material)
	if bevel > 0:
		mod = obj.modifiers.new('Bevel', 'BEVEL')
		mod.width = bevel
		mod.segments = segments
		mod.limit_method = 'NONE'
	if smooth:
		for p in obj.data.polygons:
			p.use_smooth = True
	return obj


def cube(name, size, loc, material, bevel=0.0, rot=(0, 0, 0)):
	bpy.ops.mesh.primitive_cube_add(size=1, location=loc, rotation=rot)
	o = bpy.context.active_object
	o.scale = size
	bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
	return finish(o, name, material, bevel)


def cyl(name, r, depth, loc, material, rot=(0, 0, 0), verts=48, bevel=0.0):
	bpy.ops.mesh.primitive_cylinder_add(radius=r, depth=depth, location=loc, rotation=rot, vertices=verts)
	return finish(bpy.context.active_object, name, material, bevel)


def sphere(name, r, loc, material, scale=(1, 1, 1)):
	bpy.ops.mesh.primitive_uv_sphere_add(radius=r, location=loc, segments=48, ring_count=24)
	o = bpy.context.active_object
	o.scale = scale
	bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
	return finish(o, name, material)


def empty(name, loc):
	e = bpy.data.objects.new(name, None)
	e.location = loc
	bpy.context.scene.collection.objects.link(e)
	bpy.context.view_layer.update()
	return e


def parent(children, p):
	bpy.context.view_layer.update()
	for c in children:
		c.parent = p
		c.matrix_parent_inverse = p.matrix_world.inverted()


def export(path):
	bpy.ops.object.select_all(action='SELECT')
	bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', use_selection=True, export_apply=True, export_yup=True)
	print('exported', path)


# ---------------------------------------------------------------- robot
def build_robot(path):
	reset()
	white = mat('RobotWhite', (0.78, 0.8, 0.84), 0.1, 0.35)
	grey = mat('RobotGrey', GREY, 0.8, 0.3)
	orange = mat('SchoolOrange', ORANGE, 0.2, 0.35)
	navy = mat('FaceScreen', NAVY, 0.3, 0.15)
	glow = mat('EyeGlow', TEAL, 0, 0.2, emit=TEAL, strength=4)
	orange_glow = mat('OrangeGlow', ORANGE, 0, 0.3, emit=ORANGE, strength=3)

	root = empty('Robot', (0, 0, 0))
	parts = []
	parts.append(cyl('Base', 0.42, 0.22, (0, 0, 0.16), grey, bevel=0.05))
	parts.append(cyl('BaseRing', 0.46, 0.06, (0, 0, 0.29), orange, bevel=0.02))
	parts.append(cyl('Waist', 0.2, 0.3, (0, 0, 0.45), grey))
	torso = cube('Torso', (0.78, 0.55, 0.72), (0, 0, 0.95), white, bevel=0.16)
	parts.append(torso)
	parts.append(cube('ChestPanel', (0.42, 0.05, 0.28), (0, -0.27, 1.0), navy, bevel=0.04))
	parts.append(cyl('ChestLight', 0.08, 0.03, (0, -0.3, 1.0), orange_glow, rot=(math.pi / 2, 0, 0)))
	parts.append(cube('Belt', (0.8, 0.57, 0.07), (0, 0, 0.64), orange, bevel=0.03))
	parts.append(cyl('Neck', 0.1, 0.22, (0, 0, 1.38), grey))
	parent(parts, root)

	# head pivot so the head can turn / tilt in three.js
	head = empty('HeadPivot', (0, 0, 1.45))
	hp = []
	hp.append(cube('Head', (0.72, 0.58, 0.52), (0, 0, 1.75), white, bevel=0.18))
	hp.append(cube('FaceScreen', (0.56, 0.05, 0.36), (0, -0.28, 1.75), navy, bevel=0.06))
	hp.append(sphere('EyeL', 0.065, (-0.12, -0.31, 1.79), glow, scale=(1, 0.4, 1.25)))
	hp.append(sphere('EyeR', 0.065, (0.12, -0.31, 1.79), glow, scale=(1, 0.4, 1.25)))
	hp.append(cube('Mouth', (0.14, 0.02, 0.025), (0, -0.31, 1.66), glow, bevel=0.01))
	hp.append(cyl('EarL', 0.12, 0.08, (-0.39, 0, 1.76), orange, rot=(0, math.pi / 2, 0), bevel=0.02))
	hp.append(cyl('EarR', 0.12, 0.08, (0.39, 0, 1.76), orange, rot=(0, math.pi / 2, 0), bevel=0.02))
	hp.append(cyl('AntennaStick', 0.018, 0.25, (0, 0, 2.12), grey))
	hp.append(sphere('AntennaBall', 0.06, (0, 0, 2.27), orange_glow))
	parent(hp, head)
	parent([head], root)

	for side, sx in (('L', -1), ('R', 1)):
		piv = empty('Arm' + side, (sx * 0.47, 0, 1.18))
		ap = [
			sphere('Shoulder' + side, 0.11, (sx * 0.47, 0, 1.18), orange),
			cyl('UpperArm' + side, 0.065, 0.32, (sx * 0.5, 0, 0.98), grey),
			sphere('Elbow' + side, 0.075, (sx * 0.5, 0, 0.8), white),
			cyl('LowerArm' + side, 0.06, 0.25, (sx * 0.5, 0, 0.66), grey),
			sphere('Hand' + side, 0.1, (sx * 0.5, 0, 0.5), white, scale=(1, 0.8, 1.1)),
		]
		parent(ap, piv)
		parent([piv], root)

	export(path)


# ---------------------------------------------------------------- drone
def build_drone(path):
	reset()
	white = mat('DroneWhite', WHITE, 0.1, 0.25)
	dark = mat('DroneDark', DARK, 0.6, 0.35)
	orange = mat('SchoolOrange', ORANGE, 0.2, 0.35)
	blade = mat('Blade', (0.1, 0.1, 0.12), 0.2, 0.5)
	lens = mat('Lens', TEAL, 0, 0.1, emit=TEAL, strength=2)
	box = mat('Parcel', (0.72, 0.52, 0.32), 0, 0.8)
	tape = mat('Tape', ORANGE, 0, 0.6)

	root = empty('Drone', (0, 0, 0))
	parts = [cube('Body', (0.7, 0.7, 0.2), (0, 0, 0), white, bevel=0.09),
		cube('Top', (0.4, 0.4, 0.08), (0, 0, 0.13), orange, bevel=0.03),
		sphere('Camera', 0.09, (0, -0.32, -0.08), dark),
		sphere('CameraLens', 0.045, (0, -0.39, -0.08), lens)]
	for i in range(4):
		a = math.pi / 4 + i * math.pi / 2
		x, y = math.cos(a) * 0.72, math.sin(a) * 0.72
		parts.append(cube(f'Arm{i}', (0.75, 0.08, 0.05), (x / 2, y / 2, 0), dark, bevel=0.02, rot=(0, 0, a)))
		parts.append(cyl(f'Motor{i}', 0.07, 0.12, (x, y, 0.05), dark, bevel=0.02))
		piv = empty(f'Rotor{i}', (x, y, 0.13))
		b1 = cube(f'BladeA{i}', (0.55, 0.06, 0.012), (x, y, 0.13), blade, bevel=0.005)
		b2 = cube(f'BladeB{i}', (0.06, 0.55, 0.012), (x, y, 0.13), blade, bevel=0.005)
		hub = cyl(f'Hub{i}', 0.03, 0.03, (x, y, 0.14), orange)
		parent([b1, b2, hub], piv)
		parts.append(piv)
		parts.append(cube(f'Leg{i}', (0.03, 0.03, 0.22), (x * 0.45, y * 0.45, -0.18), dark))
	parts.append(cyl('StringA', 0.006, 0.35, (0.1, 0, -0.3), dark))
	parts.append(cyl('StringB', 0.006, 0.35, (-0.1, 0, -0.3), dark))
	parts.append(cube('Parcel', (0.34, 0.34, 0.26), (0, 0, -0.58), box, bevel=0.015))
	parts.append(cube('ParcelTape', (0.35, 0.07, 0.27), (0, 0, -0.58), tape))
	parent(parts, root)
	export(path)


# ---------------------------------------------------------------- phone
def build_phone(path):
	reset()
	body = mat('PhoneBody', (0.13, 0.12, 0.17), 0.7, 0.3)
	edge = mat('SchoolOrange', ORANGE, 0.6, 0.3)
	screen = mat('ScreenMat', (0.05, 0.05, 0.08), 0, 0.1, emit=(0.2, 0.2, 0.3), strength=0.6)
	cam = mat('Lens', (0.02, 0.02, 0.03), 0.9, 0.05)

	root = empty('Phone', (0, 0, 0))
	parts = [cube('PhoneBody', (0.5, 0.06, 1.0), (0, 0, 0), body, bevel=0.06),
		cube('PhoneRim', (0.52, 0.045, 1.02), (0, 0.004, 0), edge, bevel=0.06)]
	bpy.ops.mesh.primitive_plane_add(size=1, location=(0, -0.032, 0), rotation=(math.pi / 2, 0, 0))
	scr = bpy.context.active_object
	scr.scale = (0.44, 0.92, 1)
	bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
	parts.append(finish(scr, 'Screen', screen, smooth=False))
	parts.append(cyl('BackCam', 0.05, 0.02, (-0.15, 0.035, 0.38), cam, rot=(math.pi / 2, 0, 0)))
	parent(parts, root)
	export(path)


# ---------------------------------------------------------------- logo
def build_logo(path):
	reset()
	orange = mat('SchoolOrange', ORANGE, 0.15, 0.3)
	white = mat('LetterWhite', (1, 1, 1), 0, 0.3, emit=(1, 1, 1), strength=0.4)
	root = empty('Logo', (0, 0, 0))
	parts = []
	tiles = (('I', (0, 0, 0.74)), ('B', (-0.74, 0, 0)), ('S', (0.74, 0, 0)))
	for letter, loc in tiles:
		t = cube('Tile' + letter, (0.98, 0.3, 0.98), loc, orange, bevel=0.12, rot=(0, math.pi / 4, 0))
		parts.append(t)
		curve = bpy.data.curves.new('Txt' + letter, 'FONT')
		curve.body = letter
		curve.align_x = 'CENTER'
		curve.align_y = 'CENTER'
		curve.extrude = 0.04
		curve.size = 0.62
		txt = bpy.data.objects.new('Letter' + letter, curve)
		bpy.context.scene.collection.objects.link(txt)
		txt.location = (loc[0], -0.17, loc[2])
		txt.rotation_euler = (math.pi / 2, 0, 0)
		bpy.ops.object.select_all(action='DESELECT')
		txt.select_set(True)
		bpy.context.view_layer.objects.active = txt
		bpy.ops.object.convert(target='MESH')
		txt.data.materials.append(white)
		parts.append(txt)
	parent(parts, root)
	export(path)


if __name__ == '__main__':
	d = out_dir()
	os.makedirs(d, exist_ok=True)
	build_robot(os.path.join(d, 'robot.glb'))
	build_drone(os.path.join(d, 'drone.glb'))
	build_phone(os.path.join(d, 'phone.glb'))
	build_logo(os.path.join(d, 'logo3d.glb'))
