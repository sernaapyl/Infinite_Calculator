const labels = {
  preview: 'В разработке',
  published: 'Опубликовано',
  history: 'Архив',
};

function hasText(value) {
  return typeof value === 'string' && value.trim().length > 0;
}

function readReleases(entries) {
  if (!Array.isArray(entries) || !entries.length) {
    throw new Error('product.json — нет записей releases');
  }
  const seen = new Set();
  const releases = entries.map((entry, index) => {
    const { version, title, summary = '', changes = [] } = entry ?? {};
    const key = `product.json releases[${index}] (${version ?? 'нет версии'})`;
    if (!hasText(version) || !/^(0|[1-9]\d*)(\.(0|[1-9]\d*)){2}$/.test(version)) {
      throw new Error(`${key} — требуется версия вида X.Y.Z`);
    }
    if (seen.has(version)) throw new Error(`${key} — дубликат версии`);
    seen.add(version);
    if (
      !hasText(title) ||
      typeof summary !== 'string' ||
      !Array.isArray(changes) ||
      !changes.every(hasText)
    ) {
      throw new Error(`${key} — проверьте title, summary и список changes`);
    }
    return { ...entry, summary, changes };
  });
  return releases.sort((a, b) => b.version.localeCompare(a.version, 'en', { numeric: true }));
}

function secureUrl(value) {
  if (!hasText(value) || !URL.canParse(value)) return false;
  const url = new URL(value);
  return url.protocol === 'https:' && !url.username && !url.password && url.href === value;
}

function publicationError({ publicRelease: release, channelUrl, verifiedPackages }, releases) {
  const unknown = releases.find((item) => !Object.hasOwn(labels, item.status));
  if (unknown) return `неизвестный статус у ${unknown.version}`;
  const published = releases.filter((item) => item.status === 'published');
  if (release === null && !published.length) return;
  if (!release || !releases.some((item) => item.version === release.version)) {
    return `выпуск не найден в журнале (${release?.version ?? 'версия не указана'})`;
  }
  const { version, url, kind } = release;
  if (published.length !== 1 || published[0].version !== version) {
    return `статус published нужен только для ${version}`;
  }
  if (!secureUrl(url)) return `для ${version} требуется корректный адрес HTTPS`;
  if (kind === 'post') {
    const prefix = channelUrl + '/';
    if (!url.startsWith(prefix) || !/^[1-9]\d*$/.test(url.slice(prefix.length))) {
      return `пост ${version} должен вести на сообщение канала проекта`;
    }
  } else if (kind === 'file') {
    const approved =
      Array.isArray(verifiedPackages) &&
      verifiedPackages.some((item) => item?.version === version && item.url === url);
    if (!approved || /\.exe$/i.test(new URL(url).pathname)) {
      return `для ${version} нет подтверждения полной сборки Windows`;
    }
  } else {
    return `неизвестный kind у ${version}, ожидается post или file`;
  }
}

// При ошибке в назначении ссылки исключаем из шаблонов и сам адрес,
// и неподтверждённый статус. Исходный объект остаётся неизменным.
export function resolveProduct(data, warn = console.warn) {
  const { product, platform, channelUrl, siteUrl } = data;
  if (!hasText(product) || !hasText(platform)) {
    throw new Error('product.json — проверьте product и platform');
  }
  if (!secureUrl(channelUrl) || !/^https:\/\/t\.me\/[\w]{5,32}$/.test(channelUrl)) {
    throw new Error('product.json — недопустимый адрес канала channelUrl');
  }
  if (!secureUrl(siteUrl) || !siteUrl.endsWith('/') || /[?#]/.test(siteUrl)) {
    throw new Error('product.json — проверьте основной адрес сайта siteUrl');
  }
  const releases = readReleases(data.releases);
  const error = publicationError(data, releases);
  if (error) warn(`product.json publicRelease — ${error}. Используем ссылку на канал.`);
  const publicRelease = error ? null : data.publicRelease;
  for (const item of releases) {
    if (error && item.status !== 'preview') item.status = 'history';
    item.statusLabel = labels[item.status];
  }
  const handle = '@' + new URL(channelUrl).pathname.slice(1);
  const action = { kind: 'channel', url: channelUrl, label: 'Открыть Telegram-канал' };
  if (publicRelease) {
    const { kind, version, url } = publicRelease;
    action.kind = kind;
    action.url = url;
    action.label =
      kind === 'post' ? `Открыть выпуск ${version} в Telegram` : `Скачать для ${platform} · ${version}`;
  }
  return {
    product,
    platform,
    channelUrl,
    handle,
    siteUrl,
    publicRelease,
    releases,
    overview: releases[0],
    action,
  };
}
