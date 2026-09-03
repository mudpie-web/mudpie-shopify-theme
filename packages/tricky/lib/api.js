import got from 'got';
import log from './log.js';

let options = {
  token: "shptka_01234567890abcdef",
  shop: "example.myshopify.com",
};

const client = got.extend({
  prefixUrl: `https://theme-kit-access.shopifyapps.com/cli/admin/api/unstable/`,
  responseType: 'json',
  // throwHttpErrors: false,
});

export function init({ shop = options.shop, token = options.token }) {
  Object.assign(options, { shop, token });
}

function getHeaders() {
  return {
    'X-Shopify-Shop': options.shop,
    'X-Shopify-Access-Token': options.token,
  };
}

function truncate(string) {
  const length = 50
  return string.length > length ? `${string.substring(0, length - 1).trim()}…` : string;
}

export async function create({ name = "Untitled Theme", role = "development" }) {
  const { body: { theme } } = await client.post('themes.json', {
    headers: getHeaders(),
    json: {
      theme: {
        name: truncate(name),
        role,
      },
    },
  });

  return theme;
}

export async function rename({ id, name }) {
  const { body: { theme }} = await client.put(`themes/${id}.json`, {
    headers: getHeaders(),
    json: {
      theme: {
        name: truncate(name),
      },
    },
  });

  return theme;
}

export async function list() {
  const { body: { themes } } = await client.get('themes.json', {
    headers: getHeaders(),
  });

  return themes;
}
