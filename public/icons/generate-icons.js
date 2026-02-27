const fs = require('fs');
const sizes = [72, 96, 128, 144, 152, 192, 384, 512];

sizes.forEach(size => {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
    <rect width="${size}" height="${size}" fill="#2563eb" rx="${size * 0.15}"/>
    <text x="50%" y="55%" dominant-baseline="middle" text-anchor="middle" fill="white" font-size="${size * 0.5}" font-family="Arial" font-weight="bold">З</text>
  </svg>`;
  
  fs.writeFileSync(`/root/Sites/zarnica/public/icons/icon-${size}x${size}.svg`, svg);
});

console.log('Icons generated!');
