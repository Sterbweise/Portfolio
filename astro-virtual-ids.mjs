// astro-virtual-ids.mjs
//
// Lets Astro run from an NTFS drive mounted with the ntfs3 `ads` option
// (the default on recent Linux kernels).
//
// With `ads`, the path `node_modules/astro:content` opens the alternate data
// stream "content" of the `node_modules/astro` folder, so it *exists*. Vite then
// takes Astro's virtual modules (`astro:content`, `astro:assets`, ...) for
// packages installed on disk and hands them to Node instead of to Astro, and
// every `astro:*` import fails with "does not provide an export named ...".
//
// The fix tells Vite that `astro:*` ids are never packages on disk:
//   - a pre-resolve plugin hands them to Astro's own resolvers before Vite's
//     native resolver can find the stream (dev transforms and the build);
//   - `noExternal` keeps them out of SSR externalization, which checks the
//     disk before any plugin runs (the content config loader);
//   - the dependency optimizer leaves them external, as it does on any other disk.
// On a normal file system both rules match what Vite already does.

const ASTRO_ID = /^astro:/;

const SELF = "local:resolve-astro-ids-first";

/** The bogus answer: a path into a `node_modules/astro:*` stream. */
const STREAM_PATH = /[\\/]node_modules[\\/]astro:/;
const isStreamPath = (result) => STREAM_PATH.test(typeof result === "string" ? result : result?.id ?? "");

/** Run one plugin's resolveId hook, honouring the object form and its id filter. */
async function callResolve(plugin, ctx, id, importer, options) {
  const hook = plugin.resolveId;
  const handler = typeof hook === "function" ? hook : hook?.handler;
  if (!handler) return null;
  const filter = typeof hook === "object" ? hook.filter?.id : undefined;
  if (filter) {
    const include = filter instanceof RegExp || typeof filter === "string" || Array.isArray(filter) ? filter : filter.include;
    const tests = [].concat(include ?? []);
    if (tests.length && !tests.some((t) => (t instanceof RegExp ? t.test(id) : t === id))) return null;
  }
  return handler.call(ctx, id, importer, options);
}

/** Dev and build: ask Astro's plugins first, so Vite never looks on disk. */
function resolveAstroIdsFirst() {
  let resolvers = [];
  return {
    name: SELF,
    enforce: "pre",
    configResolved(config) {
      resolvers = config.plugins.filter((p) => p.name !== SELF && p.resolveId && p.name.startsWith("astro"));
    },
    resolveId: {
      filter: { id: ASTRO_ID },
      async handler(id, importer, options) {
        for (const plugin of resolvers) {
          let result;
          try {
            result = await callResolve(plugin, this, id, importer, options);
          } catch (error) {
            // Vite's resolver can also throw on the stream ("not exported from
            // package node_modules/astro:scripts"): skip that plugin, try the next.
            if (STREAM_PATH.test(String(error?.message))) continue;
            throw error;
          }
          // Some Astro plugins call this.resolve() and pass on what Vite finds on disk.
          if (result && !isStreamPath(result)) return result;
        }
        return null;
      },
    },
  };
}

/** Dependency optimizer: an `astro:*` import inside a dependency stays external. */
const astroIdsExternalInOptimizer = {
  name: "local:astro-ids-external",
  resolveId: {
    filter: { id: ASTRO_ID },
    handler(id) {
      return { id, external: true };
    },
  },
};

/** @returns {import("astro").AstroIntegration} */
export default function astroVirtualIds() {
  return {
    name: "local:astro-virtual-ids",
    hooks: {
      "astro:config:setup": ({ updateConfig }) => {
        updateConfig({
          vite: {
            plugins: [resolveAstroIdsFirst()],
            resolve: { noExternal: [ASTRO_ID] },
            ssr: { noExternal: [ASTRO_ID] },
            optimizeDeps: { rolldownOptions: { plugins: [astroIdsExternalInOptimizer] } },
          },
        });
      },
    },
  };
}
