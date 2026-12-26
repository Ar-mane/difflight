import { defineConfig } from 'wxt';

export default defineConfig({
  srcDir: 'src',
  modules: ['@wxt-dev/module-svelte'],
  // Every file says what it uses: no invisible imports
  imports: false,
  // Readable in the browser, and for the people who review the extension
  vite: () => ({ build: { minify: false } }),
  manifest: {
    name: 'Difflight for GitLab',
    description:
      'Makes added and removed text stand out in GitLab diffs, with a review screen for GitLab and GitHub.',
    version: '3.1',
    minimum_chrome_version: '123',
    action: { default_title: 'Difflight' },
    permissions: ['activeTab', 'scripting', 'storage'],
    // Each user chooses their sites, and Chrome asks for each one
    optional_host_permissions: ['https://*/*', 'http://*/*'],
  },
});
