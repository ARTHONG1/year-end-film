export const tracks = { film:'햇살 한 컷', chalk:'쉬는 시간', popup:'종이비행기', train:'소풍 가는 아침', space:'별빛 운동장' };
// 선택 화면과 편집기에서 같은 이름·색·선 그림을 쓴다.
export const LIST = [
  ['film','필름 카메라','필름과 인화지로 돌아보는 우리 반의 한 해','ANALOG','#ff896d','M3 12h8l2-4h8l2 4h6v14H3z M6 9h3M6 16h2 M22 19a6 6 0 1 1-12 0 6 6 0 1 1 12 0 M13 19a3 3 0 0 1 3-3'],
  ['chalk','칠판','노을이 드는 교실에 남긴 분필 편지','AFTER SCHOOL','#85debc','M3 7h26v17H3z M1 25h30 M20 21h6v3h-6z M7 17q5-10 4-3t6-1q-1 8 5 1'],
  ['popup','팝업북','책장을 넘길 때마다 피어나는 종이 풍경','PAPER WORLD','#ffca78','M16 14Q11 10 3 11v14q8-1 13 3 5-4 13-3V11q-8-1-13 3v14 M10 3l1 3 3 1-3 1-1 3-1-3-3-1 3-1z M21 3v5m-2.5-2.5h5'],
  ['train','밤기차','눈 내리는 밤을 달려 새해에 닿는 기차','MIDNIGHT EXPRESS','#8ecbff','M7 20V9q0-5 9-5t9 5v11q0 3-3 3H10q-3 0-3-3z M7 15h18M8 9h16M16 9v6 M11 19h1m8 0h1 M11 23l-5 6m15-6 5 6M9 26h14'],
  ['space','우주여행','지구의 새벽을 지나 사진이 별이 되는 여행','IN ORBIT','#c2abff','M26 17a10 10 0 1 1-10-10M7 15C-4 24 3 28 18 21S33 8 26 11M24 2l1.5 4.5L30 8l-4.5 1.5L24 14l-1.5-4.5L18 8l4.5-1.5z'],
].map(([id,name,line,title,tone,path]) => ({ id,name,line,title,tone,path }));
export const known = id => LIST.some(x => x.id === id) ? id : 'film';
export function cards(ul, choose, more = false) {
  const all = LIST.map(({ id, name, line, path, tone }) => {
    const b = Object.assign(document.createElement('button'), { type:'button', onclick:() => choose(id) });
    b.dataset.theme = id; b.style.setProperty('--tone', tone);
    b.innerHTML = `<svg aria-hidden="true" viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="${path}"/></svg><span>${name}</span><i></i>`;
    if (more) b.append(Object.assign(document.createElement('small'), { textContent:line }));
    const li = document.createElement('li'); li.append(b); ul.append(li); return b;
  });
  return (now, k = 0) => { for (const b of all) { const active = b.dataset.theme === now; b.setAttribute('aria-pressed', active); b.querySelector('i').style.transform = `scaleX(${active ? k : 0})`; } };
}
