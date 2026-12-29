import type { Vehicle } from '../vehicles/vehicle.entity.js';
import type { Listing } from './listing.entity.js';
import { missingToPublish, toNewItem } from './listing.mapper.js';

const vehicle = {
  brand: 'Fiat',
  model: 'Argo',
  year: 2022,
  trim: null,
  price: 64900,
  kilometers: 38000,
  height: null,
  singleOwner: true,
  features: ['usb'],
  images: ['/uploads/a.jpg', 'https://fotos.test/b.jpg'],
} as unknown as Vehicle;

const listing = {
  title: 'Fiat Argo 2022',
  contactSchedule: 'Das 9h às 18h',
} as Listing;

describe('toNewItem', () => {
  const item = toNewItem(vehicle, listing, {
    cityId: 'BR-SP-56',
    publicUrl: 'https://api.test',
  });
  const attribute = (id: string) =>
    item.attributes.find((a) => a.id === id)?.value_name;

  it('marca como "Sim" só os opcionais que o carro tem', () => {
    expect(attribute('HAS_USB')).toBe('Sim');
    expect(attribute('HAS_ALARM')).toBe('Não');
    expect(attribute('SINGLE_OWNER')).toBe('Sim');
  });

  it('põe unidade nas medidas e omite o que não foi preenchido', () => {
    expect(attribute('KILOMETERS')).toBe('38000 km');
    expect(attribute('HEIGHT')).toBeUndefined();
    expect(attribute('TRIM')).toBeUndefined();
  });

  it('envia só as fotos existentes, com endereço público', () => {
    expect(item.pictures).toEqual([
      { source: 'https://api.test/uploads/a.jpg' },
      { source: 'https://fotos.test/b.jpg' },
    ]);
  });
});

it('lista o que falta para anunciar', () => {
  const missing = missingToPublish({ ...vehicle, images: ['a'] } as Vehicle);
  expect(missing).toContain('versão');
  expect(missing).toContain('ao menos 2 fotos');
  expect(missing).not.toContain('marca');
});
