/* exported toHex, toHsl, measureContrast */

function toHex({ hue, saturation, lightness }) {
  const light = lightness / 100;
  const reach = (saturation / 100) * Math.min(light, 1 - light);
  const toChannel = (offset) => {
    const position = (offset + hue / 30) % 12;
    const value = light - reach * Math.max(-1, Math.min(position - 3, 9 - position, 1));
    return Math.round(value * 255)
      .toString(16)
      .padStart(2, '0');
  };
  return `#${toChannel(0)}${toChannel(8)}${toChannel(4)}`;
}

const readChannels = (hex) => [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16) / 255);

function findHue([red, green, blue], spread) {
  const highest = Math.max(red, green, blue);
  if (spread === 0) {
    return 0;
  }
  if (highest === red) {
    return ((green - blue) / spread + 6) % 6;
  }
  return highest === green ? (blue - red) / spread + 2 : (red - green) / spread + 4;
}

function toHsl(hex) {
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
function measureLuminance(hex) {
  const [red, green, blue] = readChannels(hex).map((channel) =>
    channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4,
  );
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
}

function measureContrast(oneHex, otherHex) {
  const luminances = [measureLuminance(oneHex), measureLuminance(otherHex)];
  return (Math.max(...luminances) + 0.05) / (Math.min(...luminances) + 0.05);
}
