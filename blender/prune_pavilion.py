"""Remove three displaced scan batches from the legacy flat pavilion GLB.
The original Blender/GLB source remains intact. Run gltfpack on the result.
"""
import sys,json,struct
from pathlib import Path
source,target=map(Path,sys.argv[1:])
raw=source.read_bytes();length=struct.unpack_from('<I',raw,12)[0];d=json.loads(raw[20:20+length]);binary=raw[20+length:]
# Legacy Blender export used -1 for several texture coordinate references.
# All corresponding meshes carry TEXCOORD_0; normalize before gltfpack
# converts the invalid signed value to UINT_MAX and drops the UV stream.
def normalize_uv(value):
    if isinstance(value, dict):
        if value.get("texCoord") == -1: value["texCoord"] = 0
        for child in value.values(): normalize_uv(child)
    elif isinstance(value, list):
        for child in value: normalize_uv(child)
normalize_uv(d["materials"])
names={'PAVILION · Diya flame · gold core','PAVILION · Cube','PAVILION · Gold'}
removed={i for i,n in enumerate(d['nodes']) if n.get('name') in names}
assert len(removed)==3
assert not any("children" in n for n in d["nodes"]), "Expected flat source scene"
keep=[i for i in range(len(d["nodes"])) if i not in removed]; mapping={old:new for new,old in enumerate(keep)}; d["nodes"]=[d["nodes"][i] for i in keep]
for scene in d["scenes"]:scene["nodes"]=[mapping[i] for i in scene["nodes"] if i in mapping]
j=json.dumps(d,separators=(',',':')).encode();j+=b' '*(-len(j)%4)
target.write_bytes(struct.pack('<4sII',b'glTF',2,20+len(j)+len(binary))+struct.pack('<II',len(j),0x4e4f534a)+j+binary)
