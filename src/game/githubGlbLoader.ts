import * as THREE from 'three';
import { GLTF, GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

export interface GitHubRepoConfig {
  owner: string;
  repo: string;
  branch: string;
}

export const DEFAULT_GITHUB_GLB_REPO: GitHubRepoConfig = {
  owner: 'hdhdgz163-ops',
  repo: '-medieval-weapon-empire',
  branch: 'main',
};

export interface GitHubTreeEntry {
  path?: string;
  mode?: string;
  type?: string;
  sha?: string;
  size?: number;
  url?: string;
}

export interface GitHubTreeResponse {
  sha?: string;
  url?: string;
  tree?: GitHubTreeEntry[];
  truncated?: boolean;
}

export interface GitHubGlbCatalog {
  owner: string;
  repo: string;
  branch: string;
  apiUrl: string;
  totalCount: number;
  paths: string[];
  allBlobPaths: Set<string>;
  texturePathByFileName: Map<string, string>;
  truncated: boolean;
}

export interface LoadedGitHubGlb {
  path: string;
  rawUrl: string;
  gltf: GLTF;
}

export interface GitHubGlbPreviewStatus {
  phase: 'idle' | 'fetching_tree' | 'loading_model' | 'ready' | 'error';
  owner: string;
  repo: string;
  branch: string;
  apiUrl: string;
  totalCount: number;
  firstTenPaths: string[];
  allPathsCount: number;
  loadedModelPath: string | null;
  loadedModelRawUrl: string | null;
  truncated: boolean;
  errorMessage: string | null;
}

/**
 * Builds the GitHub Git Trees API endpoint URL (recursive=1) for a public repository branch.
 */
export function buildGitHubTreeApiUrl(
  config: GitHubRepoConfig = DEFAULT_GITHUB_GLB_REPO,
): string {
  const owner = encodeURIComponent(config.owner);
  const repo = encodeURIComponent(config.repo);
  const branch = encodeURIComponent(config.branch);
  return `https://api.github.com/repos/${owner}/${repo}/git/trees/${branch}?recursive=1`;
}

/**
 * Builds a raw.githubusercontent.com download URL for a repository file path,
 * encoding each path segment safely while preserving '/' directory separators.
 */
export function buildRawGitHubUrl(
  repoPath: string,
  config: GitHubRepoConfig = DEFAULT_GITHUB_GLB_REPO,
): string {
  const cleanPath = repoPath.replace(/^\/+/, '');
  const encodedPath = cleanPath
    .split('/')
    .map((segment) => encodeURIComponent(segment))
    .join('/');
  return `https://raw.githubusercontent.com/${encodeURIComponent(config.owner)}/${encodeURIComponent(config.repo)}/${encodeURIComponent(config.branch)}/${encodedPath}`;
}

const IMAGE_EXTENSIONS = ['.png', '.jpg', '.jpeg', '.webp'];

/**
 * Extracts all `.glb` blob file paths (plus a lookup of image texture paths for
 * remapping relative GLTF texture URIs such as `Textures/colormap.png`) from a
 * GitHub Git Trees API JSON payload.
 */
export function extractGlbPathsFromTreeResponse(payload: GitHubTreeResponse): {
  paths: string[];
  allBlobPaths: Set<string>;
  texturePathByFileName: Map<string, string>;
  truncated: boolean;
} {
  const entries = Array.isArray(payload?.tree) ? payload.tree : [];
  const seen = new Set<string>();
  const paths: string[] = [];
  const allBlobPaths = new Set<string>();
  const texturePathByFileName = new Map<string, string>();

  for (const entry of entries) {
    if (!entry || entry.type !== 'blob' || typeof entry.path !== 'string') continue;
    const p = entry.path;
    const lower = p.toLowerCase();
    allBlobPaths.add(p);

    if (lower.endsWith('.glb')) {
      if (!seen.has(p)) {
        seen.add(p);
        paths.push(p);
      }
      continue;
    }

    if (IMAGE_EXTENSIONS.some((ext) => lower.endsWith(ext))) {
      const fileName = p.split('/').pop()?.toLowerCase();
      if (fileName && !texturePathByFileName.has(fileName)) {
        texturePathByFileName.set(fileName, p);
      }
    }
  }

  paths.sort((a, b) => a.localeCompare(b));
  return {
    paths,
    allBlobPaths,
    texturePathByFileName,
    truncated: Boolean(payload?.truncated),
  };
}

/**
 * Remaps external texture URIs requested by GLTFLoader (e.g. `.../Textures/colormap.png`)
 * to their actual discovered path in the GitHub repository when flattened in the repo.
 */
export function resolveGitHubAssetResourceUrl(
  requestedUrl: string,
  allBlobPaths: Set<string>,
  texturePathByFileName: Map<string, string>,
  config: GitHubRepoConfig = DEFAULT_GITHUB_GLB_REPO,
): string {
  const rawPrefix = `https://raw.githubusercontent.com/${encodeURIComponent(config.owner)}/${encodeURIComponent(config.repo)}/${encodeURIComponent(config.branch)}/`;
  if (!requestedUrl.startsWith(rawPrefix)) {
    return requestedUrl;
  }

  const encodedRel = requestedUrl.slice(rawPrefix.length).split('?')[0];
  const decodedRel = encodedRel
    .split('/')
    .map((seg) => {
      try {
        return decodeURIComponent(seg);
      } catch {
        return seg;
      }
    })
    .join('/');

  if (allBlobPaths.has(decodedRel)) {
    return requestedUrl;
  }

  const fileName = decodedRel.split('/').pop()?.toLowerCase();
  if (fileName) {
    const actualRepoPath = texturePathByFileName.get(fileName);
    if (actualRepoPath) {
      return buildRawGitHubUrl(actualRepoPath, config);
    }
  }

  return requestedUrl;
}

/**
 * Picks a single clean showcase `.glb` from the catalog (preferring a recognizable
 * standalone prop among the first 10 entries, falling back to the very first path).
 */
export function pickDemoGlbPath(paths: string[]): string | null {
  if (!paths.length) return null;
  const topTen = paths.slice(0, 10);
  const preferredKeywords = ['barrel', 'banner-red', 'banner', 'blade', 'bed', 'sword', 'shield', 'chest'];
  for (const kw of preferredKeywords) {
    const match = topTen.find((p) => {
      const fileName = p.split('/').pop()?.toLowerCase() ?? '';
      return fileName.includes(kw);
    });
    if (match) return match;
  }
  return topTen[0];
}

const catalogCache = new Map<string, Promise<GitHubGlbCatalog>>();
const resolvedCatalogByRepo = new Map<string, GitHubGlbCatalog>();
const loadedGlbCache = new Map<string, Promise<LoadedGitHubGlb>>();
const loaderByRepo = new Map<string, GLTFLoader>();

function getRepoCacheKey(config: GitHubRepoConfig): string {
  return `${config.owner}/${config.repo}@${config.branch}`;
}

function getRepoGltfLoader(config: GitHubRepoConfig): GLTFLoader {
  const key = getRepoCacheKey(config);
  const existing = loaderByRepo.get(key);
  if (existing) return existing;

  const manager = new THREE.LoadingManager();
  manager.setURLModifier((url) => {
    const catalog = resolvedCatalogByRepo.get(key);
    if (!catalog) return url;
    return resolveGitHubAssetResourceUrl(
      url,
      catalog.allBlobPaths,
      catalog.texturePathByFileName,
      config,
    );
  });

  const loader = new GLTFLoader(manager);
  loader.setCrossOrigin('anonymous');
  loaderByRepo.set(key, loader);
  return loader;
}

/**
 * Automatically fetches the full list of `.glb` files in the GitHub repository via
 * the GitHub Git Trees API (`?recursive=1`). Results are cached per owner/repo/branch.
 */
export function fetchGitHubGlbCatalog(
  config: GitHubRepoConfig = DEFAULT_GITHUB_GLB_REPO,
  options?: { forceRefresh?: boolean },
): Promise<GitHubGlbCatalog> {
  const cacheKey = getRepoCacheKey(config);
  if (!options?.forceRefresh) {
    const cached = catalogCache.get(cacheKey);
    if (cached) return cached;
  }

  const apiUrl = buildGitHubTreeApiUrl(config);

  const request = fetch(apiUrl, {
    headers: {
      Accept: 'application/vnd.github+json',
    },
  })
    .then(async (res) => {
      if (!res.ok) {
        throw new Error(`GitHub API HTTP ${res.status}: ${res.statusText || 'Request failed'}`);
      }
      const json = (await res.json()) as GitHubTreeResponse;
      const { paths, allBlobPaths, texturePathByFileName, truncated } =
        extractGlbPathsFromTreeResponse(json);
      const catalog: GitHubGlbCatalog = {
        owner: config.owner,
        repo: config.repo,
        branch: config.branch,
        apiUrl,
        totalCount: paths.length,
        paths,
        allBlobPaths,
        texturePathByFileName,
        truncated,
      };
      resolvedCatalogByRepo.set(cacheKey, catalog);
      return catalog;
    })
    .catch((err) => {
      catalogCache.delete(cacheKey);
      throw err;
    });

  catalogCache.set(cacheKey, request);
  return request;
}

/**
 * Loads a single `.glb` file directly from `raw.githubusercontent.com` via Three.js `GLTFLoader`.
 */
export function loadGitHubGlbModel(
  repoPath: string,
  config: GitHubRepoConfig = DEFAULT_GITHUB_GLB_REPO,
): Promise<LoadedGitHubGlb> {
  const rawUrl = buildRawGitHubUrl(repoPath, config);
  const cached = loadedGlbCache.get(rawUrl);
  if (cached) return cached;

  const loader = getRepoGltfLoader(config);
  const promise = new Promise<LoadedGitHubGlb>((resolve, reject) => {
    loader.load(
      rawUrl,
      (gltf) => {
        resolve({ path: repoPath, rawUrl, gltf });
      },
      undefined,
      (error) => {
        loadedGlbCache.delete(rawUrl);
        reject(error instanceof Error ? error : new Error(`Failed to load GLB from ${rawUrl}`));
      },
    );
  });

  loadedGlbCache.set(rawUrl, promise);
  return promise;
}

/**
 * Normalizes a loaded GLB scene so it scales cleanly to `targetMaxSize`,
 * centers horizontally on X/Z, rests flush at `y = 0`, and casts/receives shadows.
 */
export function prepareGitHubGlbForScene(
  gltf: GLTF,
  targetMaxSize = 1.45,
): THREE.Group {
  const wrapper = new THREE.Group();
  const model = gltf.scene.clone(true);

  model.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (!mesh.isMesh) return;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
  });

  model.updateMatrixWorld(true);
  const bounds = new THREE.Box3().setFromObject(model);
  if (!bounds.isEmpty()) {
    const size = new THREE.Vector3();
    const center = new THREE.Vector3();
    bounds.getSize(size);
    bounds.getCenter(center);

    const maxDim = Math.max(size.x, size.y, size.z, 0.001);
    const scale = targetMaxSize / maxDim;
    model.scale.multiplyScalar(scale);

    model.updateMatrixWorld(true);
    const scaledBounds = new THREE.Box3().setFromObject(model);
    const scaledCenter = new THREE.Vector3();
    scaledBounds.getCenter(scaledCenter);

    model.position.x -= scaledCenter.x;
    model.position.z -= scaledCenter.z;
    model.position.y -= scaledBounds.min.y;
  }

  wrapper.add(model);
  return wrapper;
}

export function createInitialGitHubGlbStatus(
  config: GitHubRepoConfig = DEFAULT_GITHUB_GLB_REPO,
): GitHubGlbPreviewStatus {
  return {
    phase: 'idle',
    owner: config.owner,
    repo: config.repo,
    branch: config.branch,
    apiUrl: buildGitHubTreeApiUrl(config),
    totalCount: 0,
    firstTenPaths: [],
    allPathsCount: 0,
    loadedModelPath: null,
    loadedModelRawUrl: null,
    truncated: false,
    errorMessage: null,
  };
}
