// Copied beside the test into the temporary folder, see `run.ts`.
export default {
  oxc: {
    decorator: { legacy: true },
    assumptions: { setPublicClassFields: true },
  },
  test: {
    environment: "jsdom",
    include: ["*.test.ts"],
    server: { deps: { inline: [/@stainless-code/] } },
  },
};
