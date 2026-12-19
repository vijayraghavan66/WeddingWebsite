"""Recover the licensed 512px granite maps from the committed heritage kit."""
import io,json,struct,sys,pathlib
from PIL import Image
root=pathlib.Path(__file__).resolve().parents[1]
data=(root/'assets/reconstruction/heritage-kit.meshopt.glb').read_bytes()
length=struct.unpack_from('<I',data,12)[0]; j=json.loads(data[20:20+length]); bin=data[28+length:]
m=next(m for m in j['materials'] if m['name']=='Weathered granite | PBR')
p=m['pbrMetallicRoughness']; out=pathlib.Path(sys.argv[1]);out.mkdir(parents=True,exist_ok=True)
for name,slot in [('Diffuse',p['baseColorTexture']),('Rough',p['metallicRoughnessTexture']),('nor_gl',m['normalTexture'])]:
 t=j['textures'][slot['index']]; im=j['images'][t['source']]; v=j['bufferViews'][im['bufferView']]; i=v.get('byteOffset',0)
 image=Image.open(io.BytesIO(bin[i:i+v['byteLength']])).convert('RGB')
 if name=='Rough':image=image.getchannel('G').convert('RGB')
 image.save(out/f'granite_wall-{name}.jpg',quality=95)
