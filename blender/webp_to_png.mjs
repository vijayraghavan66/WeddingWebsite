// Decode embedded WebP textures to lossless PNG (via macOS `sips`) so KTX-Software can encode them.
// Usage: node blender/webp_to_png.mjs in.glb out.glb
import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import { MeshoptDecoder, MeshoptEncoder } from "meshoptimizer";
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const [input, output] = process.argv.slice(2);
await MeshoptDecoder.ready; await MeshoptEncoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ "meshopt.decoder": MeshoptDecoder, "meshopt.encoder": MeshoptEncoder });
const doc = await io.read(input);
const dir = mkdtempSync(join(tmpdir(), "webp-"));
let n = 0;
for (const texture of doc.getRoot().listTextures()) {
	if (texture.getMimeType() !== "image/webp") continue;
	const src = join(dir, `${n}.webp`), dst = join(dir, `${n++}.png`);
	writeFileSync(src, texture.getImage());
	execFileSync("sips", ["-s", "format", "png", src, "--out", dst], { stdio: "ignore" });
	texture.setImage(readFileSync(dst)).setMimeType("image/png");
	if (texture.getURI()) texture.setURI(texture.getURI().replace(/\.webp$/, ".png"));
}
doc.getRoot().listExtensionsUsed().find((e) => e.extensionName === "EXT_texture_webp")?.dispose();
await io.write(output, doc);
rmSync(dir, { recursive: true });
console.log(`converted ${n} WebP textures`);
