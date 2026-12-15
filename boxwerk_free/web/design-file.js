// SPDX-License-Identifier: AGPL-3.0-only
export const maxFileBytes=65536;
export function designFile(design){return {format:'boxwerk-free',version:1,design:structuredClone(design)}}
export function parseText(text){return JSON.parse(text.replace(/^\uFEFF/,''))}
