import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import ts from 'typescript';

let repoRoot = '';
let stubMode = 'social';

export function initialize(data = {}) {
  repoRoot = data.repoRoot ? path.resolve(data.repoRoot) : path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
  stubMode = data.stubMode || 'social';
}

function isUnderRepoRoot(fileUrl) {
  if (!fileUrl || !fileUrl.startsWith('file:')) return false;
  const filePath = fileURLToPath(fileUrl);
  const rel = path.relative(repoRoot, filePath);
  if (!rel || rel.startsWith('..') || path.isAbsolute(rel)) return false;
  const segments = rel.split(path.sep);
  return !segments.includes('node_modules');
}

function resolveCandidate(basePath, extensions) {
  for (const ext of extensions) {
    const candidate = basePath + ext;
    if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
      return pathToFileURL(candidate).href;
    }
  }
  return null;
}

export async function resolve(specifier, context, nextResolve) {
  if (specifier === 'next/headers' || specifier === 'next/cache') {
    return { url: `snstore-stub:${specifier}`, shortCircuit: true };
  }
  if (specifier === 'next/server') {
    return nextResolve('next/server.js', context);
  }

  if (isUnderRepoRoot(context.parentURL)) {
    if (specifier.startsWith('@/')) {
      const target = path.join(repoRoot, 'src', specifier.slice(2));
      const resolvedUrl = resolveCandidate(target, [
        '',
        '.ts',
        '.tsx',
        '.js',
        '.mjs',
        '/index.ts',
        '/index.tsx',
        '/index.js',
        '/index.mjs',
      ]);
      if (resolvedUrl) {
        return nextResolve(resolvedUrl, context);
      }
    }

    if (specifier.startsWith('./') || specifier.startsWith('../')) {
      const parentDir = path.dirname(fileURLToPath(context.parentURL));
      const base = path.resolve(parentDir, specifier);
      if (!fs.existsSync(base) || fs.statSync(base).isDirectory()) {
        const resolvedUrl = resolveCandidate(base, [
          '.ts',
          '.tsx',
          '.js',
          '.mjs',
          '/index.ts',
          '/index.tsx',
          '/index.js',
          '/index.mjs',
        ]);
        if (resolvedUrl) {
          return nextResolve(resolvedUrl, context);
        }
      }
    }
  }

  return nextResolve(specifier, context);
}

export async function load(url, context, nextLoad) {
  if (url === 'snstore-stub:next/headers') {
    if (stubMode === 'challenger') {
      return {
        format: 'module',
        shortCircuit: true,
        source: `
          export async function cookies() {
            return {
              get(name) {
                if (name === 'sn_admin_session' && globalThis.__challengerAdminCookie) {
                  return { name, value: globalThis.__challengerAdminCookie };
                }
                return undefined;
              },
            };
          }
          export async function headers() {
            return new Headers();
          }
        `,
      };
    }
    return {
      format: 'module',
      shortCircuit: true,
      source:
        'export async function cookies() { return { get() { return undefined; } }; } export async function headers() { return new Headers(); }',
    };
  }

  if (url === 'snstore-stub:next/cache') {
    if (stubMode === 'challenger') {
      return {
        format: 'module',
        shortCircuit: true,
        source: `
          export function revalidatePath(path, type) {
            globalThis.__challengerRevalidatedPaths.push({ path, type });
          }
          export function revalidateTag() {}
        `,
      };
    }
    return {
      format: 'module',
      shortCircuit: true,
      source: 'export function revalidatePath() {} export function revalidateTag() {}',
    };
  }

  if (url.endsWith('.tsx') && isUnderRepoRoot(url)) {
    const filePath = fileURLToPath(url);
    const rawSource = fs.readFileSync(filePath, 'utf8');
    const transpiled = ts.transpileModule(rawSource, {
      fileName: filePath,
      compilerOptions: {
        module: ts.ModuleKind.ESNext,
        target: ts.ScriptTarget.ES2022,
        jsx: ts.JsxEmit.ReactJSX,
        esModuleInterop: true,
      },
    });
    return {
      format: 'module',
      shortCircuit: true,
      source: transpiled.outputText,
    };
  }

  return nextLoad(url, context);
}
