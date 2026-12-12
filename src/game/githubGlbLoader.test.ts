import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildGitHubTreeApiUrl,
  buildRawGitHubUrl,
  DEFAULT_GITHUB_GLB_REPO,
  extractGlbPathsFromTreeResponse,
  pickDemoGlbPath,
  resolveGitHubAssetResourceUrl,
} from './githubGlbLoader';

test('buildGitHubTreeApiUrl formats recursive GitHub Git Trees API URL for default repo', () => {
  const url = buildGitHubTreeApiUrl();
  assert.equal(
    url,
    'https://api.github.com/repos/hdhdgz163-ops/-medieval-weapon-empire/git/trees/main?recursive=1',
  );
  assert.equal(DEFAULT_GITHUB_GLB_REPO.owner, 'hdhdgz163-ops');
  assert.equal(DEFAULT_GITHUB_GLB_REPO.repo, '-medieval-weapon-empire');
  assert.equal(DEFAULT_GITHUB_GLB_REPO.branch, 'main');
});

test('buildRawGitHubUrl encodes path segments safely while preserving slashes', () => {
  const url = buildRawGitHubUrl('public/assets/aistudio/wooden sword #1.glb');
  assert.equal(
    url,
    'https://raw.githubusercontent.com/hdhdgz163-ops/-medieval-weapon-empire/main/public/assets/aistudio/wooden%20sword%20%231.glb',
  );
  const leadingSlashUrl = buildRawGitHubUrl('/assets/barrel.glb');
  assert.equal(
    leadingSlashUrl,
    'https://raw.githubusercontent.com/hdhdgz163-ops/-medieval-weapon-empire/main/assets/barrel.glb',
  );
});

test('extractGlbPathsFromTreeResponse filters only .glb blobs, deduplicates, sorts, and indexes textures', () => {
  const result = extractGlbPathsFromTreeResponse({
    truncated: false,
    tree: [
      { path: 'public/assets', type: 'tree' },
      { path: 'public/assets/aistudio/shield.GLB', type: 'blob' },
      { path: 'public/assets/aistudio/barrel.glb', type: 'blob' },
      { path: 'public/assets/aistudio/barrel.glb', type: 'blob' },
      { path: 'public/assets/aistudio/colormap.png', type: 'blob' },
      { path: 'README.md', type: 'blob' },
      { path: 'folder/fake.glb', type: 'tree' },
    ],
  });

  assert.deepEqual(result.paths, [
    'public/assets/aistudio/barrel.glb',
    'public/assets/aistudio/shield.GLB',
  ]);
  assert.equal(result.texturePathByFileName.get('colormap.png'), 'public/assets/aistudio/colormap.png');
  assert.equal(result.truncated, false);

  const remapped = resolveGitHubAssetResourceUrl(
    'https://raw.githubusercontent.com/hdhdgz163-ops/-medieval-weapon-empire/main/public/assets/aistudio/Textures/colormap.png',
    result.allBlobPaths,
    result.texturePathByFileName,
  );
  assert.equal(
    remapped,
    'https://raw.githubusercontent.com/hdhdgz163-ops/-medieval-weapon-empire/main/public/assets/aistudio/colormap.png',
  );
});

test('pickDemoGlbPath selects a recognizable prop within first 10 paths or falls back to first path', () => {
  const paths = [
    'public/assets/aistudio/balcony-wall-fence.glb',
    'public/assets/aistudio/balcony-wall.glb',
    'public/assets/aistudio/banner-green.glb',
    'public/assets/aistudio/banner-red.glb',
    'public/assets/aistudio/barrel.glb',
  ];
  assert.equal(pickDemoGlbPath(paths), 'public/assets/aistudio/barrel.glb');
  assert.equal(
    pickDemoGlbPath(['models/alpha.glb', 'models/beta.glb']),
    'models/alpha.glb',
  );
  assert.equal(pickDemoGlbPath([]), null);
});
