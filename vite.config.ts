import { viteSingleFile } from "vite-plugin-singlefile";
export default {
	base: "./",
	// KTX2Loader resolves its Basis transcoder relative to its own module URL. Pre-bundling
	// would move it to .vite/deps (404), so serve three unbundled in dev; build emits one hashed copy.
	optimizeDeps: { exclude: ["three"] },
	assetsInclude: ["**/*.glb"],
	assetsInlineLimit: 1000000,
	build: { assetsDir: "" },
	plugins: [viteSingleFile({ useRecommendedBuildConfig: false })],
};


