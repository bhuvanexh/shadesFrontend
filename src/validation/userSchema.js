import * as yup from 'yup';

const handle = (regex, label) =>
  yup
    .string()
    .trim()
    .nullable()
    .transform((v) => (v === '' || v == null ? '' : v))
    .test(label, `Invalid ${label} handle`, (v) => !v || regex.test(v));

export const updateMeSchema = yup.object({
  socialHandles: yup
    .object({
      instagram: handle(/^[a-zA-Z0-9_.-]{1,30}$/, 'Instagram'),
      twitter: handle(/^[a-zA-Z0-9_.-]{1,30}$/, 'Twitter'),
      discord: handle(/^[a-z0-9_.]{2,32}$/, 'Discord'),
      linkedin: handle(/^[a-zA-Z0-9-]{3,100}$/, 'LinkedIn'),
      snapchat: handle(/^[a-zA-Z0-9_.-]{1,30}$/, 'Snapchat'),
      github: handle(/^[a-zA-Z0-9-]{1,40}$/, 'GitHub'),
      website: yup
        .string()
        .trim()
        .nullable()
        .transform((v) => (v === '' || v == null ? '' : v))
        .test(
          'website-url',
          'Website must start with http:// or https://',
          (v) => !v || /^https?:\/\/.+/.test(v),
        )
        .max(200),
    })
    .optional(),
});

export const updateLocationSchema = yup.object({
  lng: yup.number().min(-180).max(180).required('Drop a pin on the map'),
  lat: yup.number().min(-90).max(90).required('Drop a pin on the map'),
  placeName: yup.string().trim().max(300).optional(),
});
