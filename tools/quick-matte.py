"""Makes the model of `oc matte` quicker, with the same result: python quick-matte.py FROM.onnx TO.onnx

BiRefNet's file spells out each deformable convolution in about a hundred steps that move
gigabytes around. ONNX has had one step for it since version 19, DeformConv, and with it a
picture takes 3.4 s instead of 8 on four cores, and 2.4 GB of memory instead of 7.3.
No value is off by more than 1 in 255. Needs `pip install onnx` (tried with 1.24.0).
"""

import sys

import onnx
from onnx import helper, version_converter

DEFORMABLE = 20  # How many there are in BiRefNet lite.

model = version_converter.convert_version(onnx.load(sys.argv[1]), 19)
graph = model.graph
shapes = {weight.name: weight.dims for weight in graph.initializer}
# Each looks up its moved places with GatherND, which nothing else in there does.
places = {n.name.removesuffix("/GatherND") for n in graph.node if n.name.endswith("/GatherND")}
assert len(places) == DEFORMABLE, f"another model? {len(places)} deformable convolutions"

gone, new = set(), {}
for place in places:
    inside = [(i, n) for i, n in enumerate(graph.node) if n.name.startswith(place + "/")]
    named = {n.name.removeprefix(place + "/"): (i, n) for i, n in inside}
    # How far each place moves, and how much it counts. These two stay.
    offset, (at, mask) = named["offset_conv/Conv"][1], named["Mul"]
    keep = {"offset_conv/Conv", "modulator_conv/Conv", "Sigmoid", "Constant", "Mul"}
    [(end, conv)] = [
        (i, n) for i, n in inside if n.op_type == "Conv" and n.name.removeprefix(place + "/") not in keep
    ]
    gone |= {i for i, n in inside if i <= end and n.name.removeprefix(place + "/") not in keep}
    side = shapes[conv.input[1]][2]
    weights, bias = conv.input[1], conv.input[2] if len(conv.input) > 2 else ""
    new[at] = helper.make_node(
        "DeformConv",
        [offset.input[0], weights, offset.output[0], bias, mask.output[0]],
        [conv.output[0]],
        name=place + "/DeformConv",
        kernel_shape=[side, side],
        pads=next(a for a in offset.attribute if a.name == "pads").ints,
    )

nodes = []
for i, node in enumerate(graph.node):
    if i not in gone:
        nodes.append(node)
    if i in new:
        nodes.append(new[i])
del graph.node[:]
graph.node.extend(nodes)
del graph.value_info[:]
onnx.checker.check_model(model)
onnx.save(model, sys.argv[2])
