import { test } from 'node:test';
import assert from 'node:assert/strict';
import { classifyAsset, formatBytes } from '../src/lib/downloads.ts';

test('classifyAsset', () => {
	const cases: [string, string, string, string][] = [
		// Old packaging (keys used by _old/index.html)
		['deepnest-v1.5.6-win32-x64.zip', 'Windows', 'x64/AMD64', '.zip'],
		['deepnest-v1.5.6-win32-i32.zip', 'Windows', 'x86/i386', '.zip'],
		['deepnest-v1.5.6-win32-arm64.zip', 'Windows', 'ARM64', '.zip'],
		['deepnest-v1.5.6-darwin-x64.zip', 'macOS', 'x64/AMD64', '.zip'],
		['deepnest-v1.5.6-darwin-arm64.zip', 'macOS', 'ARM64', '.zip'],
		['deepnest-v1.5.6-linux-x64.zip', 'Linux', 'x64/AMD64', '.zip'],
		['deepnest-v1.5.6-linux-arm64.tar.gz', 'Linux', 'ARM64', '.tar.gz'],
		// Current packaging (distro arch names, electron-builder defaults)
		['deepnest_1.6.0_amd64.deb', 'Linux', 'x64/AMD64', 'Debian / Ubuntu · .deb'],
		['deepnest_1.6.0_arm64.deb', 'Linux', 'ARM64', 'Debian / Ubuntu · .deb'],
		['deepnest-1.6.0.x86_64.rpm', 'Linux', 'x64/AMD64', 'Fedora / RHEL · .rpm'],
		['deepnest-1.6.0.aarch64.rpm', 'Linux', 'ARM64', 'Fedora / RHEL · .rpm'],
		['Deepnest-1.6.0-arm64.AppImage', 'Linux', 'ARM64', '.AppImage'],
		['deepnest-1.6.0-mac-arm64.dmg', 'macOS', 'ARM64', '.dmg'],
		['Deepnest-1.6.0-arm64-mac.zip', 'macOS', 'ARM64', '.zip'],
		['Deepnest-1.6.0-universal.dmg', 'macOS', '', '.dmg'],
		['Deepnest Setup 1.6.0.exe', 'Windows', '', '.exe'],
		['deepnest-1.6.0-win-ia32.msi', 'Windows', 'x86/i386', '.msi'],
		// Unknown
		['machine.zip', 'Other', '', '.zip'],
		['deepnest-1.6.0', 'Other', '', ''],
	];
	for (const [name, platform, arch, format] of cases) {
		assert.deepEqual(classifyAsset(name), { platform, arch, format }, name);
	}
});

test('formatBytes matches the old fileSize filter, localized', () => {
	assert.equal(formatBytes(0, 'en'), '0 B');
	assert.equal(formatBytes(1000, 'en'), '1000 B');
	assert.equal(formatBytes(1536, 'en'), '1.5 KiB');
	assert.equal(formatBytes(1536, 'de'), '1,5 KiB');
	assert.equal(formatBytes(1048000, 'en'), '1023.4 KiB');
	assert.equal(formatBytes(1048575, 'en'), '1.0 MiB');
	assert.equal(formatBytes(52428800, 'nl'), '50,0 MiB');
	assert.equal(formatBytes(1610612736, 'es'), '1,5 GiB');
});
