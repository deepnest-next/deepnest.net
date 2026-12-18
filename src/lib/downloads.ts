export type Platform = 'Windows' | 'macOS' | 'Linux' | 'Other';

export interface AssetInfo {
	platform: Platform;
	arch: string;
	format: string;
}

// Whole-token match: "-", "_", ".", " " count as separators, so "mac" won't hit "machine".
const has = (name: string, tokens: string): boolean =>
	new RegExp(`(?<![a-z0-9])(?:${tokens})(?![a-z0-9])`).test(name);

const DISTRO: Record<string, string> = {
	'.deb': 'Debian / Ubuntu',
	'.rpm': 'Fedora / RHEL',
};

export function classifyAsset(name: string): AssetInfo {
	const lower = name.toLowerCase();
	const ext = name.match(/\.(?:tar\.(?:gz|xz|bz2|zst)|[a-z][a-z0-9]*)$/i)?.[0] ?? '';
	const extLower = ext.toLowerCase();

	let platform: Platform = 'Other';
	if (has(lower, 'mac|macos|osx|darwin') || ['.dmg', '.pkg'].includes(extLower)) platform = 'macOS';
	else if (has(lower, 'win|win32|win64|windows') || ['.exe', '.msi', '.msix', '.appx'].includes(extLower)) platform = 'Windows';
	else if (has(lower, 'linux') || ['.deb', '.rpm', '.appimage', '.snap', '.flatpak'].includes(extLower)) platform = 'Linux';

	// x64 must be tested before x86: "x86_64" contains the x86 token.
	let arch = '';
	if (has(lower, 'arm64|aarch64')) arch = 'ARM64';
	else if (has(lower, 'x64|amd64|x86_64')) arch = 'x64/AMD64';
	else if (has(lower, 'x86|ia32|i32|i386|i686')) arch = 'x86/i386';

	const distro = DISTRO[extLower];
	return { platform, arch, format: distro ? `${distro} · ${ext}` : ext };
}

// Same output as the Eleventy `fileSize` filter (base 1024, IEC units, 1 decimal), with a localized number.
export function formatBytes(bytes: number, lang: string): string {
	if (Math.abs(bytes) < 1024) return `${bytes} B`;

	const units = ['KiB', 'MiB', 'GiB', 'TiB', 'PiB', 'EiB', 'ZiB', 'YiB'];
	let u = -1;
	do {
		bytes /= 1024;
		++u;
	} while (Math.round(Math.abs(bytes) * 10) / 10 >= 1024 && u < units.length - 1);

	const num = new Intl.NumberFormat(lang, {
		minimumFractionDigits: 1,
		maximumFractionDigits: 1,
		useGrouping: false,
	}).format(bytes);
	return `${num} ${units[u]}`;
}
