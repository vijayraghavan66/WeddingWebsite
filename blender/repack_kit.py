"""Resize embedded texture atlases in a standard GLB without touching geometry.
Run before gltfpack, not on the meshopt-compressed output.
"""
import json,struct,sys,io
from pathlib import Path
from PIL import Image
source=Path(sys.argv[1]);target=Path(sys.argv[2])
raw=source.read_bytes();n,kind=struct.unpack_from('<II',raw,12);doc=json.loads(raw[20:20+n]);binary=raw[28+n:]
assert len(doc['buffers'])==1 and not doc.get('extensionsRequired'), 'Use standard GLB'
views=doc['bufferViews'];images={x['bufferView']:x for x in doc['images']};out=bytearray()
for i,v in enumerate(views):
    offset=v.get('byteOffset',0);data=binary[offset:offset+v['byteLength']]
    if i in images:
        im=Image.open(io.BytesIO(data)).convert('RGB')
        if max(im.size)>1024:
            im.thumbnail((1024,1024),Image.Resampling.LANCZOS)
            b=io.BytesIO();im.save(b,format='JPEG',quality=84,optimize=True);data=b.getvalue();images[i]['mimeType']='image/jpeg'
    while len(out)%4:out.append(0)
    v['byteOffset']=len(out);v['byteLength']=len(data);out.extend(data)
while len(out)%4:out.append(0)
doc['buffers'][0]['byteLength']=len(out);j=json.dumps(doc,separators=(',',':')).encode();j+=b' '*(-len(j)%4)
target.write_bytes(struct.pack('<4sII',b'glTF',2,12+8+len(j)+8+len(out))+struct.pack('<II',len(j),0x4e4f534a)+j+struct.pack('<II',len(out),0x004e4942)+out)
print(source.stat().st_size,target.stat().st_size)
