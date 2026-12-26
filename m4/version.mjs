import {readFileSync} from 'node:fs'
export const version=readFileSync(new URL('./index.html',import.meta.url),'utf8').match(/name="version" content="([0-9.]+)"/)[1]
export const milestone='M'+version
export const results='m4/results/'+version+'/'
