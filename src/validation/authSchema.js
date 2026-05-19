import * as yup from 'yup';
import { emailRule, passwordRule, usernameRule } from './commonRules';
import { LOCATION_GRANULARITIES } from '../utils/constants';

export const loginSchema = yup.object({
  email: emailRule,
  password: yup.string().required('Password is required'),
});

export const registerSchema = yup.object({
  email: emailRule,
  password: passwordRule,
  confirmPassword: yup
    .string()
    .required('Please confirm your password')
    .oneOf([yup.ref('password')], 'Passwords must match'),
  username: usernameRule,
  location: yup.object({
    query: yup.string().trim().min(2, 'Where do you live').required('Where do you live'),
    granularity: yup
      .string()
      .oneOf(LOCATION_GRANULARITIES, 'Pick a granularity')
      .required('Pick a granularity'),
  }).required(),
});

export const changePasswordSchema = yup.object({
  oldPassword: yup.string().required('Current password is required'),
  newPassword: passwordRule,
});
