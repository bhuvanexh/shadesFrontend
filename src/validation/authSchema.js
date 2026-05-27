import * as yup from 'yup';
import { emailRule, passwordRule, usernameRule } from './commonRules';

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
  location: yup
    .object({
      lng: yup.number().min(-180).max(180).required('Drop a pin on the map'),
      lat: yup.number().min(-90).max(90).required('Drop a pin on the map'),
      placeName: yup.string().trim().max(300).optional(),
    })
    .required('Drop a pin on the map'),
});

export const changePasswordSchema = yup.object({
  oldPassword: yup.string().required('Current password is required'),
  newPassword: passwordRule,
});
