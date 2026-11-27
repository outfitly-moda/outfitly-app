
export const enteredSizes = value => String(value ?? '').split(',').map(size => size.trim().replace(/\s+/g, ' ')).filter(Boolean);

export function publicationValues(form, data = new FormData(form)) {
  const sizes = enteredSizes(data.get('sizes'));
  return {
    ...Object.fromEntries(data), occasions: data.getAll('occasion'),
    stockBySize: Object.fromEntries(sizes.map(size => [size, data.get('stock-' + size) ?? data.get('stock')])),
  };
}

export { initializeRegistration as initializePublicationEditor } from './registro.js';
