import { cp, copyFile, unlink } from 'node:fs/promises';
await cp(new URL('../original/dist/', import.meta.url), new URL('../public/', import.meta.url), {recursive:true});
await copyFile(new URL('../original/dist/index.html', import.meta.url), new URL('../app/outfitly.html', import.meta.url));
await unlink(new URL('../public/index.html', import.meta.url)).catch(()=>{});
