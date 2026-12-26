// 그림 ID는 보관한 작업의 일부다. 예전 숫자 ID를 재사용하지 않는다.
export const CLASS = Array.from({length:12}, (_, i) => `class-${String(i + 1).padStart(2, '0')}`);
const now = new Date();
export const lastDay = `${now.getFullYear() - (now.getMonth() < 2 ? 1 : 0)}-12-31`;
export const example = {
  name:'5학년 3반', school:'햇살초등학교', date:lastDay, from:'담임 선생님',
  big:'우리 반', end:'너희의 내일을 응원해!',
  message:'첫날엔 이름표를 보고 불렀는데\n이젠 웃음소리만 들어도\n누군지 알 것 같아.\n우리 반이라서 참 좋았어.',
  cap0:'이날 기억나?', cap1:'웃음 가득', cap2:'우리 함께라면', cap3:'내일도 같이!',
  line0:'같이 놀자!', line1:'기다려 줘서 고마워', line2:'한 번 더 해 보자', line3:'우리 반 최고!'
};
export function filmText(text = example) {
  const v = k => text[k].trim(), [y,m,d] = (v('date') || lastDay).split('-');
  const year = +y - (m <= 2 ? 1 : 0);
  return {
    name:v('name'), school:v('school'), from:v('from'), big:v('big'), end:v('end'),
    message:v('message') || '올 한 해도 정말 고마웠어!', year:String(year), next:String(year+1),
    date:`'${y.slice(-2)} ${m} ${d}`, caps:[0,1,2,3].map(i => v('cap'+i)), lineCaps:[0,1,2,3].map(i => v('line'+i))
  };
}
