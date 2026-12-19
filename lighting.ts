import * as T from "three";
import floorLampUrl from "./assets/royal-lighting/floor-lamp-irradiance.png?url";
import floorIndirectUrl from "./assets/royal-lighting/floor-indirect.png?url";
import floorAOUrl from "./assets/royal-lighting/floor-contact-ao.png?url";

export { VilakkuLighting } from "./vilakku";
export type RoyalBake={ lamp:T.Texture; indirect:T.Texture; ao:T.Texture };
export async function loadRoyalBake():Promise<RoyalBake>{
  const loader=new T.TextureLoader();
  const [lamp,indirect,ao]=await Promise.all([floorLampUrl,floorIndirectUrl,floorAOUrl].map(url=>loader.loadAsync(url)));
  for(const tex of [lamp,indirect,ao]){
    tex.colorSpace=T.NoColorSpace;tex.wrapS=tex.wrapT=T.ClampToEdgeWrapping;tex.anisotropy=4;
  }
  return {lamp,indirect,ao};
}

/** Sample the Cycles world-space floor atlas, preserving existing tiled material shaders.
 * Floor illumination is a true diffuse radiance bake including bounce; the AO
 * pass multiplies indirect light. Vertical receivers use a modest bounced-only
 * projection (not the direct floor texture). No additive decal or emissive carpet.
 */
const applied = new WeakSet<T.Material>();
export function applyRoyalBake(material:T.MeshStandardMaterial,bake:RoyalBake,mode:"floor"|"bounce") {
  if(applied.has(material))return;
  applied.add(material);
  const previous=material.onBeforeCompile.bind(material);
  const key=material.customProgramCacheKey();
  material.onBeforeCompile=(shader,renderer)=>{
    previous(shader,renderer);
    shader.uniforms.royalLamp={value:bake.lamp};
    shader.uniforms.royalBounce={value:bake.indirect};
    shader.uniforms.royalAO={value:bake.ao};
    shader.vertexShader=shader.vertexShader.replace("#include <common>","#include <common>\nvarying vec3 vRoyalPosition; varying vec3 vRoyalNormal;");
    shader.vertexShader=shader.vertexShader.replace("#include <project_vertex>",`
      vec4 royalPosition=vec4(transformed,1.);
      vec3 royalNormal=objectNormal;
      #ifdef USE_INSTANCING
      royalPosition=instanceMatrix*royalPosition;
      royalNormal=mat3(instanceMatrix)*royalNormal;
      #endif
      vRoyalPosition=(modelMatrix*royalPosition).xyz;
      vRoyalNormal=normalize(mat3(modelMatrix)*royalNormal);
      #include <project_vertex>`);
    shader.fragmentShader=shader.fragmentShader.replace("#include <common>",`#include <common>
      uniform sampler2D royalLamp;uniform sampler2D royalBounce;uniform sampler2D royalAO;
      varying vec3 vRoyalPosition; varying vec3 vRoyalNormal;`);
    shader.fragmentShader=shader.fragmentShader.replace("#include <lights_fragment_maps>",`#include <lights_fragment_maps>
      vec2 royalUV=(vRoyalPosition.xz+vec2(9.,15.))/vec2(18.,88.);
      float royalBounds=smoothstep(0.,.025,royalUV.x)*(1.-smoothstep(.975,1.,royalUV.x))*smoothstep(0.,.012,royalUV.y)*(1.-smoothstep(.988,1.,royalUV.y));
      float royalUp=max(0.,normalize(vRoyalNormal).y);
      float royalY=1.-smoothstep(.14,.44,abs(vRoyalPosition.y+1.29));
      ${mode==="floor" ? `
      float royalFloor=royalBounds*royalUp*royalY;
      irradiance+=texture2D(royalLamp,royalUV).rgb*18.0*royalFloor;
      float royalContact=mix(1.,texture2D(royalAO,royalUV).r,royalFloor*.46);
      irradiance*=royalContact;
      ` : `
      float royalHeight=exp(-max(0.,vRoyalPosition.y+1.29)*.36);
      irradiance+=texture2D(royalBounce,royalUV).rgb*4.8*royalBounds*royalHeight;
      `}
    `);
  };
  material.customProgramCacheKey=()=>key+"-royal-bake-"+mode;
  material.needsUpdate=true;
}
