'use strict';
// 다음 해: 엔딩을 본 뒤 키운 힘을 지니고 아홉 땅을 다시 걷는다. 해마다 밤의 규칙 하나가 다르다
const yearOf = () => S.year || 0;
// 값과 물건의 세기를 정하는 순위. 첫해는 불씨 수와 같다
const rankOf = () => seeds() + 9 * yearOf();
// 해가 거듭될수록 적이 오르는 단계. 첫해 끝은 8.5. 레벨과 단련이 크게 올라 있으므로 그보다 높게 시작한다
const yearTier = () => 11.5 + (yearOf() - 1) * 5.5 + seeds() * .5;
const forgeMax = () => 20 + 5 * yearOf();
const gearMax = () => 11 + 6 * yearOf();
const NIGHTS = {
  thick:  { name: '짙은 밤', icon: 'p_wick', good: '얻는 금화 +60%', bad: '빛 반경 -25%', f: st => { st.light *= .75; st.gold += .6; } },
  fierce: { name: '사나운 밤', icon: 'p_edge', good: '정예가 별조각을 하나 더 남긴다', bad: '정예가 더 자주 나타난다' },
  dry:    { name: '마른 밤', icon: 'p_thrift', good: '불꽃 피해 +35%', bad: '기름 소모 +60%', f: st => { st.skill += .35; st.drain *= 1.6; } },
  thin:   { name: '얇은 밤', icon: 'p_crit', good: '주는 피해 +25%', bad: '받는 피해 +25%', f: st => { st.atk *= 1.25; st.def *= 1.25; } },
  swift:  { name: '서두르는 밤', icon: 'p_step', good: '이동 속도와 공격 속도 +10%', bad: '적이 15% 빠르다', f: st => { st.spd *= 1.1; st.w.cd /= 1.1; } },
  deep:   { name: '깊은 밤', icon: 'p_hide', good: '보스가 장비를 하나 더 남긴다', bad: '보스의 체력 +30%' },
};
const night = k => yearOf() > 0 && S.night === k;
const YEAR_WORD = ['첫', '두 번째', '세 번째', '네 번째', '다섯 번째', '여섯 번째', '일곱 번째', '여덟 번째', '아홉 번째', '열 번째'];
const yearName = y => `${YEAR_WORD[y] || (y + 1) + '번째'} 해`;
// 다시 만난 보스의 한마디
const AGAIN = {
  stag: '뿔의 리본이 새것으로 바뀌어 있다. 당신을 알아본 것 같다.', toad: '꾸륵. 올해도 불을 삼켰다.', tome: '책장 사이에 작년의 당신 이야기가 적혀 있다.', borer: '땅이 울린다. 작년보다 깊은 곳에서.',
  anchor: '사내가 고개를 끄덕였다. 닻은 여전히 무겁다.', scorp: '유리 꼬리에 금 간 자리가 아물어 있다.', bear: '배 속의 종이 반갑게 울렸다. 곰은 반갑지 않은 얼굴이다.', janus: '“또 오셨네요.” “또 못 나가십니다.”', nova: '별이 한 번 깜빡였다. 인사 같기도 했다.',
  thorn: '…또, 겨울이다. 너는, 여전히 따뜻하구나.', ferry: '올해 삯은 안 받겠소. 대신 불을 좀 보여 주시오.', libr: '안녕하세요. …이번에는 제가 먼저 인사했습니다.', forem: '한 번만 더 캐자고. 딱 한 번만. 진짜로.', light: '밤이 길어서 또 켰어. 올해는 누가 돌아오려나.',
  sultan: '그이를 찾았다. 그러니 이번 낮잠은 방해받고 싶지 않구나.', echo: '왔구나. …왔구나. 기다렸어.', king: '산 사람이 또 왔군. 이제는 손님이라 불러야겠다.', master: '등은 잘 닦아 두었느냐. …그래, 빛이 좋구나. 어디, 올해는 얼마나 늘었는지 보자.',
};
const MORAN_AGAIN = ['해가 또 짧아졌구나. 그래도 올해는 무섭지 않다.', '첫 불씨구나. 작년보다 빨리 왔네.', '밥은 두 솥 했다. 다들 네 이야기를 듣겠다고 모였어.', '올해는 빈 의자가 없구나. 그게 참 좋다.', '쇠돌이 네 무기를 자랑하고 다닌다. 조금 말려 다오.', '절반을 넘었네. 국이 식기 전에 잘 왔다.', '먼 땅 사람들이 편지를 보냈다. 네가 지나간 길이 밝다더라.', '짐작하던 것을 이제는 말할 수 있어서 좋구나.', '첨탑만 남았네. 온에게도 밥 먹으러 오라고 전해 다오.', '아홉이 모였구나. 올해의 아침은 어떤 아침일까.'];

const YEAR = {
  // 큰등 앞에서 묻는다
  offer() { UI.ask('등은 켜 두면 언젠가 잦아든다. 긴밤은 해마다 온다. 다음 해의 밤을 맞으러 갈까? 레벨, 장비, 깨달음, 마을 사람은 그대로이고, 길의 등과 불씨는 다시 꺼진다.', [['다음 해의 밤을 고른다', () => this.choose()], ['조금 더 머문다', () => { }]]); },
  choose() {
    const ks = Object.keys(NIGHTS).filter(k => k !== S.night), c = []; while (c.length < 3) c.push(ks.splice(randi(0, ks.length - 1), 1)[0]);
    UI.modal('level', b => {
      b.append(el('h2', '', `${yearName(yearOf() + 1)}의 밤`), el('p', 'q', '올해 내내 이어지는 규칙 하나를 고른다.')); const r = el('div', 'cards');
      for (const k of c) { const N = NIGHTS[k]; r.append(btn(`${ic(N.icon)}<b>${N.name}</b><span>${N.good}<br><i class="bad">${N.bad}</i></span>`, () => UI.close(() => this.begin(k)), { cls: 'card' })); }
      b.append(r, btn('아직은 아니다', () => UI.close(), { cls: 'out' }));
    }, { esc: 1 });
  },
  begin(k) {
    const n = newSave(); (S.years = S.years || []).push({ n: S.night || null, t: Math.round(S.time - (S.yearT || 0)), e: S.flags.ending || null });
    S.caveBest = Math.max(S.caveBest || 0, caveCount()); S.year = yearOf() + 1; S.night = k; S.yearT = S.time;
    for (const f of ['lamps', 'chests', 'bosses', 'broken', 'tier', 'caves', 'fails', 'wounds', 'ev', 'evBag', 'evLast', 'boon', 'shop', 'wanted', 'rmN']) S[f] = n[f];
    delete S.seed; LAND.roll(); delete S.flags.ending; S.flags.told = 0; G.ending = null; S.at = { zone: 'hub', lamp: null };
    G.p = null; GAME.enter('hub'); S.hp = G.p.st.maxhp; S.oil = G.p.st.maxoil; G.mode = 'play'; SND.play('bell'); GAME.save();
    UI.story(['아침은 길었다. 씨앗을 뿌리고, 지붕을 고치고, 잊었던 이름을 하나씩 다시 불렀다.', '그리고 다시 해가 짧아졌다. 길의 등이 하나둘 잦아들었다.', '이번에는 아무도 이름을 내놓지 않는다. 등지기가 길을 안다.'], () => { UI.banner(yearName(S.year), `${NIGHTS[k].name} · ${NIGHTS[k].bad} · ${NIGHTS[k].good}`); GAME.save(); });
  },
};
