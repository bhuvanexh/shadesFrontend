import * as yup from 'yup';
import { LOCATION_GRANULARITIES } from '../utils/constants';

const socialLink = yup.string().trim().url('Use a full URL').max(300).nullable().transform((v) => (v === '' ? null : v));

export const updateMeSchema = yup.object({
  socialLinks: yup
    .object({
      instagram: socialLink,
      twitter: socialLink,
      website: socialLink,
      other: socialLink,
    })
    .optional(),
  locationVisibleToAll: yup.boolean().optional(),
});

export const updateLocationSchema = yup.object({
  locationQuery: yup.string().trim().min(2, 'Where do you live').required('Where do you live'),
  locationGranularity: yup
    .string()
    .oneOf(LOCATION_GRANULARITIES, 'Pick a granularity')
    .required('Pick a granularity'),
});
