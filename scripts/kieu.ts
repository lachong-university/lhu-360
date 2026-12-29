/** Nạp CSS vào trang. Trang editor mở suốt qua nhiều lần Play, nên CSS cũ phải được thay chứ không giữ lại. */
export function napKieu(ten: string, css: string): void {
  let the = document.getElementById(ten);
  if (!the) document.head.append((the = Object.assign(document.createElement('style'), { id: ten })));
  if (the.textContent !== css) the.textContent = css;
}
