const BASE = (import.meta as any).env?.VITE_API_URL || 'https://sparelink-e4na.onrender.com';

let token = '';
let onExpired = () => {};
export const setToken = (t: string) => { token = t; };
export const setOnExpired = (fn: () => void) => { onExpired = fn; };

export async function api(path: string, method = 'GET', body?: unknown): Promise<any> {
  let res: Response;
  try {
    res = await fetch(`${BASE}/api${path}`, {
      method,
      headers: {
        // for FormData the browser sets the multipart header itself
        ...(body instanceof FormData ? {} : { 'Content-Type': 'application/json' }),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: body ? (body instanceof FormData ? body : JSON.stringify(body)) : undefined,
    });
  } catch {
    throw new Error('Cannot reach the server. Is the backend running?');
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (res.status === 401 && token) onExpired();
    throw new Error(data.error || 'Something went wrong');
  }
  return data;
}

// saved photo path (/uploads/...) -> full address the <img> tag can load
export const imageSrc = (path?: string | null) =>
  path ? (/^https?:/.test(path) ? path : `${BASE}${path}`) : null;

// backend category -> the category names used on screen
const SCREEN_CATEGORY: Record<string, string> = {
  bolt: 'Fasteners', nut: 'Fasteners', screw: 'Fasteners', washer: 'Fasteners',
  bearing: 'Bearings', belt: 'Belts and Pulleys',
};

// on-screen category -> backend categories (a comma list); anything else matches nothing
export const SERVER_CATEGORY: Record<string, string> = {
  Fasteners: 'bolt,nut,screw,washer',
  Bearings: 'bearing',
  'Belts and Pulleys': 'belt',
};

function km(a?: number[], b?: number[]) {
  if (!a || !b) return null;
  const rad = (d: number) => (d * Math.PI) / 180;
  const h =
    Math.sin(rad(b[1] - a[1]) / 2) ** 2 +
    Math.cos(rad(a[1])) * Math.cos(rad(b[1])) * Math.sin(rad(b[0] - a[0]) / 2) ** 2;
  return Math.round(12742 * Math.asin(Math.sqrt(h)) * 10) / 10;
}

// turns a backend listing into the shape the existing cards expect
export function toCard(item: any, seller: any, viewer: any, distance?: number | null) {
  const product = item.productId || {};
  const specs: Record<string, string> = {};
  if (product.size) specs.Size = product.size;
  if (product.lengthMm) specs.Length = `${product.lengthMm} mm`;
  const phone = seller?.phone || '';
  const digits = phone.replace(/\D/g, '');
  return {
    id: item._id,
    productId: product._id,
    itemCode: item.itemCode,
    condition: item.condition,
    shopName: seller?.businessName || 'My Shop',
    sellerType: 'Retailer',
    location: seller?.address || '',
    distanceKm: distance !== undefined ? distance : km(viewer?.location?.coordinates, seller?.location?.coordinates),
    lat: seller?.location?.coordinates?.[1] ?? null,
    lng: seller?.location?.coordinates?.[0] ?? null,
    phone,
    whatsapp: digits.length === 10 ? `91${digits}` : digits,
    email: '',
    hours: seller?.openingHours || 'Not given',
    productName: product.name || 'Product',
    productHi: '',
    partNumber: product.code || '',
    brand: product.category || 'part',
    category: SCREEN_CATEGORY[product.category] || 'Mechanical Components',
    description: `Condition: ${item.condition}. Seller's item ID: ${item.itemCode}.`,
    specs,
    compatible: [],
    listedQty: item.listedQuantity,
    confirmedQty: item.confirmedQuantity ?? null,
    status: item.listedQuantity === 0 ? 'unavailable' : item.stage === 'Unverified' ? 'unverified' : 'verified',
    stage: item.stage,
    lastVerified: item.updated,
    reminder: item.reminder || null,
    price: item.price ?? null,
    imageUrl: imageSrc(item.imageUrl),
  };
}


export async function uploadApi(path: string, file: File): Promise<any> {
  let res: Response;
  const form = new FormData();
  form.append("file", file);
  try {
    res = await fetch(`${BASE}/api${path}`, {
      method: "POST",
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      body: form,
    });
  } catch {
    throw new Error("Cannot reach the server. Is the backend running?");
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (res.status === 401 && token) onExpired();
    throw new Error(data.error || "Upload failed.");
  }
  return data;
}
