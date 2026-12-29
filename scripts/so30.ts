/** Số 30 vẽ theo nét của logo: mảng vàng gãy góc, khe cắt, ba vạch chữ V như ở đuôi chim, nghiêng theo cổ chim. */
const HINH_30 = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 352 204">
<defs>
<linearGradient id="v" gradientUnits="userSpaceOnUse" x1="0" y1="204" x2="352" y2="0">
<stop stop-color="#e6ba49"/>
<stop offset="1" stop-color="#d7a834"/>
</linearGradient>
<mask id="a" maskUnits="userSpaceOnUse" x="-10" y="0" width="360" height="204">
<path fill="#fff" d="M-10 0h360v204H-10z"/>
<path fill="#000" stroke="#000" stroke-width="16" stroke-linejoin="round" transform="translate(-18)" d="M196 10L282 4 325 48 321 154 284 194 206 200 162 156 164 52Z"/>
<path fill="none" stroke="#000" stroke-width="4" d="M102 -4L92 44M100 80L84 90 82 120M44 150l-5 24 17 5-3 30M54 150l-5 24 17 5-3 30M64 150l-5 24 17 5-3 30"/>
</mask>
<mask id="b" maskUnits="userSpaceOnUse" x="0" y="0" width="360" height="204">
<path fill="#fff" d="M0 0h360v204H0z"/>
<path fill="none" stroke="#000" stroke-width="4" d="M208 -2l14 22-5 30M332 66l-26 10-26-6M262 154l10 20-4 34"/>
</mask>
</defs>
<g transform="matrix(1 0 -0.176 1 36 0)" fill="url(#v)" stroke="url(#v)" stroke-width="8" stroke-linejoin="round">
<g mask="url(#a)">
<path d="M22 6L136 4 138 34 98 80 126 90 144 116 140 160 108 194 44 200 6 170 28 144 54 160 84 156 98 142 97 126 82 114 52 114 44 90 82 42 24 44 8 22Z"/>
</g>
<g transform="translate(-18)">
<g mask="url(#b)">
<path fill-rule="evenodd" d="M196 10L282 4 325 48 321 154 284 194 206 200 162 156 164 52ZM214 46L203 60 201 142 216 158 264 154 280 138 283 60 268 44Z"/>
</g>
</g>
</g>
</svg>`;

/** #LHU30, nét thẳng đầu vuông như chữ trên logo. */
const HINH_THE = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 392 72">
<g fill="none" stroke="#274f9d" stroke-width="13" stroke-linejoin="miter">
<path stroke-width="10" d="M24 4L14 68M46 4L36 68M4 25H56M0 47H52"/>
<path d="M80 4V61.500H116M71 10.500H82M142 4V68M186 4V68M142 36H186M133 10.500H142M212 4V42Q212 62 232.500 62T253 42V4M203 10.500H212"/>
<path stroke="#dcae3b" d="M278 10.500H312L294 32Q318 32 318 47T297 62Q283 62 276 53M364 10.500Q386 10.500 386 36T364 61.500 342 36 364 10.500Z"/>
</g>
</svg>`;

const anh = (svg: string) => `data:image/svg+xml,${encodeURIComponent(svg)}`;
export const SO_30 = anh(HINH_30);
export const THE_LHU30 = anh(HINH_THE);
