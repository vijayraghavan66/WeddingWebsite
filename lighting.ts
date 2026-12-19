import { cinematic } from "./cinematic";
import * as T from "three";
import floorLampUrl from "./assets/royal-stone/floor-lamp-irradiance.png?url";
import floorIndirectUrl from "./assets/royal-stone/floor-indirect.png?url";
import floorAOUrl from "./assets/royal-stone/floor-contact-ao.png?url";

export { VilakkuLighting } from "./vilakku";
/** Flame centres of the processional vilakku rows (royal.ts layout), used by
 * the analytic lamp-pool term. Shared uniform; set once. */
export const ROYAL_LAMP_POSITIONS:T.Vector3[]=[];
for(const s of [-1,1])for(let i=0;i<11;i++)ROYAL_LAMP_POSITIONS.push(new T.Vector3(s*(2.02+.10*Math.sin(i*2)),-1.34+.85,31.5+i*3.55));
export const royalLampGain={value:cinematic.lampGain};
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
    shader.uniforms.royalLampPos={value:ROYAL_LAMP_POSITIONS};
    shader.uniforms.royalLampGain=royalLampGain;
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
      #define ROYAL_LAMPS ${ROYAL_LAMP_POSITIONS.length}
      uniform vec3 royalLampPos[ROYAL_LAMPS];uniform float royalLampGain;
      uniform sampler2D royalLamp;uniform sampler2D royalBounce;uniform sampler2D royalAO;
      varying vec3 vRoyalPosition; varying vec3 vRoyalNormal;`);
    shader.fragmentShader=shader.fragmentShader.replace("#include <lights_fragment_maps>",`#include <lights_fragment_maps>
      vec2 royalUV=(vRoyalPosition.xz+vec2(9.,15.))/vec2(18.,88.);
      float royalBounds=smoothstep(0.,.025,royalUV.x)*(1.-smoothstep(.975,1.,royalUV.x))*smoothstep(0.,.012,royalUV.y)*(1.-smoothstep(.988,1.,royalUV.y));
      float royalUp=max(0.,normalize(vRoyalNormal).y);
      float royalY=1.-smoothstep(.14,.44,abs(vRoyalPosition.y+1.29));
      // Analytic vilakku pools: every processional lamp contributes a soft,
      // shadow-free warm pool to nearby floor and the lower wall/pillar faces.
      // Constant-size loop; no extra lights, no extra program variants.
      vec3 royalN=normalize(vRoyalNormal);
      vec3 royalPool=vec3(0.);
      for(int i=0;i<ROYAL_LAMPS;i++){
        vec3 lp=royalLampPos[i];
        vec3 dl=lp-vRoyalPosition;float d2=dot(dl,dl);
        float facing=max(0.,dot(royalN,dl*inversesqrt(d2+1e-4)));
        royalPool+=(.25+.75*facing)/(d2*2.2+.35);
      }
      irradiance+=vec3(1.,.56,.22)*royalPool*royalLampGain;
      // Warm lamp glints on metals/glossy surfaces (diffuse is ~0 for brass).
      reflectedLight.indirectSpecular+=vec3(1.,.6,.26)*royalPool*royalLampGain*material.specularColor*(1.-material.roughness)*.35;
      ${mode==="floor" ? `
      float royalFloor=royalBounds*royalUp*royalY;
      irradiance+=texture2D(royalLamp,royalUV).rgb*22.0*royalFloor;
      float royalContact=mix(1.,texture2D(royalAO,royalUV).r,royalFloor*.46);
      irradiance*=royalContact;
      ` : `
      float royalHeight=exp(-max(0.,vRoyalPosition.y+1.29)*.36);
      irradiance+=texture2D(royalBounce,royalUV).rgb*8.5*royalBounds*royalHeight;
      `}
    `);
  };
  material.customProgramCacheKey=()=>key+"-royal-bake-"+mode;
  material.needsUpdate=true;
}
