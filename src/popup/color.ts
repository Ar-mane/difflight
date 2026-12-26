export interface Hsl {
  hue: number;
  saturation: number;
  lightness: number;
}

export function toHex({ hue, saturation, lightness }: Hsl): string {
  const light = lightness / 100;
  const reach = (saturation / 100) * Math.min(light, 1 - light);
  const toChannel = (offset: number) => {
    const position = (offset + hue / 30) % 12;
    const value = light - reach * Math.max(-1, Math.min(position - 3, 9 - position, 1));
    return Math.round(value * 255)
      .toString(16)
      .padStart(2, '0');
  };
  return `#${toChannel(0)}${toChannel(8)}${toChannel(4)}`;
}

type Channels = [red: number, green: number, blue: number];

function readChannels(hex: string): Channels {
  const read = (start: number) => parseInt(hex.slice(start, start + 2), 16) / 255;
  return [read(1), read(3), read(5)];
}

function findHue([red, green, blue]: Channels, spread: number) {
  const highest = Math.max(red, green, blue);
  if (spread === 0) {
    return 0;
  }
  if (highest === red) {
    return ((green - blue) / spread + 6) % 6;
  }
  return highest === green ? (blue - red) / spread + 2 : (red - green) / spread + 4;
}

export function toHsl(hex: string): Hsl {
  const channels = readChannels(hex);
  const highest = Math.max(...channels);
  const lowest = Math.min(...channels);
  const spread = highest - lowest;
  const lightness = (highest + lowest) / 2;
  const saturation = spread === 0 ? 0 : spread / (1 - Math.abs(2 * lightness - 1));
  return {
    hue: Math.round(findHue(channels, spread) * 60),
    saturation: Math.round(saturation * 100),
    lightness: Math.round(lightness * 100),
  };
}

// https://www.w3.org/TR/WCAG21/#dfn-relative-luminance
function measureLuminance(hex: string) {
  const toLinear = (channel: number) =>
    channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  const [red, green, blue] = readChannels(hex);
  return 0.2126 * toLinear(red) + 0.7152 * toLinear(green) + 0.0722 * toLinear(blue);
}

export function measureContrast(oneHex: string, otherHex: string): number {
  const luminances = [measureLuminance(oneHex), measureLuminance(otherHex)];
  return (Math.max(...luminances) + 0.05) / (Math.min(...luminances) + 0.05);
}
