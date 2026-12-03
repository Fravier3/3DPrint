import {defineConfig} from 'vite';
export default defineConfig(({command})=>({base:command==='serve'?'/':'/3DPrint/',build:{sourcemap:false,minify:true,chunkSizeWarningLimit:700}}));
