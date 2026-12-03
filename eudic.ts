import { requestUrl } from 'obsidian';

const base = 'https://api.frdic.com/api/open/v1/studylist';
export interface StudyList { id: string; name: string }

async function eudic(token: string, endpoint: string, payload?: object) {
  const authorization = token.trim();
  if (!authorization) throw new Error('请在插件设置里选择欧路授权 Token。');
  const response = await requestUrl({
    url: base + endpoint,
    method: payload ? 'POST' : 'GET',
    headers: { Authorization: /^NIS\s/i.test(authorization) ? authorization : `NIS ${authorization}` },
    contentType: payload ? 'application/json' : undefined,
    body: payload ? JSON.stringify(payload) : undefined,
    throw: false,
  });
  if (response.status === 401) throw new Error('欧路 Token 无效或已过期。');
  if (response.status === 403 || response.status === 429) throw new Error('欧路拒绝访问或限制了频率，请稍后再试。');
  if (response.status < 200 || response.status >= 300) throw new Error(`欧路请求失败（${response.status}）。`);
  return response;
}

export async function getStudyLists(token: string): Promise<StudyList[]> {
  const response = await eudic(token, '/category?language=en');
  const data: unknown = response.json?.data;
  if (!Array.isArray(data)) throw new Error('欧路返回了无法识别的生词本列表。');
  return data.flatMap(item => {
    const id = item?.id ?? item?.category_id;
    return (typeof id === 'string' || typeof id === 'number') && typeof item?.name === 'string'
      ? [{ id: String(id), name: item.name }]
      : [];
  });
}

export async function saveToEudic(token: string, category: string, word: string): Promise<void> {
  if (!category) throw new Error('请在插件设置里选择要收藏到的欧路生词本。');
  // The API's words form preserves the star level of already collected words.
  await eudic(token, '/words', { language: 'en', category_id: category, words: [word] });
}
