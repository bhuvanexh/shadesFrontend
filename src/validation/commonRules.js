import * as yup from 'yup';

export const emailRule = yup
  .string()
  .trim()
  .email('Enter a valid email')
  .required('Email is required');

export const passwordRule = yup
  .string()
  .min(8, 'At least 8 characters')
  .max(128, 'Too long')
  .required('Password is required');

export const usernameRule = yup
  .string()
  .trim()
  .matches(/^[a-zA-Z0-9_]{3,20}$/, '3–20 chars, letters, numbers, underscore')
  .required('Username is required');

export const requiredString = (label = 'This field', max = 255) =>
  yup
    .string()
    .trim()
    .min(1, `${label} is required`)
    .max(max, 'Too long')
    .required(`${label} is required`);

export const optionalString = (max = 255) =>
  yup.string().trim().max(max, 'Too long').optional();
