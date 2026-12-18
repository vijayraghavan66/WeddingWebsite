import { viteSingleFile } from "vite-plugin-singlefile";
export default {
	base: "./",
	assetsInclude: ["**/*.glb"],
	assetsInlineLimit: 1000000,
	build: { assetsDir: "" },
	plugins: [viteSingleFile({ useRecommendedBuildConfig: false })],
};


