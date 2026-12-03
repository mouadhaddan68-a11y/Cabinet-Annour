import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildWhatsAppAppointmentUrl,
  buildWhatsAppMessageText,
  getVisibleServices,
  isValidMoroccanOrIntlPhone,
  normalizePhoneNumber,
  validateAppointmentForm,
} from './appointment';
import { DENTAL_SERVICES } from '../data/services';

test('normalizePhoneNumber strips spaces, dots, hyphens, and parentheses', () => {
  assert.equal(normalizePhoneNumber('07 88-85.77 (96)'), '0788857796');
  assert.equal(normalizePhoneNumber('+212 7 88 85 77 96'), '+212788857796');
});

test('isValidMoroccanOrIntlPhone validates Moroccan and international numbers accurately', () => {
  assert.equal(isValidMoroccanOrIntlPhone('0788857796'), true);
  assert.equal(isValidMoroccanOrIntlPhone('07 88 85 77 96'), true);
  assert.equal(isValidMoroccanOrIntlPhone('+212788857796'), true);
  assert.equal(isValidMoroccanOrIntlPhone('123'), false);
  assert.equal(isValidMoroccanOrIntlPhone('bonjour'), false);
  assert.equal(isValidMoroccanOrIntlPhone(''), false);
});

test('validateAppointmentForm flags missing name, invalid phone, and past date', () => {
  const emptyErrors = validateAppointmentForm(
    {
      fullName: '',
      phone: '',
      consultationType: 'Soins dentaires généraux',
      preferredDate: '',
      message: '',
    },
    '2026-11-21'
  );
  assert.ok(emptyErrors.fullName);
  assert.ok(emptyErrors.phone);

  const pastDateErrors = validateAppointmentForm(
    {
      fullName: 'Salma Berrada',
      phone: '0788857796',
      consultationType: 'Détartrage et prévention',
      preferredDate: '2026-11-20',
      message: '',
    },
    '2026-11-21'
  );
  assert.equal(pastDateErrors.fullName, undefined);
  assert.equal(pastDateErrors.phone, undefined);
  assert.ok(pastDateErrors.preferredDate);

  const validErrors = validateAppointmentForm(
    {
      fullName: 'Youssef Alami',
      phone: '+212 7 88 85 77 96',
      consultationType: 'Soins dentaires généraux',
      preferredDate: '2026-11-25',
      message: 'Première visite',
    },
    '2026-11-21'
  );
  assert.deepEqual(validErrors, {});
});

test('buildWhatsAppAppointmentUrl encodes the French request message for +212788857796', () => {
  const url = buildWhatsAppAppointmentUrl({
    fullName: 'Nadia Benali',
    phone: '0788857796',
    consultationType: 'Esthétique du sourire',
    preferredDate: '2026-12-02',
    message: 'Disponible le matin',
  });

  assert.ok(url.startsWith('https://wa.me/212788857796?text='));
  const decoded = decodeURIComponent(url.split('?text=')[1]);
  assert.match(decoded, /Bonjour Cabinet Annour, je souhaite demander un rendez-vous\./);
  assert.match(decoded, /Nom : Nadia Benali/);
  assert.match(decoded, /Téléphone : 0788857796/);
  assert.match(decoded, /Type de consultation : Esthétique du sourire/);
  assert.match(decoded, /Date souhaitée : 2026-12-02/);
  assert.match(decoded, /Message : Disponible le matin/);
});

test('buildWhatsAppMessageText uses polite defaults for optional fields', () => {
  const msg = buildWhatsAppMessageText({
    fullName: 'Karim Tazi',
    phone: '0788857796',
    consultationType: '',
    preferredDate: '',
    message: '',
  });
  assert.match(msg, /Type de consultation : Consultation générale/);
  assert.match(msg, /Date souhaitée : À convenir ensemble/);
  assert.match(msg, /Message : Aucun message complémentaire/);
});

test('getVisibleServices respects enabled flag and category filtering', () => {
  const sample = [
    ...DENTAL_SERVICES.slice(0, 2),
    { ...DENTAL_SERVICES[2], enabled: false },
  ];
  assert.equal(getVisibleServices(sample, 'Tous').length, 2);
  assert.equal(
    getVisibleServices(DENTAL_SERVICES, 'Esthétique & Orthodontie').length,
    3
  );
});
