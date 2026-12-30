export const LANGUAGES=[{code:'tr',label:'Türkçe',direction:'ltr'}];
export const lang='tr';
// Central string resolver for future catalog migrations. Existing original
// Turkish copy is the source locale; do not silently machine translate it.
const catalogs={tr:{}};
export function t(key,fallback=key,variables={}){return String(catalogs[lang][key]??fallback).replace(/\{(\w+)\}/g,(_,k)=>variables[k]??'{'+k+'}');}
