const terrainSource = 'https://raw.githubusercontent.com/tjpatel04/landed/1d3df70cc01e01e8c0213346792ad5787f5a13b1/public/maps/fortnite-infinite-height.png';
let terrainGrid;

async function loadTerrain() {
  const response = await fetch(terrainSource);
  if (!response.ok) throw new Error('Terrain download failed');
  const bitmap = await createImageBitmap(await response.blob(), { colorSpaceConversion: 'none' });
  try {
    if (bitmap.width !== 512 || bitmap.height !== 512) throw new Error('Unexpected terrain dimensions');
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 512;
    const context = canvas.getContext('2d');
    context.drawImage(bitmap, 0, 0);
    const pixels = context.getImageData(0, 0, 512, 512).data;
    terrainGrid = Uint8Array.from({ length: 512 * 512 }, (_, i) => pixels[i * 4]);
  } finally {
    bitmap.close();
  }
}
function elevation(x, y) {
  const cell=0.68129/4;
  const u=x*cell-0.5;
  const v=511.5-y*cell;
  const col=Math.floor(u), row=Math.floor(v);
  if(col<0 || row<0 || col>=511 || row>=511) return null;
  const i=row*512+col;
  const a=terrainGrid[i], b=terrainGrid[i+1], c=terrainGrid[i+512], d=terrainGrid[i+513];
  if(Math.max(a,b,c,d)===255) return null;
  const left=a+(c-a)*(v-row);
  const right=b+(d-b)*(v-row);
  return (left+(right-left)*(u-col))*10/9-30;
}
