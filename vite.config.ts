import fs from "node:fs";
import path from "node:path";
import process from "node:process";
import tailwindcss from "@tailwindcss/vite";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import react from "@vitejs/plugin-react";
import { nitro } from "nitro/vite";
import { defineConfig, loadEnv, type Plugin } from "vite";
import tsConfigPaths from "vite-tsconfig-paths";

const GITHUB_PAGES_BASE = "/itasafety/";

const SENSITIVE_PUBLIC_FILE_NAMES = new Set([
  ".env",
  ".env.local",
  ".env.development",
  ".env.production",
  ".env.test",
  ".dev.vars",
  ".gitignore",
  "wrangler.jsonc",
  "package.json",
  "package-lock.json",
  "bun.lock",
  "bunfig.toml",
  "tsconfig.json",
  "eslint.config.js",
]);

function shouldSkipPublicEntry(relativePath: string): boolean {
  const normalized = relativePath.replace(/\\/g, "/");
  const segments = normalized.split("/");

  if (
    segments.some((segment) =>
      [".git", ".github", ".wrangler", ".tanstack", "node_modules", "dist", ".vscode"].includes(
        segment,
      ),
    )
  ) {
    return true;
  }

  const basename = path.basename(normalized);
  if (basename.startsWith(".")) return true;
  if (SENSITIVE_PUBLIC_FILE_NAMES.has(basename)) return true;
  return /^(?:\.env|\.dev\.vars)(?:\..+)?$/i.test(basename);
}

function copySafePublicFiles(sourceDir: string, targetDir: string, baseDir = sourceDir): void {
  if (!fs.existsSync(sourceDir)) return;

  fs.mkdirSync(targetDir, { recursive: true });

  for (const entry of fs.readdirSync(sourceDir, { withFileTypes: true })) {
    const entrySourcePath = path.join(sourceDir, entry.name);
    const relativePath = path.relative(baseDir, entrySourcePath).replace(/\\/g, "/");

    if (entry.isDirectory()) {
      if (shouldSkipPublicEntry(relativePath)) continue;
      copySafePublicFiles(entrySourcePath, path.join(targetDir, entry.name), baseDir);
      continue;
    }

    if (shouldSkipPublicEntry(relativePath)) continue;
    fs.copyFileSync(entrySourcePath, path.join(targetDir, entry.name));
  }
}

function safePublicBuildPlugin(): Plugin {
  let rootDir = "";
  let outDirName = "dist";

  return {
    name: "safe-public-build-plugin",
    apply: "build",
    config() {
      return { build: { copyPublicDir: false } };
    },
    configResolved(config) {
      rootDir = config.root;
      outDirName = config.build.outDir;
    },
    writeBundle() {
      if (!rootDir) return;

      const publicDir = path.resolve(rootDir, "public");
      const outDir = path.resolve(rootDir, outDirName);
      const clientOutDir = path.join(outDir, "client");
      copySafePublicFiles(publicDir, clientOutDir);
    },
  };
}

function localUiModeOnlyPlugin(): Plugin {
  return {
    name: "local-ui-mode-only",
    configResolved(config) {
      if (config.mode === "ui" && config.command === "build") {
        throw new Error(
          "O modo visual é exclusivo do desenvolvimento local e não pode gerar um bundle publicável.",
        );
      }
    },
  };
}

const isGithubPagesBuild =
  process.env.GITHUB_PAGES === "true" || process.argv.includes("github-pages");

// Redirect TanStack Start's bundled server entry to src/server.ts (our SSR error wrapper).
// Nitro builds from this entry; wrangler.jsonc main alone is insufficient.
export default defineConfig(({ command, mode }) => {
  const loadedPublicEnv = loadEnv(mode, process.cwd(), "VITE_");
  const publicEnvDefine = Object.fromEntries(
    Object.entries(loadedPublicEnv).map(([key, value]) => [
      `import.meta.env.${key}`,
      JSON.stringify(value),
    ]),
  );
  const isDevelopmentBuild = command === "build" && mode === "development";

  return {
    base: isGithubPagesBuild ? GITHUB_PAGES_BASE : undefined,
    build: isGithubPagesBuild
      ? {
          outDir: "dist/github-pages",
        }
      : undefined,
    define: {
      ...publicEnvDefine,
      ...(isGithubPagesBuild
        ? {
            "import.meta.env.VITE_SITE_URL": JSON.stringify("https://feesz.github.io/itasafety"),
            "import.meta.env.SITE_URL": JSON.stringify("https://feesz.github.io/itasafety"),
          }
        : {}),
    },
    environments: isDevelopmentBuild
      ? {
          client: {
            define: {
              "process.env.NODE_ENV": JSON.stringify("development"),
            },
          },
        }
      : undefined,
    esbuild: isDevelopmentBuild ? { keepNames: true } : undefined,
    css: { transformer: "lightningcss" },
    resolve: {
      alias: {
        "@": path.resolve(process.cwd(), "src"),
      },
      dedupe: [
        "react",
        "react-dom",
        "react/jsx-runtime",
        "react/jsx-dev-runtime",
        "@tanstack/react-query",
        "@tanstack/query-core",
      ],
    },
    optimizeDeps: {
      include: [
        "react",
        "react-dom",
        "react-dom/client",
        "react/jsx-runtime",
        "react/jsx-dev-runtime",
      ],
      ignoreOutdatedRequests: true,
    },
    server: {
      host: "::",
      port: 8080,
      watch: {
        awaitWriteFinish: {
          stabilityThreshold: 1_000,
          pollInterval: 100,
        },
      },
    },
    plugins: [
      tailwindcss(),
      tsConfigPaths({ projects: ["./tsconfig.json"] }),
      tanstackStart({
        importProtection: {
          behavior: "error",
          client: {
            files: ["**/server/**"],
            specifiers: ["server-only"],
          },
        },
        router: {
          basepath: isGithubPagesBuild ? GITHUB_PAGES_BASE : "/",
        },
        server: { entry: "server" },
        spa: isGithubPagesBuild
          ? {
              enabled: true,
              maskPath: "/",
              prerender: {
                outputPath: "/_shell",
                crawlLinks: false,
              },
            }
          : undefined,
        prerender: isGithubPagesBuild
          ? {
              enabled: true,
              failOnError: false,
            }
          : undefined,
      }),
      ...(isGithubPagesBuild ? [] : [nitro({ defaultPreset: "cloudflare-module" })]),
      react(),
      localUiModeOnlyPlugin(),
      safePublicBuildPlugin(),
    ],
  };
});
