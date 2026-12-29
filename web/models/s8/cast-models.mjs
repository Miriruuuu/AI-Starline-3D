// ID 固定，角色卡和改名记录不依赖显示顺序。分组仅用于仓库和选择器。
const groups = {
  '接龙系列': {
    astra:'GPT · Astra', sol:'GPT · Sol', gemini:'Gemini · Helium', neon:'Gemini · Neon',
    sonnet:'Claude · Sonnet', haiku:'Claude · Haiku', deepseek:'DeepSeek', qwen:'千问',
    glm:'GLM · 旧版', glm54:'GLM 5.4 · 新版', minimax:'MiniMax', doubao:'豆包', kimi:'Kimi'
  },
  '星月系列': {
    astrastar:'GPT · Astra 星辰', solsun:'GPT · Sol 太阳', luna:'GPT · Luna 月夜', terra:'GPT · Terra 大地',
    kimistar:'Kimi · 星空裙', heliumcloud:'Gemini · Helium 云朵', neonclub:'Gemini · Neon 霓虹', geminilong:'Gemini · 彩虹长发'
  },
  '白龙系列': {
    dragon:'GPT · 白龙礼裙', dragonmini:'GPT · 小白龙', dragonastra:'白龙 · Astra', dragonsol:'白龙 · Sol',
    dragonluna:'白龙 · Luna', dragonterra:'白龙 · Terra'
  },
  '剧场系列': {
    opus:'Claude · Opus', fable:'Claude · Fable', grok:'Grok · 月冕', grokclassic:'Grok · 黑蝴蝶',
    mistral:'Mistral · 法棍剑', longcat:'LongCat · 骑手', muse:'Meta · Muse', xiaochun:'小春 · 主播'
  },
  '群像系列': {
    hunyuan:'混元 · 水蓝', step:'阶跃 · 黑白礼服', stepsailor:'阶跃 · 海军帽', ernie:'文心 · 蓝羽轮椅',
    erniedetective:'文心 · 小侦探', seed:'豆包 · Seed', qwenhat:'千问 · 礼帽', minimaxpress:'MiniMax · 记者'
  },
  '鲸与兔系列': {
    dsbow:'DeepSeek · 蓝缎带', dsmaid:'DeepSeek · 鲸鱼女仆', dswinter:'DeepSeek · 初雪',
    dscoat:'DeepSeek · 鲸鱼冬帽', dsstaff:'DeepSeek · Claude 工牌',
    mimo:'MiMo · 机能兔', mimohood:'MiMo · 连帽兔', mimomaid:'MiMo · 女仆兔'
  },
  '特别系列': {
    ling:'蚂蚁 · Ling', xing:'星辰 · Xing', arona:'ARONA', aronapro:'Arona Pro'
  }
};
export const series = Object.entries(groups).map(([label, entries]) => ({
  label: 'S8 · ' + label,
  items: Object.entries(entries).map(([key, name]) => ({ id: 's8-' + key, key, edition: 'S8', name }))
}));
export const models = series.flatMap(group => group.items);

const legacy = { astra:'astra', gemini:'gemini', opus:'opus', deepseek:'deepseek', qwen:'qwen',
  glm:'glm', doubao:'doubao', mimo:'mimohood', minimax:'minimax' };
export function currentModelId(id) {
  const key = typeof id === 'string' && id.startsWith('s7-') && id.slice(3);
  return key && Object.hasOwn(legacy, key) ? 's8-' + legacy[key] : id;
}

export function resolveModel(slot, modelId, isRelay = true) {
  const id = currentModelId(modelId);
  const key = !isRelay && Object.hasOwn(legacy, slot) ? legacy[slot] : slot;
  return models.find(m => m.id === id) || models.find(m => m.key === key);
}
